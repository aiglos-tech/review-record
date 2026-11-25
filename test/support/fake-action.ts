import type { ActionDeps } from '../../src/action.js';
import type { ChecksClient } from '../../src/github/checks-client.js';
import type { CheckRunOutput } from '../../src/types.js';

// A recording stand-in for @actions/core, the event context and the Checks API,
// so the Action's entry logic runs without a runner or a network.
export type CoreCall = { readonly fn: string; readonly args: ReadonlyArray<unknown> };

export type FakeOptions = {
  readonly inputs?: Readonly<Record<string, string>>;
  readonly payload?: Record<string, unknown>;
  readonly sha?: string;
  readonly file?: string | undefined;
  readonly readFile?: (path: string) => Promise<string | undefined>;
  readonly client?: ChecksClient;
  readonly repoThrows?: boolean;
  readonly createClientThrows?: boolean;
  readonly setOutputThrows?: boolean;
};

export type Fake = {
  readonly deps: ActionDeps;
  readonly calls: CoreCall[];
  readonly published: Array<{ readonly owner: string; readonly repo: string; readonly run: CheckRunOutput }>;
  readonly tokens: string[];
  readonly paths: string[];
};

export const CONTEXT_SHA = 'merge000merge000merge000merge000merge000';

export function fakeAction(options: FakeOptions = {}): Fake {
  const calls: CoreCall[] = [];
  const published: Fake['published'] = [];
  const tokens: string[] = [];
  const paths: string[] = [];
  const inputs = options.inputs ?? {};
  const record = (fn: string) => (...args: unknown[]): void => {
    calls.push({ fn, args });
  };

  const defaultClient: ChecksClient = {
    async createCheckRun(owner, repo, run) {
      published.push({ owner, repo, run });
      return { htmlUrl: 'https://github.com/owner/name/runs/1' };
    },
    // Unstubbed, the compare read fails, which keeps today's stale warning.
    async changedFiles() {
      throw new Error('compare not stubbed');
    },
  };

  const context = {
    sha: options.sha ?? CONTEXT_SHA,
    payload: options.payload ?? {},
    get repo(): { owner: string; repo: string } {
      if (options.repoThrows === true) throw new Error('context.repo requires a GITHUB_REPOSITORY environment variable');
      return { owner: 'owner', repo: 'name' };
    },
  };

  const deps: ActionDeps = {
    core: {
      getInput: (name: string): string => {
        calls.push({ fn: 'getInput', args: [name] });
        return inputs[name] ?? '';
      },
      setSecret: record('setSecret'),
      setOutput: (...args: unknown[]): void => {
        if (options.setOutputThrows === true) throw new Error('Unable to process file command');
        calls.push({ fn: 'setOutput', args });
      },
      info: record('info'),
      warning: record('warning'),
    },
    context,
    readFile: async (path) => {
      paths.push(path);
      if (options.readFile !== undefined) return options.readFile(path);
      return 'file' in options ? options.file : undefined;
    },
    createClient: (token) => {
      tokens.push(token);
      if (options.createClientThrows === true) throw new Error('cannot build client');
      return options.client ?? defaultClient;
    },
  };

  return { deps, calls, published, tokens, paths };
}
