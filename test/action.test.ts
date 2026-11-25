import { describe, expect, it } from 'vitest';
import { runAction } from '../src/action.js';
import type { ChecksClient } from '../src/github/checks-client.js';
import { buildRecord } from './support/build-record.js';
import { CONTEXT_SHA, fakeAction, type Fake } from './support/fake-action.js';

const HEAD = 'abc1234def5678abc1234def5678abc1234def56';
const TOKEN = 'ghs_secretToken123';
const VALID = JSON.stringify(buildRecord({ pr: { repo: 'owner/name', number: 42, head_sha: HEAD } }));

function argsOf(fake: Fake, fn: string): ReadonlyArray<ReadonlyArray<unknown>> {
  return fake.calls.filter((c) => c.fn === fn).map((c) => c.args);
}

function outputs(fake: Fake): Record<string, unknown> {
  return Object.fromEntries(argsOf(fake, 'setOutput').map(([name, value]) => [String(name), value]));
}

describe('runAction', () => {
  it('attaches the check to the PR head on pull_request, not the merge commit in context.sha', async () => {
    const fake = fakeAction({
      inputs: { token: TOKEN },
      file: VALID,
      payload: { pull_request: { number: 42, title: 'PROJ-9 add thing', head: { sha: HEAD } } },
    });

    await runAction(fake.deps);

    expect(fake.published).toHaveLength(1);
    expect(fake.published[0]?.run.headSha).toBe(HEAD);
    expect(fake.published[0]?.run.headSha).not.toBe(CONTEXT_SHA);
    expect(fake.published[0]?.owner).toBe('owner');
    expect(fake.published[0]?.repo).toBe('name');
  });

  it('feeds the PR title to the task fallback', async () => {
    const fake = fakeAction({
      inputs: { token: TOKEN },
      file: VALID,
      payload: { pull_request: { number: 42, title: 'PROJ-9 add thing', head: { sha: HEAD } } },
    });

    await runAction(fake.deps);

    expect(fake.published[0]?.run.output.summary).toContain('PROJ-9 (from PR title)');
  });

  it('uses workflow_run.head_sha in the fork workflow_run pattern', async () => {
    const fake = fakeAction({ inputs: { token: TOKEN }, file: VALID, payload: { workflow_run: { head_sha: HEAD } } });

    await runAction(fake.deps);

    expect(fake.published[0]?.run.headSha).toBe(HEAD);
  });

  it('lets an explicit sha input win over the event', async () => {
    const explicit = 'fff1234def5678abc1234def5678abc1234def56';
    const fake = fakeAction({
      inputs: { token: TOKEN, sha: explicit },
      file: VALID,
      payload: { pull_request: { number: 42, head: { sha: HEAD } } },
    });

    await runAction(fake.deps);

    expect(fake.published[0]?.run.headSha).toBe(explicit);
  });

  it('falls back to context.sha on a push event', async () => {
    const fake = fakeAction({ inputs: { token: TOKEN }, file: VALID });

    await runAction(fake.deps);

    expect(fake.published[0]?.run.headSha).toBe(CONTEXT_SHA);
  });

  it('reads review-record.json by default and the path input when set', async () => {
    const byDefault = fakeAction({ inputs: { token: TOKEN }, file: VALID });
    const custom = fakeAction({ inputs: { token: TOKEN, path: 'reviews/r.json' }, file: VALID });

    await runAction(byDefault.deps);
    await runAction(custom.deps);

    expect(byDefault.paths).toEqual(['review-record.json']);
    expect(custom.paths).toEqual(['reviews/r.json']);
  });

  it('masks the token before any other call and builds the client with it', async () => {
    const fake = fakeAction({ inputs: { token: TOKEN }, file: VALID });

    await runAction(fake.deps);

    expect(fake.calls[0]).toEqual({ fn: 'getInput', args: ['token'] });
    expect(fake.calls[1]).toEqual({ fn: 'setSecret', args: [TOKEN] });
    expect(fake.tokens).toEqual([TOKEN]);
  });

  it('never writes the token to a log or an output, even when the API error echoes it', async () => {
    const client: ChecksClient = {
      async changedFiles() {
        throw new Error('compare not stubbed');
      },
      async createCheckRun() {
        throw new Error(`Bad credentials for ${TOKEN}`);
      },
    };
    const fake = fakeAction({ inputs: { token: TOKEN }, file: VALID, client });

    await runAction(fake.deps);

    const visible = fake.calls.filter((c) => c.fn !== 'setSecret' && c.fn !== 'getInput');
    expect(visible.length).toBeGreaterThan(0);
    expect(JSON.stringify(visible)).not.toContain(TOKEN);
  });

  it('sets the conclusion and check-url outputs', async () => {
    const fake = fakeAction({ inputs: { token: TOKEN }, file: VALID, payload: { pull_request: { number: 1, head: { sha: HEAD } } } });

    await runAction(fake.deps);

    expect(outputs(fake)).toEqual({ conclusion: 'success', 'check-url': 'https://github.com/owner/name/runs/1' });
  });

  it('warns naming both causes when the write is refused with a 403 (a fork, or no checks: write)', async () => {
    const client: ChecksClient = {
      async changedFiles() {
        throw new Error('compare not stubbed');
      },
      async createCheckRun() {
        throw Object.assign(new Error('Resource not accessible by integration'), { status: 403 });
      },
    };
    const fake = fakeAction({ inputs: { token: TOKEN }, file: VALID, client });

    await runAction(fake.deps);

    const warnings = argsOf(fake, 'warning').map(([m]) => String(m));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('Resource not accessible by integration');
    expect(warnings[0]).toContain('README');
    expect(warnings[0]).toMatch(/fork/i);
    expect(warnings[0]).toContain('checks: write');
    expect(outputs(fake)['check-url']).toBe('');
  });

  it.each([
    [500, 'Server Error'],
    [422, 'No commit found for SHA: nope'],
  ])('leaves the fork hint out when the write fails with a %i', async (status, message) => {
    const client: ChecksClient = {
      async changedFiles() {
        throw new Error('compare not stubbed');
      },
      async createCheckRun() {
        throw Object.assign(new Error(message), { status });
      },
    };
    const fake = fakeAction({ inputs: { token: TOKEN }, file: VALID, client });

    await runAction(fake.deps);

    const warnings = argsOf(fake, 'warning').map(([m]) => String(m));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain(message);
    expect(warnings[0]).not.toMatch(/fork/i);
    expect(warnings[0]).not.toContain('README');
  });

  it('leaves the fork hint out when the client cannot be built (an empty token)', async () => {
    const fake = fakeAction({ inputs: {}, file: VALID, createClientThrows: true });

    await runAction(fake.deps);

    const warnings = argsOf(fake, 'warning').map(([m]) => String(m));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).not.toMatch(/fork/i);
    expect(warnings[0]).not.toContain('README');
  });

  it('leaves the fork hint out when an unexpected error stops the run before the write', async () => {
    const fake = fakeAction({ inputs: { token: TOKEN }, file: VALID, repoThrows: true });

    await runAction(fake.deps);

    const warnings = argsOf(fake, 'warning').map(([m]) => String(m));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('nothing was published');
    expect(warnings[0]).not.toMatch(/fork/i);
  });

  it('still reads the record and reports its conclusion when the client cannot be built (an empty token)', async () => {
    const fake = fakeAction({ inputs: {}, file: VALID, createClientThrows: true });

    await runAction(fake.deps);

    expect(fake.paths).toEqual(['review-record.json']);
    expect(outputs(fake)).toEqual({ conclusion: 'success', 'check-url': '' });
    const warnings = argsOf(fake, 'warning').map(([m]) => String(m));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('the check was not published (cannot build client)');
  });

  it('does not claim nothing was published when only reporting fails after the write', async () => {
    const fake = fakeAction({ inputs: { token: TOKEN }, file: VALID, setOutputThrows: true });

    await runAction(fake.deps);

    expect(fake.published).toHaveLength(1);
    const warnings = argsOf(fake, 'warning').map(([m]) => String(m));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('the check was published (https://github.com/owner/name/runs/1)');
    expect(warnings[0]).not.toContain('nothing was published');
  });
});
