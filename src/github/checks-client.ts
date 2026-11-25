import { getOctokit } from '@actions/github';
import type { CheckRunOutput } from '../types.js';

// What changed between two commits, as GitHub's compare reports it: `status` is
// `ahead`, `behind`, `diverged` or `identical`; `files` are repo-relative paths.
export type ChangedFiles = { readonly status: string; readonly files: ReadonlyArray<string> };

// The one seam to GitHub. The core and the entry points only see this
// interface, so tests replace it without a network or an Octokit.
export interface ChecksClient {
  createCheckRun(owner: string, repo: string, run: CheckRunOutput): Promise<{ readonly htmlUrl: string }>;
  changedFiles(owner: string, repo: string, base: string, head: string): Promise<ChangedFiles>;
}

export type ChecksClientOptions = {
  // Injected by tests; the real runner uses Node's global fetch.
  readonly fetch?: typeof fetch;
};

// Two APIs only, both within the Action's `checks: write` + `contents: read`
// (BRIEF §2.2): the Checks API for the one write, and the Repos compare read,
// which tells whether the record's own commit is the only change since the
// reviewed one. A Pulls read would need `pull-requests: read`, so none is made.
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
    // Compare lists at most 300 files with no paging. The caller only needs to
    // know whether exactly one file changed, so the cap never changes its answer.
    // A rename is one entry with two paths; both are listed, so a file moved
    // onto the record path never reads as "only the record changed".
    async changedFiles(owner, repo, base, head) {
      const response = await octokit.rest.repos.compareCommitsWithBasehead({ owner, repo, basehead: `${base}...${head}` });
      const files = (response.data.files ?? []).flatMap((f) =>
        f.previous_filename === undefined ? [f.filename] : [f.filename, f.previous_filename],
      );
      return { status: response.data.status, files };
    },
  };
}
