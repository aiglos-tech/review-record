import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { runAction } from '../src/action.js';
import type { ChecksClient } from '../src/github/checks-client.js';
import { buildRecord } from './support/build-record.js';
import { fakeAction, type FakeOptions } from './support/fake-action.js';

// BRIEF §5.5: no code path can conclude `failure`, and nothing the Action does
// fails the job. Every outcome below must resolve, publish at most one check,
// and never with a `failure` conclusion.

const HEAD = 'abc1234def5678abc1234def5678abc1234def56';
// Long enough for the compare read to run (a head_sha under 7 characters skips it).
const STALE_LONG = JSON.stringify(buildRecord({ pr: { repo: 'owner/name', number: 1, head_sha: 'def5678abc1234' } }));
const throwingClient: ChecksClient = {
  async createCheckRun() {
    throw new Error('boom');
  },
  async changedFiles() {
    throw new Error('boom');
  },
};
// Only the compare read fails: the check must still be published, stale.
const compareRejects = (): ChecksClient => ({
  async createCheckRun() {
    return { htmlUrl: 'u' };
  },
  async changedFiles() {
    throw Object.assign(new Error('Not Found'), { status: 404 });
  },
});

const OUTCOMES: ReadonlyArray<readonly [string, FakeOptions]> = [
  ['valid', { file: JSON.stringify(buildRecord({ pr: { repo: 'owner/name', number: 1, head_sha: HEAD } })) }],
  ['valid but stale', { file: JSON.stringify(buildRecord()) }],
  ['valid, other repository', { file: JSON.stringify(buildRecord({ pr: { repo: 'x/y', number: 1, head_sha: HEAD } })) }],
  ['valid, every finding status', { file: JSON.stringify(buildRecord({ findings: [
    { severity: 'material', summary: 'a', status: 'fixed' },
    { severity: 'material', summary: 'b', status: 'carded', ref: 'X-1' },
    { severity: 'material', summary: 'c', status: 'dropped', reason: 'r' },
  ] })) }],
  ['carded without a ref', { file: JSON.stringify(buildRecord({ findings: [{ severity: 'material', summary: 'b', status: 'carded' }] })) }],
  ['missing', { file: undefined }],
  ['invalid against the schema', { file: JSON.stringify(buildRecord({ rounds: 0 })) }],
  ['not JSON', { file: '{ nope' }],
  ['empty file', { file: '' }],
  ['over the size limit', { file: JSON.stringify(buildRecord({ pad: 'x'.repeat(300_000) })) }],
  ['reader rejects', { readFile: async () => { throw new Error('EACCES'); } }],
  ['client rejects', { file: JSON.stringify(buildRecord()), client: throwingClient }],
  ['client cannot be built', { file: JSON.stringify(buildRecord()), createClientThrows: true }],
  ['no repository in the environment', { file: JSON.stringify(buildRecord()), repoThrows: true }],
  ['no token', { file: JSON.stringify(buildRecord()), inputs: {} }],
  ['writing an output fails', { file: JSON.stringify(buildRecord()), setOutputThrows: true }],
  ['compare read rejects', { file: STALE_LONG, client: compareRejects() }],
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? sourceFiles(full) : [full];
  });
}

describe('never fail', () => {
  it.each(OUTCOMES)('%s: resolves, and publishes nothing concluding failure', async (_name, options) => {
    const fake = fakeAction({ inputs: { token: 'tok' }, ...options });
    const exitCode = process.exitCode;

    await expect(runAction(fake.deps)).resolves.toBeUndefined();

    expect(fake.published.length).toBeLessThanOrEqual(1);
    for (const { run } of fake.published) {
      expect(['success', 'neutral']).toContain(run.conclusion);
    }
    expect(fake.calls.map((c) => c.args)).not.toContainEqual(['conclusion', 'failure']);
    expect(process.exitCode).toBe(exitCode);
  });

  it('a check is published for every outcome where GitHub could be reached', async () => {
    for (const [name, options] of OUTCOMES.slice(0, 11)) {
      const fake = fakeAction({ inputs: { token: 'tok' }, ...options });
      await runAction(fake.deps);
      expect(fake.published, name).toHaveLength(1);
    }
  });

  it('a rejecting compare read never rejects the run, and the stale check is still published', async () => {
    const published: string[] = [];
    const client: ChecksClient = {
      ...compareRejects(),
      async createCheckRun(_owner, _repo, run) {
        published.push(run.output.summary);
        return { htmlUrl: 'u' };
      },
    };
    const fake = fakeAction({ inputs: { token: 'tok' }, file: STALE_LONG, client });

    await expect(runAction(fake.deps)).resolves.toBeUndefined();

    expect(published).toHaveLength(1);
    expect(published[0]).toContain('Stale review');
    expect(fake.calls.filter((c) => c.fn === 'warning')).toEqual([]);
  });

  it('no source file can fail the job: no setFailed, no process.exit', () => {
    const src = fileURLToPath(new URL('../src', import.meta.url));
    const offenders = sourceFiles(src).filter((file) => /setFailed|process\.exit\(/.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });

  // The CLI is a local tool and returns its exit code on purpose (Critical
  // Rule 8), so its own bin is the one file allowed to set process.exitCode.
  // Anywhere else — above all the Action's path — it would fail the job.
  it('only the CLI bin sets process.exitCode', () => {
    const src = fileURLToPath(new URL('../src', import.meta.url));
    const cliBin = join(src, 'bin', 'cli.ts');
    const offenders = sourceFiles(src)
      .filter((file) => file !== cliBin)
      .filter((file) => /process\.exitCode/.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
