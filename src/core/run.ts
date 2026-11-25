import type { ChecksClient } from '../github/checks-client.js';
import type { Conclusion, PublishTarget } from '../types.js';
import { loadRecord, type ReadFile } from './load-record.js';
import { toCheckRun } from './to-check-run.js';

export type RunDeps = {
  readonly readFile: ReadFile;
  readonly client: ChecksClient;
};

export type RunInput = {
  readonly path: string;
  readonly target: PublishTarget;
};

export type RunResult = {
  // The conclusion the check was published with — or would have been, when
  // the write failed.
  readonly conclusion: Conclusion;
  readonly published: boolean;
  readonly checkUrl?: string;
  readonly error?: string;
  // The HTTP status of a failed write, when the client gave one. The Action
  // needs it to tell a read-only token (403, e.g. a fork) from a server error
  // or a bad commit, which a fork hint would only mislead about.
  readonly status?: number;
};

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// Duck-typed so the core never imports Octokit: the client seam stays an
// interface, and any client that throws a numeric status is understood.
function statusOf(error: unknown): number | undefined {
  return typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number'
    ? error.status
    : undefined;
}

// Shared by the Action and the CLI, so both publish the same check. Everything
// is computed before the single write, so a failure before it changes nothing
// on GitHub. Never rejects: a rejected promise reaching an entry point could
// fail the job, and review-record never blocks.
export async function runReviewRecord(deps: RunDeps, input: RunInput): Promise<RunResult> {
  let conclusion: Conclusion = 'neutral';
  try {
    const result = await loadRecord(input.path, deps.readFile);
    const run = toCheckRun(result, input.target);
    conclusion = run.conclusion;
    const { htmlUrl } = await deps.client.createCheckRun(input.target.owner, input.target.repo, run);
    return { conclusion, published: true, checkUrl: htmlUrl };
  } catch (error: unknown) {
    const status = statusOf(error);
    return { conclusion, published: false, error: messageOf(error), ...(status === undefined ? {} : { status }) };
  }
}
