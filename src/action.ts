import { DEFAULT_RECORD_PATH } from './core/constants.js';
import type { ReadFile } from './core/load-record.js';
import { runReviewRecord } from './core/run.js';
import type { ChecksClient } from './github/checks-client.js';

export type ActionDeps = {
  readonly core: Pick<typeof import('@actions/core'), 'getInput' | 'setSecret' | 'setOutput' | 'info' | 'warning'>;
  readonly context: Pick<typeof import('@actions/github').context, 'repo' | 'sha' | 'payload'>;
  readonly readFile: ReadFile;
  readonly createClient: (token: string) => ChecksClient;
};

// Shown only on a 403. Two setups get one, and the message cannot tell them
// apart: a fork's pull_request run (read-only token) and a same-repo job whose
// `permissions:` block leaves out checks. Naming only one sends the other to
// the wrong fix. On a server error, a bad `sha` or an empty token neither
// cause applies, so no hint is shown.
const FORBIDDEN_HINT =
  'The token cannot write checks. On a pull request from a fork it is read-only (see README → Forks). Otherwise, add `checks: write` under the job\'s `permissions:`.';
const FORBIDDEN = 403;

function stringOr(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// The runner masks the token once setSecret has run, but a message built here
// could still reach a log before that or outside a runner; strip it anyway.
function redact(message: string, token: string): string {
  return token === '' ? message : message.split(token).join('***');
}

// The Action entry: read inputs and the event, call the shared run, report.
// Every path ends in a warning at worst — the job is never failed over the
// record (BRIEF §1: never blocks).
export async function runAction(deps: ActionDeps): Promise<void> {
  const { core, context } = deps;
  let token = '';
  // Set once the write has succeeded, so a later failure (writing an output)
  // is not reported as "nothing was published".
  let publishedUrl: string | undefined;
  try {
    token = core.getInput('token');
    if (token !== '') core.setSecret(token);

    const path = core.getInput('path') || DEFAULT_RECORD_PATH;
    const payload = context.payload;
    // On pull_request events context.sha is the test merge commit, not the PR
    // head, so the check would land on a commit nobody pushed.
    const headSha =
      stringOr(core.getInput('sha')) ??
      stringOr(payload.pull_request?.head?.sha) ??
      stringOr(payload.workflow_run?.head_sha) ??
      context.sha;
    const prTitle = stringOr(payload.pull_request?.title);
    const { owner, repo } = context.repo;
    // Built at first use, so a client that cannot be built (an empty token)
    // leaves the stale warning and fails the write rather than the run: the record is
    // still read and its conclusion still reported. Built once, then reused.
    let built: ChecksClient | undefined;
    const real = (): ChecksClient => (built ??= deps.createClient(token));
    const client: ChecksClient = {
      createCheckRun: async (o, r, run) => real().createCheckRun(o, r, run),
      changedFiles: async (o, r, base, head) => real().changedFiles(o, r, base, head),
    };

    const result = await runReviewRecord(
      { readFile: deps.readFile, client },
      { path, target: { owner, repo, headSha, ...(prTitle === undefined ? {} : { prTitle }) } },
    );

    publishedUrl = result.checkUrl;
    core.setOutput('conclusion', result.conclusion);
    core.setOutput('check-url', result.checkUrl ?? '');
    if (result.published) {
      core.info(`review-record: published the ${result.conclusion} check: ${result.checkUrl ?? ''}`);
    } else {
      const hint = result.status === FORBIDDEN ? ` ${FORBIDDEN_HINT}` : '';
      core.warning(redact(`review-record: the check was not published (${result.error ?? 'unknown error'}).${hint}`, token));
    }
  } catch (error: unknown) {
    const message = publishedUrl === undefined
      ? `review-record: nothing was published (${messageOf(error)}).`
      : `review-record: the check was published (${publishedUrl}), but reporting the result failed (${messageOf(error)}).`;
    core.warning(redact(message, token));
  }
}
