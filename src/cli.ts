import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { loadRecord, type ReadFile } from './core/load-record.js';
import { runReviewRecord } from './core/run.js';
import type { ChecksClient } from './github/checks-client.js';

export type CliDeps = {
  readonly readFile: ReadFile;
  readonly createClient: (token: string) => ChecksClient;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly out: (s: string) => void;
  readonly err: (s: string) => void;
  // Where relative paths resolve from, and how to find the repo a file sits in.
  // Injected so the shown path is testable without a real disk layout.
  readonly cwd: string;
  readonly repoRootOf: (absPath: string) => string | undefined;
};

// Exit codes. Unlike the Action, the CLI is a local tool, so a failure may be
// reported through the exit code (Critical Rule 8).
const OK = 0;
const FAILED = 1;
const USAGE = 2;

// The env var is recommended over --token because a flag lands in shell history.
// GitHub lets only GitHub Apps create check runs, so the token lines name the
// two kinds that work; a personal token with checks: write is refused.
const USAGE_TEXT = [
  'Usage:',
  '  review-record validate <file>',
  '  review-record publish <file> --repo <owner/name> --sha <sha> [--title <pr title>] [--token <token>]',
  '',
  'validate  Check a record against schema review-record/v1. Exit 0 if valid, 1 if not.',
  'publish   Post the review-record check on a commit, as the Action does,',
  '          except that a missing file is refused and nothing is posted.',
  '          The token is read from GITHUB_TOKEN (recommended: a --token flag',
  '          lands in your shell history). Use a GitHub App installation token',
  '          with Checks write, or GITHUB_TOKEN inside a GitHub Actions job.',
  '          A personal access token cannot create checks.',
  '          --title feeds the task fallback when the record has no task_ref.',
].join('\n');

// A classic (ghp_, gho_, ghu_, ghs_, ghr_) or fine-grained GitHub token. Typed
// where <file> goes, it would be published as the record's path.
const TOKEN_SHAPE = /^(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})$/;

// owner/name, each part without slashes or whitespace.
const REPO_PATTERN = /^([^/\s]+)\/([^/\s]+)$/;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function redact(message: string, token: string): string {
  return token === '' ? message : message.split(token).join('***');
}

function usageError(deps: CliDeps, problem: string): number {
  deps.err(`review-record: ${problem}`);
  deps.err(USAGE_TEXT);
  return USAGE;
}

async function validate(file: string, deps: CliDeps): Promise<number> {
  const result = await loadRecord(file, deps.readFile);
  switch (result.kind) {
    case 'valid':
      deps.out('valid');
      return OK;
    case 'missing':
      deps.err(`file not found: ${file}`);
      return FAILED;
    case 'invalid':
      for (const error of result.errors) deps.err(error);
      return FAILED;
  }
}

type PublishOptions = {
  readonly repo?: string;
  readonly sha?: string;
  readonly token?: string;
  readonly title?: string;
};

// The path is shown in the public check ("The review record at <path>…").
// The Action always shows a repo-relative path. A CLI user may type an absolute
// path, or run from another folder, which would publish their local layout (a
// username, a home folder). So the path is shown relative to the repo the file
// sits in, which is also what the Action shows; outside any repo, the file name.
// inRepo says which: a bare file name only looks repo-relative.
function displayPath(file: string, deps: CliDeps): { readonly shown: string; readonly inRepo: boolean } {
  const abs = resolve(deps.cwd, file);
  const root = deps.repoRootOf(abs);
  const inRepo = root !== undefined && abs !== root && !isOutside(root, abs);
  return { shown: inRepo ? relative(root, abs).split(sep).join('/') : basename(abs), inRepo };
}

// Node's read errors name the path as it was passed ("EACCES: …, open
// '/home/alice/…'"), and the core publishes that message in the summary.
// One pass over the original message, so a replacement is never matched again
// (the shown path can contain the typed one: run from `backend/`, typed
// `reviews/r.json`, shown `backend/reviews/r.json`).
function scrubPath(message: string, file: string, abs: string, shown: string): string {
  // The bare typed path is replaced only when it holds a separator: a short bare
  // name like "e" would otherwise mangle the words of the message.
  const bare = file.includes('/') || file.includes(sep) ? [abs, file] : [abs];
  const targets = [`'${file}'`, ...bare].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(targets.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  return message.replace(pattern, (hit) => (hit.startsWith("'") ? `'${shown}'` : shown));
}

// The nearest folder above the file holding a .git entry (a directory, or a
// file in a worktree). A .git in the home folder or above is a dotfiles repo,
// not a project: counting it would publish the user's folder names.
export function findRepoRoot(
  absPath: string,
  fs: { readonly exists: (path: string) => boolean; readonly home: string | undefined },
): string | undefined {
  // No home folder means no way to tell a project from a dotfiles repo, so
  // fail closed: no repo, and only the file name is shown.
  const home = fs.home;
  if (home === undefined) return undefined;
  const homeOrAbove = (dir: string): boolean => dir === home || !isOutside(dir, home);
  const up = (dir: string): string | undefined => {
    if (homeOrAbove(dir)) return undefined;
    if (fs.exists(join(dir, '.git'))) return dir;
    return dirname(dir) === dir ? undefined : up(dirname(dir));
  };
  return up(dirname(absPath));
}

// Read errors that mean "this path names no file", as opposed to a file that
// exists but cannot be read. ENOENT alone is not enough: a value over 255 bytes
// (a JWT, a long key) typed as <file> throws ENAMETOOLONG, and a path through a
// file ENOTDIR. Treated as unreadable, publish would post the value as the path;
// treated as missing, publish refuses it and posts nothing.
const NO_SUCH_FILE: ReadonlySet<string> = new Set(['ENOENT', 'ENOTDIR', 'ENAMETOOLONG', 'ELOOP', 'EINVAL']);

// Wraps the real reader for the bin: no such file → undefined (missing), any
// other read error is thrown on and reported as an invalid record.
export function missingOnNoSuchFile(read: (path: string) => Promise<string>): ReadFile {
  return async (path) => {
    try {
      return await read(path);
    } catch (error: unknown) {
      if (error instanceof Error && 'code' in error && NO_SUCH_FILE.has(String(error.code))) return undefined;
      throw error;
    }
  };
}

// os.homedir() throws when there is no HOME and no passwd entry (a container run
// with an arbitrary --user). That is "no home", not a reason to crash publish.
export function homeOrUndefined(get: () => string): string | undefined {
  try {
    return get();
  } catch {
    return undefined;
  }
}

// True when `path` is not `dir` and not inside it.
function isOutside(dir: string, path: string): boolean {
  const rel = relative(dir, path);
  return rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel);
}

// A value the user typed, safe to echo: a token typed in the wrong place is not.
function echo(value: string): string {
  return looksLikeToken(value) ? '<a value that looks like a token>' : value;
}

function looksLikeToken(value: string): boolean {
  return TOKEN_SHAPE.test(value.trim());
}

async function publish(file: string, options: PublishOptions, deps: CliDeps): Promise<number> {
  const repoMatch = options.repo === undefined ? null : REPO_PATTERN.exec(options.repo);
  const token = options.token || deps.env['GITHUB_TOKEN'] || '';
  if (options.repo === undefined) return usageError(deps, 'publish needs --repo <owner/name>');
  if (repoMatch === null) return usageError(deps, `--repo must be owner/name, got "${echo(options.repo)}"`);
  if (options.sha === undefined || options.sha === '') return usageError(deps, 'publish needs --sha <sha>');
  if (token === '') return usageError(deps, 'publish needs a token: set GITHUB_TOKEN (or pass --token)');

  const [, owner = '', repo = ''] = repoMatch;
  const title = options.title === undefined || options.title === '' ? {} : { prTitle: options.title };
  const { shown, inRepo } = displayPath(file, deps);
  // Built at first use and reused, as the Action does, so both entry points
  // reach runReviewRecord the same way and a client that cannot be built is a
  // failed write (and a stale warning) rather than a crash.
  let built: ChecksClient | undefined;
  const real = (): ChecksClient => (built ??= deps.createClient(token));
  const client: ChecksClient = {
    createCheckRun: async (o, r, run) => real().createCheckRun(o, r, run),
    // Outside a repo the shown path is the bare file name, which could equal
    // the repo's record path. A file that is not in the repo is never the
    // record's own commit, so the read is refused and the review stays stale.
    changedFiles: async (o, r, base, head) => {
      if (!inRepo) throw new Error('the record file is not in a repository');
      return real().changedFiles(o, r, base, head);
    },
  };
  const abs = resolve(deps.cwd, file);
  // Read once, here, before anything is posted. A missing file is refused rather
  // than published as the "no record" check: a value typed as <file> may be a
  // secret of a shape the token guard does not know, and that check would
  // publish it. So a typed <file> reaches the check only when it names a real file.
  let raw: string | undefined;
  let readError: Error | undefined;
  try {
    raw = await deps.readFile(file);
  } catch (error: unknown) {
    readError = new Error(scrubPath(messageOf(error), file, abs, shown));
  }
  if (raw === undefined && readError === undefined) {
    deps.err(`review-record: file not found: ${echo(shown)}`);
    return FAILED;
  }
  // The core reads the path it is given, so the reader hands back what was read
  // while the core sees, and publishes, only the display path. An unreadable
  // file still becomes the neutral invalid check, with the path scrubbed.
  const readFile = async (): Promise<string | undefined> => {
    if (readError !== undefined) throw readError;
    return raw;
  };
  const result = await runReviewRecord(
    { readFile, client },
    { path: shown, target: { owner, repo, headSha: options.sha, ...title } },
  );

  if (result.published) {
    deps.out(`published the ${result.conclusion} check: ${result.checkUrl ?? ''}`);
    return OK;
  }
  deps.err(redact(`review-record: the check was not published (${result.error ?? 'unknown error'})`, token));
  return FAILED;
}

// The CLI entry: parse the arguments, call the core, return the exit code.
// The bin turns the returned code into the exit code; nothing here exits the process.
export async function runCli(argv: ReadonlyArray<string>, deps: CliDeps): Promise<number> {
  let token = '';
  try {
    const parsed = parseArgs({
      args: [...argv],
      allowPositionals: true,
      strict: true,
      options: {
        repo: { type: 'string' },
        sha: { type: 'string' },
        token: { type: 'string' },
        title: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
      },
    });
    const { values, positionals } = parsed;
    token = values.token ?? '';

    if (values.help === true) {
      deps.out(USAGE_TEXT);
      return OK;
    }
    // --title is published as the task fallback and --sha is sent to the API, so
    // a token typed into either is refused, never echoed. Like <file> below.
    for (const flag of ['repo', 'sha', 'title'] as const) {
      const value = values[flag];
      if (value !== undefined && looksLikeToken(value)) {
        return usageError(deps, `--${flag} looks like a GitHub token — pass the token through GITHUB_TOKEN`);
      }
    }
    const [command, file, ...extra] = positionals;
    if (command === undefined) return usageError(deps, 'no command given');
    if (command !== 'validate' && command !== 'publish') return usageError(deps, `unknown command "${echo(command)}"`);
    if (file === undefined || file === '') return usageError(deps, `${command} needs a <file>`);
    // Not echoed, and refused for validate too, whose errors reach a terminal or a CI log.
    if (looksLikeToken(file)) {
      return usageError(deps, 'the <file> argument looks like a GitHub token — pass it through GITHUB_TOKEN');
    }
    // Not echoed: a stray argument is often a token typed without --token.
    if (extra.length > 0) return usageError(deps, `${extra.length} unexpected argument(s) after <file>`);

    return command === 'validate' ? await validate(file, deps) : await publish(file, values, deps);
  } catch (error: unknown) {
    // parseArgs throws on an unknown or malformed flag: that is a usage error.
    if (error instanceof TypeError && 'code' in error && String(error.code).startsWith('ERR_PARSE_ARGS')) {
      return usageError(deps, redact(error.message, deps.env['GITHUB_TOKEN'] ?? ''));
    }
    deps.err(redact(`review-record: ${messageOf(error)}`, token || deps.env['GITHUB_TOKEN'] || ''));
    return FAILED;
  }
}
