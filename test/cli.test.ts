import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { runAction } from '../src/action.js';
import { findRepoRoot, homeOrUndefined, missingOnNoSuchFile, runCli, type CliDeps } from '../src/cli.js';
import type { ChecksClient } from '../src/github/checks-client.js';
import type { CheckRunOutput } from '../src/types.js';
import { buildRecord } from './support/build-record.js';
import { fakeAction } from './support/fake-action.js';

const HEAD = 'abc1234def5678abc1234def5678abc1234def56';
const TOKEN = 'ghs_secretToken123';
const VALID = JSON.stringify(buildRecord({ pr: { repo: 'owner/name', number: 42, head_sha: HEAD } }));
// Invalid, so the published summary names the record's path.
const INVALID = JSON.stringify(buildRecord({ rounds: 0 }));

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
  readonly readFile?: CliDeps['readFile'];
  readonly cwd?: string;
};

// The fake machine: the user works in a repo at REPO_ROOT, under a home folder
// whose name must never reach the public check.
const REPO_ROOT = '/home/alice/work/app';
const LONG_TOKEN = `ghs_${'a1B2c3D4e5'.repeat(3)}xyz789`;

function fakeCli(options: FakeCliOptions = {}): FakeCli {
  const out: string[] = [];
  const err: string[] = [];
  const published: FakeCli['published'] = [];
  const tokens: string[] = [];
  const files = options.files ?? {};
  const client: ChecksClient = options.client ?? {
    async changedFiles() {
      throw new Error('compare not stubbed');
    },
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
      readFile: options.readFile ?? (async (path) => files[path]),
      cwd: options.cwd ?? REPO_ROOT,
      repoRootOf: (abs) => (abs.startsWith(`${REPO_ROOT}/`) ? REPO_ROOT : undefined),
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

  it('is a usage error with an empty file', async () => {
    const cli = fakeCli();

    await expect(runCli(['validate', ''], cli.deps)).resolves.toBe(2);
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

  it('refuses a missing file: exits 1, says file not found and posts nothing (BRIEF §2.3)', async () => {
    const cli = fakeCli({ env: { GITHUB_TOKEN: TOKEN } });

    await expect(runCli(args, cli.deps)).resolves.toBe(1);

    expect(cli.err.join('\n')).toContain('file not found: r.json');
    expect(cli.tokens).toEqual([]);
    expect(cli.published).toEqual([]);
  });

  // A token the shape guard does not know, typed as <file>, names no real file,
  // so refusing a missing file keeps it out of the check whatever its shape.
  it.each([
    ['a pre-2021 classic token (40 hex)', '0123456789abcdef0123456789abcdef01234567'],
    ['a prefixed token inside other text', `Bearer ghp_${'a'.repeat(36)}`],
    ['a prefixed token after a key', `token=ghp_${'a'.repeat(36)}`],
  ] as const)('%s typed as <file> exits 1 and posts nothing', async (_name, value) => {
    const cli = fakeCli({ env: { GITHUB_TOKEN: TOKEN } });

    await expect(runCli(['publish', value, '--repo', 'owner/name', '--sha', HEAD], cli.deps)).resolves.toBe(1);

    expect(cli.tokens).toEqual([]);
    expect(cli.published).toEqual([]);
  });

  it.each([
    ['--title', ['publish', 'r.json', '--repo', 'owner/name', '--sha', HEAD, '--title', `ghp_${'a'.repeat(36)}`]],
    ['--sha', ['publish', 'r.json', '--repo', 'owner/name', '--sha', `ghp_${'a'.repeat(36)}`]],
    ['--repo', ['publish', 'r.json', '--repo', `ghp_${'a'.repeat(36)}`, '--sha', HEAD]],
  ] as const)('a token typed as %s exits 2, posts nothing and is not echoed', async (_name, argv) => {
    const cli = fakeCli({ files: { 'r.json': VALID }, env: { GITHUB_TOKEN: TOKEN } });

    await expect(runCli(argv, cli.deps)).resolves.toBe(2);

    expect(cli.tokens).toEqual([]);
    expect(cli.published).toEqual([]);
    expect([...cli.out, ...cli.err].join('\n')).not.toContain(`ghp_${'a'.repeat(36)}`);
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
      async changedFiles() {
        throw new Error('compare not stubbed');
      },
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
    // An invalid record, because only an invalid record shows its path in a
    // published check (publish refuses a missing one).
    const cli = fakeCli({ files: { './reviews/r.json': INVALID }, env: { GITHUB_TOKEN: TOKEN } });
    const action = fakeAction({ inputs: { token: TOKEN, path: 'reviews/r.json', sha: HEAD }, file: INVALID });

    await runCli(['publish', './reviews/r.json', '--repo', 'owner/name', '--sha', HEAD], cli.deps);
    await runAction(action.deps);

    expect(cli.published[0]?.run.output.summary).toContain('reviews/r.json');
    expect(cli.published[0]).toEqual(action.published[0]);
  });

  describe('the record-only commit', () => {
    const REVIEWED = 'def5678abc1234def5678abc1234def5678abc12';
    const AFTER = JSON.stringify(buildRecord({ pr: { repo: 'owner/name', number: 42, head_sha: REVIEWED } }));
    const compareClient = (published: string[], compared: string[]): ChecksClient => ({
      async createCheckRun(_owner, _repo, run) {
        published.push(run.output.summary);
        return { htmlUrl: 'u' };
      },
      async changedFiles(_owner, _repo, base, head) {
        compared.push(`${base}...${head}`);
        return { status: 'ahead', files: ['review-record.json'] };
      },
    });

    it('is not stale when the record in the repo is the only later change', async () => {
      const published: string[] = [];
      const compared: string[] = [];
      const cli = fakeCli({ files: { 'review-record.json': AFTER }, env: { GITHUB_TOKEN: TOKEN }, client: compareClient(published, compared) });

      await runCli(['publish', 'review-record.json', '--repo', 'owner/name', '--sha', HEAD], cli.deps);

      expect(compared).toEqual([`${REVIEWED}...${HEAD}`]);
      expect(published[0]).not.toContain('Stale review');
    });

    // Outside a repo the check shows only the file name, which could equal the
    // repo's record path; a file that is not in the repo is never its commit.
    it('stays stale for a file outside the repo, even when its name matches the changed file', async () => {
      const published: string[] = [];
      const compared: string[] = [];
      const outside = '/tmp/scratch/review-record.json';
      const cli = fakeCli({ files: { [outside]: AFTER }, env: { GITHUB_TOKEN: TOKEN }, client: compareClient(published, compared) });

      await runCli(['publish', outside, '--repo', 'owner/name', '--sha', HEAD], cli.deps);

      expect(compared).toEqual([]);
      expect(published[0]).toContain('Stale review');
    });
  });

  it('never puts the local path from a read error in the public check', async () => {
    const cli = fakeCli({
      env: { GITHUB_TOKEN: TOKEN },
      readFile: async () => {
        throw new Error(`EACCES: permission denied, open '${REPO_ROOT}/r.json'`);
      },
    });

    await expect(runCli(['publish', `${REPO_ROOT}/r.json`, '--repo', 'owner/name', '--sha', HEAD], cli.deps)).resolves.toBe(0);

    const summary = cli.published[0]?.run.output.summary ?? '';
    expect(summary).toContain('EACCES');
    expect(summary).toContain("'r.json'");
    expect(summary).not.toContain('/home/alice');
  });

  it('scrubs a read error that names the path as typed from outside the repo root', async () => {
    const cli = fakeCli({
      env: { GITHUB_TOKEN: TOKEN },
      cwd: '/home/alice',
      readFile: async (path) => {
        throw new Error(`EACCES: permission denied, open '${path}'`);
      },
    });

    await runCli(['publish', 'work/app/reviews/r.json', '--repo', 'owner/name', '--sha', HEAD], cli.deps);

    const summary = cli.published[0]?.run.output.summary ?? '';
    expect(summary).toContain("'reviews/r.json'");
    expect(summary).not.toContain('work/app');
  });

  it('scrubs a read error once, run from a subfolder of the repo', async () => {
    const cli = fakeCli({
      env: { GITHUB_TOKEN: TOKEN },
      cwd: `${REPO_ROOT}/backend`,
      readFile: async (path) => {
        throw new Error(`EACCES: permission denied, open '${path}'`);
      },
    });

    await runCli(['publish', 'reviews/r.json', '--repo', 'owner/name', '--sha', HEAD], cli.deps);

    expect(cli.published[0]?.run.output.summary).toContain("open 'backend/reviews/r.json'");
  });

  it.each([
    ['an absolute path inside the repo', REPO_ROOT, `${REPO_ROOT}/reviews/r.json`, 'reviews/r.json'],
    ['a relative path run from above the repo root', '/home/alice', 'work/app/reviews/r.json', 'reviews/r.json'],
    ['a path with no repo root above it', '/home/alice', '/tmp/scratch/r.json', 'r.json'],
  ] as const)('shows %s relative to the repo root', async (_name, cwd, file, shown) => {
    const cli = fakeCli({ files: { [file]: INVALID }, env: { GITHUB_TOKEN: TOKEN }, cwd });

    await runCli(['publish', file, '--repo', 'owner/name', '--sha', HEAD], cli.deps);

    const summary = cli.published[0]?.run.output.summary ?? '';
    expect(summary).toContain(`The review record at ${shown} does not match`);
    expect(summary).not.toContain('alice');
    expect(summary).not.toContain('/tmp');
  });

  it.each([
    ['publish', ['publish', LONG_TOKEN, '--repo', 'owner/name', '--sha', HEAD]],
    ['validate', ['validate', LONG_TOKEN]],
    ['publish, a fine-grained token', ['publish', `github_pat_${'x9'.repeat(20)}`, '--repo', 'owner/name', '--sha', HEAD]],
    ['publish, a token pasted with spaces', ['publish', ` ${LONG_TOKEN}\r`, '--repo', 'owner/name', '--sha', HEAD]],
  ] as const)('%s: a token typed as <file> exits 2, posts nothing and is not echoed', async (_name, argv) => {
    const cli = fakeCli({ env: { GITHUB_TOKEN: TOKEN } });

    await expect(runCli(argv, cli.deps)).resolves.toBe(2);

    expect(cli.tokens).toEqual([]);
    expect(cli.published).toEqual([]);
    expect([...cli.out, ...cli.err].join('\n')).not.toContain(argv[1].trim());
  });

  it.each([
    ['as the command', [LONG_TOKEN, 'publish', 'r.json']],
    ['as --repo', ['publish', 'r.json', '--repo', LONG_TOKEN, '--sha', HEAD]],
  ] as const)('a token typed %s is not echoed in the usage error', async (_name, argv) => {
    const cli = fakeCli({ env: { GITHUB_TOKEN: TOKEN } });

    await expect(runCli(argv, cli.deps)).resolves.toBe(2);

    expect([...cli.out, ...cli.err].join('\n')).not.toContain(LONG_TOKEN);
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
    ['an empty file', ['publish', '', '--repo', 'owner/name', '--sha', HEAD], { GITHUB_TOKEN: TOKEN }],
    ['an unknown flag', [...args, '--nope'], { GITHUB_TOKEN: TOKEN }],
  ] as const)('%s: exits 2 with no client call', async (_name, argv, env) => {
    const cli = fakeCli({ files: { 'r.json': VALID }, env });

    await expect(runCli(argv, cli.deps)).resolves.toBe(2);

    expect(cli.tokens).toEqual([]);
    expect(cli.published).toEqual([]);
    expect(cli.err.join('\n')).not.toBe('');
  });
});

describe('findRepoRoot', () => {
  const on = (gitDirs: ReadonlyArray<string>) => ({
    exists: (path: string) => gitDirs.includes(path),
    home: '/home/alice',
  });

  it('finds the nearest folder with a .git entry', () => {
    expect(findRepoRoot('/home/alice/work/app/reviews/r.json', on(['/home/alice/work/app/.git']))).toBe('/home/alice/work/app');
  });

  it('prefers the nearest repo over one further up', () => {
    const fs = on(['/home/alice/work/.git', '/home/alice/work/app/.git']);
    expect(findRepoRoot('/home/alice/work/app/r.json', fs)).toBe('/home/alice/work/app');
  });

  it('ignores a dotfiles repo in the home folder', () => {
    expect(findRepoRoot('/home/alice/clients/acme/r.json', on(['/home/alice/.git']))).toBeUndefined();
  });

  it('ignores a .git above the home folder', () => {
    expect(findRepoRoot('/home/alice/notes/r.json', on(['/.git']))).toBeUndefined();
  });

  it('finds no repo when there is no home folder, so only the file name is shown', () => {
    expect(findRepoRoot('/srv/app/r.json', { exists: () => true, home: undefined })).toBeUndefined();
  });

  it('stops at the filesystem root outside the home folder', () => {
    expect(findRepoRoot('/tmp/scratch/r.json', on([]))).toBeUndefined();
    expect(findRepoRoot('/srv/app/r.json', on(['/srv/app/.git']))).toBe('/srv/app');
  });
});

describe('missingOnNoSuchFile', () => {
  const failing = (code: string) => async (): Promise<string> => {
    throw Object.assign(new Error(`${code}: failed, open 'x'`), { code });
  };

  it.each(['ENOENT', 'ENOTDIR', 'ENAMETOOLONG', 'ELOOP', 'EINVAL'])('%s means no such file: undefined', async (code) => {
    await expect(missingOnNoSuchFile(failing(code))('x')).resolves.toBeUndefined();
  });

  it('keeps a file that exists but cannot be read as an error', async () => {
    await expect(missingOnNoSuchFile(failing('EACCES'))('x')).rejects.toThrow('EACCES');
  });

  it('returns the contents of a readable file', async () => {
    await expect(missingOnNoSuchFile(async () => 'data')('x')).resolves.toBe('data');
  });

  // On a real disk a value over 255 bytes throws ENAMETOOLONG, not ENOENT. Were
  // that an "unreadable" file, publish would post the value as the path.
  it('publish refuses a long unknown-shape secret typed as <file>, which the disk rejects as too long', async () => {
    const secret = `eyJ${'x'.repeat(300)}`;
    const cli = fakeCli({ env: { GITHUB_TOKEN: TOKEN } });
    const deps: CliDeps = { ...cli.deps, readFile: missingOnNoSuchFile(failing('ENAMETOOLONG')) };

    await expect(runCli(['publish', secret, '--repo', 'owner/name', '--sha', HEAD], deps)).resolves.toBe(1);

    expect(cli.tokens).toEqual([]);
    expect(cli.published).toEqual([]);
  });
});

describe('homeOrUndefined', () => {
  it('is undefined when looking up the home folder throws', () => {
    expect(homeOrUndefined(() => {
      throw new Error('no home');
    })).toBeUndefined();
  });

  it('is the home folder when the lookup works', () => {
    expect(homeOrUndefined(() => '/home/alice')).toBe('/home/alice');
  });
});

describe('runCli usage', () => {
  it('--help prints usage and exits 0', async () => {
    const cli = fakeCli();

    await expect(runCli(['--help'], cli.deps)).resolves.toBe(0);

    expect(cli.out.join('\n')).toContain('review-record validate');
    expect(cli.out.join('\n')).toContain('GITHUB_TOKEN');
  });

  // GitHub lets only GitHub Apps create check runs, so the help must not
  // suggest a personal token will do (TASK-031).
  it('--help names the tokens that can publish, and says personal tokens cannot', async () => {
    const cli = fakeCli();

    await runCli(['--help'], cli.deps);

    const help = cli.out.join('\n').replace(/\s+/g, ' ');
    expect(help).toContain('GitHub App installation token');
    expect(help).toContain('GitHub Actions');
    expect(help).toContain('A personal access token cannot create checks.');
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
