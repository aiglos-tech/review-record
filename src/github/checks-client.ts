import { getOctokit } from '@actions/github';
import type { CheckRunOutput } from '../types.js';

// The one seam to GitHub. The core and the entry points only see this
// interface, so tests replace it without a network or an Octokit.
export interface ChecksClient {
  createCheckRun(owner: string, repo: string, run: CheckRunOutput): Promise<{ readonly htmlUrl: string }>;
}

export type ChecksClientOptions = {
  // Injected by tests; the real runner uses Node's global fetch.
  readonly fetch?: typeof fetch;
};

// Only the Checks API is called: a Pulls read would need `pull-requests: read`,
// and the Action promises `checks: write` + `contents: read` only (BRIEF §2.2).
export function createChecksClient(token: string, options: ChecksClientOptions = {}): ChecksClient {
  const octokit = getOctokit(token, options.fetch === undefined ? {} : { request: { fetch: options.fetch } });
  return {
    async createCheckRun(owner, repo, run) {
      const response = await octokit.rest.checks.create({
        owner,
        repo,
        name: run.name,
        head_sha: run.headSha,
        status: 'completed',
        conclusion: run.conclusion,
        output: run.output,
      });
      return { htmlUrl: response.data.html_url ?? '' };
    },
  };
}
