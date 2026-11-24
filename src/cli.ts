import { basename, isAbsolute, normalize, sep } from 'node:path';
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
};

// Exit codes. Unlike the Action, the CLI is a local tool, so a failure may be
// reported through the exit code (Critical Rule 8).
const OK = 0;
const FAILED = 1;
const USAGE = 2;

// The env var is recommended over --token because a flag lands in shell history.
const USAGE_TEXT = [
  'Usage:',
  '  review-record validate <file>',
  '  review-record publish <file> --repo <owner/name> --sha <sha> [--title <pr title>] [--token <token>]',
  '',
  'validate  Check a record against schema review-record/v1. Exit 0 if valid, 1 if not.',
  'publish   Post the review-record check on a commit, as the Action does.',
  '          The token is read from GITHUB_TOKEN (recommended: a --token flag',
  '          lands in your shell history). It needs checks: write.',
  '          --title feeds the task fallback when the record has no task_ref.',
].join('\n');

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
// The Action always passes a repo-relative path; a CLI user may type an
// absolute one, or one above the working directory, which would publish their
// local layout (a username, a home folder). Those show only the file name.
// A relative path is shown normalised, so it matches what the Action shows.
function displayPath(file: string): string {
  const normal = normalize(file).split(sep).join('/');
  return isAbsolute(file) || normal === '..' || normal.startsWith('../') ? basename(file) : normal;
}

async function publish(file: string, options: PublishOptions, deps: CliDeps): Promise<number> {
  const repoMatch = options.repo === undefined ? null : REPO_PATTERN.exec(options.repo);
  const token = options.token || deps.env['GITHUB_TOKEN'] || '';
  if (options.repo === undefined) return usageError(deps, 'publish needs --repo <owner/name>');
  if (repoMatch === null) return usageError(deps, `--repo must be owner/name, got "${options.repo}"`);
  if (options.sha === undefined || options.sha === '') return usageError(deps, 'publish needs --sha <sha>');
  if (token === '') return usageError(deps, 'publish needs a token: set GITHUB_TOKEN (or pass --token)');

  const [, owner = '', repo = ''] = repoMatch;
  // Built at the write, as the Action does, so both entry points reach
  // runReviewRecord the same way and a client that cannot be built is a failed
  // write rather than a crash.
  const client: ChecksClient = {
    createCheckRun: async (o, r, run) => deps.createClient(token).createCheckRun(o, r, run),
  };
  const title = options.title === undefined || options.title === '' ? {} : { prTitle: options.title };
  const result = await runReviewRecord(
    // The core reads the path it is given, so the reader is bound to the real
    // file while the core sees, and publishes, only the display path.
    { readFile: async () => deps.readFile(file), client },
    { path: displayPath(file), target: { owner, repo, headSha: options.sha, ...title } },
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
    const [command, file, ...extra] = positionals;
    if (command === undefined) return usageError(deps, 'no command given');
    if (command !== 'validate' && command !== 'publish') return usageError(deps, `unknown command "${command}"`);
    if (file === undefined) return usageError(deps, `${command} needs a <file>`);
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
