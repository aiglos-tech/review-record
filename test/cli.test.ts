import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { runAction } from '../src/action.js';
import { runCli, type CliDeps } from '../src/cli.js';
import type { ChecksClient } from '../src/github/checks-client.js';
import type { CheckRunOutput } from '../src/types.js';
import { buildRecord } from './support/build-record.js';
import { fakeAction } from './support/fake-action.js';

const HEAD = 'abc1234def5678abc1234def5678abc1234def56';
const TOKEN = 'ghs_secretToken123';
const VALID = JSON.stringify(buildRecord({ pr: { repo: 'owner/name', number: 42, head_sha: HEAD } }));

type FakeCli = {
  readonly deps: CliDeps;
  readonly out: string[];
  readonly err: string[];
  readonly published: Array<{ readonly owner: string; readonly repo: string; readonly run: CheckRunOutput }>;
  readonly tokens: string[];
};

type FakeCliOptions = {
  readonly files?: Readonly<Record<string, string>>;
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly client?: ChecksClient;
};

function fakeCli(options: FakeCliOptions = {}): FakeCli {
  const out: string[] = [];
  const err: string[] = [];
  const published: FakeCli['published'] = [];
  const tokens: string[] = [];
  const files = options.files ?? {};
  const client: ChecksClient = options.client ?? {
    async createCheckRun(owner, repo, run) {
      published.push({ owner, repo, run });
      return { htmlUrl: 'https://github.com/owner/name/runs/1' };
    },
  };
  return {
    out,
    err,
    published,
    tokens,
    deps: {
      readFile: async (path) => files[path],
      createClient: (token) => {
        tokens.push(token);
        return client;
      },
      env: options.env ?? {},
      out: (s) => out.push(s),
      err: (s) => err.push(s),
    },
  };
}

describe('runCli validate', () => {
  it('prints valid and exits 0 for a valid record', async () => {
    const cli = fakeCli({ files: { 'r.json': VALID } });

    await expect(runCli(['validate', 'r.json'], cli.deps)).resolves.toBe(0);

    expect(cli.out).toEqual(['valid']);
    expect(cli.err).toEqual([]);
  });

  it('prints each error and exits 1 for an invalid record', async () => {
    const cli = fakeCli({ files: { 'r.json': JSON.stringify(buildRecord({ rounds: 0 })) } });

    await expect(runCli(['validate', 'r.json'], cli.deps)).resolves.toBe(1);

    expect(cli.out).toEqual([]);
    expect(cli.err.join('\n')).toContain('/rounds');
  });

  it('prints file not found and exits 1 for a missing file', async () => {
    const cli = fakeCli();

    await expect(runCli(['validate', 'nope.json'], cli.deps)).resolves.toBe(1);

    expect(cli.err.join('\n')).toContain('file not found');
    expect(cli.err.join('\n')).toContain('nope.json');
  });

  it('accepts the brief example fixture from disk', async () => {
    const cli = fakeCli();
    const deps: CliDeps = { ...cli.deps, readFile: (path) => readFile(path, 'utf8') };

    await expect(runCli(['validate', 'test/fixtures/brief-example.json'], deps)).resolves.toBe(0);

    expect(cli.out).toEqual(['valid']);
  });

  it('is a usage error without a file', async () => {
    const cli = fakeCli();

    await expect(runCli(['validate'], cli.deps)).resolves.toBe(2);
  });
});

describe('runCli publish', () => {
  const args = ['publish', 'r.json', '--repo', 'owner/name', '--sha', HEAD];

  it('publishes the same payload the Action sends for the same file and SHA (BRIEF §5.6)', async () => {
    const cli = fakeCli({ files: { 'r.json': VALID }, env: { GITHUB_TOKEN: TOKEN } });
    const action = fakeAction({ inputs: { token: TOKEN, path: 'r.json', sha: HEAD }, file: VALID });

    await expect(runCli(args, cli.deps)).resolves.toBe(0);
    await runAction(action.deps);

    expect(cli.published).toHaveLength(1);
    expect(action.published).toHaveLength(1);
    expect(cli.published[0]).toEqual(action.published[0]);
    expect(cli.published[0]?.run.conclusion).toBe('success');
  });

  it('feeds --title to the task fallback, as the Action feeds the PR title', async () => {
    const cli = fakeCli({ files: { 'r.json': VALID }, env: { GITHUB_TOKEN: TOKEN } });
    const action = fakeAction({
      inputs: { token: TOKEN, path: 'r.json', sha: HEAD },
      file: VALID,
      payload: { pull_request: { number: 42, title: 'PROJ-9 add thing', head: { sha: HEAD } } },
    });

    await runCli([...args, '--title', 'PROJ-9 add thing'], cli.deps);
    await runAction(action.deps);

    expect(cli.published[0]).toEqual(action.published[0]);
    expect(cli.published[0]?.run.output.summary).toContain('PROJ-9 (from PR title)');
  });

  it('prints the conclusion and the check URL', async () => {
    const cli = fakeCli({ files: { 'r.json': VALID }, env: { GITHUB_TOKEN: TOKEN } });

    await runCli(args, cli.deps);

    expect(cli.out.join('\n')).toContain('success');
    expect(cli.out.join('\n')).toContain('https://github.com/owner/name/runs/1');
  });

  it('publishes a neutral check for a missing file, and exits 0', async () => {
    const cli = fakeCli({ env: { GITHUB_TOKEN: TOKEN } });

    await expect(runCli(args, cli.deps)).resolves.toBe(0);

    expect(cli.published[0]?.run.conclusion).toBe('neutral');
  });

  it('prefers --token over GITHUB_TOKEN', async () => {
    const cli = fakeCli({ files: { 'r.json': VALID }, env: { GITHUB_TOKEN: 'from-env' } });

    await runCli([...args, '--token', TOKEN], cli.deps);

    expect(cli.tokens).toEqual([TOKEN]);
  });

  it('takes the token from GITHUB_TOKEN', async () => {
    const cli = fakeCli({ files: { 'r.json': VALID }, env: { GITHUB_TOKEN: TOKEN } });

    await runCli(args, cli.deps);

    expect(cli.tokens).toEqual([TOKEN]);
  });

  it('exits 1 with the reason when the write fails, and never prints the token', async () => {
    const client: ChecksClient = {
      async createCheckRun() {
        throw new Error(`Bad credentials for ${TOKEN}`);
      },
    };
    const cli = fakeCli({ files: { 'r.json': VALID }, env: { GITHUB_TOKEN: TOKEN }, client });

    await expect(runCli(args, cli.deps)).resolves.toBe(1);

    expect(cli.err.join('\n')).toContain('Bad credentials');
    expect([...cli.out, ...cli.err].join('\n')).not.toContain(TOKEN);
  });

  it('never prints the token on success', async () => {
    const cli = fakeCli({ files: { 'r.json': VALID } });

    await runCli([...args, '--token', TOKEN], cli.deps);

    expect([...cli.out, ...cli.err].join('\n')).not.toContain(TOKEN);
  });

  it('never puts a local absolute path in the public check', async () => {
    const local = '/home/alice/work/app/.review-record.json';
    const cli = fakeCli({ files: { [local]: JSON.stringify(buildRecord({ rounds: 0 })) }, env: { GITHUB_TOKEN: TOKEN } });

    await runCli(['publish', local, '--repo', 'owner/name', '--sha', HEAD], cli.deps);

    const { output } = cli.published[0]?.run ?? { output: { summary: '', text: '' } };
    expect(output.summary).toContain('.review-record.json');
    expect(`${output.summary}${output.text ?? ''}`).not.toContain('/home/alice');
  });

  it('never puts a path outside the working directory in the public check', async () => {
    const cli = fakeCli({ files: { '../../alice/rec.json': JSON.stringify(buildRecord({ rounds: 0 })) }, env: { GITHUB_TOKEN: TOKEN } });

    await runCli(['publish', '../../alice/rec.json', '--repo', 'owner/name', '--sha', HEAD], cli.deps);

    expect(cli.published[0]?.run.output.summary).not.toContain('alice');
  });

  it('keeps a repo-relative path as typed, so the payload matches the Action', async () => {
    const cli = fakeCli({ files: { './reviews/r.json': VALID }, env: { GITHUB_TOKEN: TOKEN } });
    const action = fakeAction({ inputs: { token: TOKEN, path: 'reviews/r.json', sha: HEAD }, file: VALID });

    await runCli(['publish', './reviews/r.json', '--repo', 'owner/name', '--sha', HEAD], cli.deps);
    await runAction(action.deps);

    expect(cli.published[0]).toEqual(action.published[0]);
  });

  it('never echoes a stray argument, which may be a token typed without --token', async () => {
    const cli = fakeCli({ files: { 'r.json': VALID } });

    await expect(runCli([...args, 'ghs_strayToken999'], cli.deps)).resolves.toBe(2);

    expect([...cli.out, ...cli.err].join('\n')).not.toContain('ghs_strayToken999');
  });

  it.each([
    ['no --repo', ['publish', 'r.json', '--sha', HEAD], { GITHUB_TOKEN: TOKEN }],
    ['no --sha', ['publish', 'r.json', '--repo', 'owner/name'], { GITHUB_TOKEN: TOKEN }],
    ['no token', ['publish', 'r.json', '--repo', 'owner/name', '--sha', HEAD], {}],
    ['an empty GITHUB_TOKEN', ['publish', 'r.json', '--repo', 'owner/name', '--sha', HEAD], { GITHUB_TOKEN: '' }],
    ['a malformed --repo', ['publish', 'r.json', '--repo', 'owner', '--sha', HEAD], { GITHUB_TOKEN: TOKEN }],
    ['a --repo with three parts', ['publish', 'r.json', '--repo', 'a/b/c', '--sha', HEAD], { GITHUB_TOKEN: TOKEN }],
    ['no file', ['publish', '--repo', 'owner/name', '--sha', HEAD], { GITHUB_TOKEN: TOKEN }],
    ['an unknown flag', [...args, '--nope'], { GITHUB_TOKEN: TOKEN }],
  ] as const)('%s: exits 2 with no client call', async (_name, argv, env) => {
    const cli = fakeCli({ files: { 'r.json': VALID }, env });

    await expect(runCli(argv, cli.deps)).resolves.toBe(2);

    expect(cli.tokens).toEqual([]);
    expect(cli.published).toEqual([]);
    expect(cli.err.join('\n')).not.toBe('');
  });
});

describe('runCli usage', () => {
  it('--help prints usage and exits 0', async () => {
    const cli = fakeCli();

    await expect(runCli(['--help'], cli.deps)).resolves.toBe(0);

    expect(cli.out.join('\n')).toContain('review-record validate');
    expect(cli.out.join('\n')).toContain('GITHUB_TOKEN');
  });

  it('no arguments prints usage and exits 2', async () => {
    const cli = fakeCli();

    await expect(runCli([], cli.deps)).resolves.toBe(2);

    expect(cli.err.join('\n')).toContain('review-record publish');
  });

  it('an unknown command exits 2', async () => {
    const cli = fakeCli();

    await expect(runCli(['nope'], cli.deps)).resolves.toBe(2);
  });
});
