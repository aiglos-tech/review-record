import { describe, expect, it } from 'vitest';
import { runReviewRecord } from '../src/core/run.js';
import type { ChecksClient } from '../src/github/checks-client.js';
import type { CheckRunOutput, PublishTarget } from '../src/types.js';
import { buildRecord } from './support/build-record.js';

const HEAD = 'abc1234def5678abc1234def5678abc1234def56';
const TARGET: PublishTarget = { owner: 'owner', repo: 'name', headSha: HEAD };
const VALID = JSON.stringify(buildRecord({ pr: { repo: 'owner/name', number: 42, head_sha: HEAD } }), null, 2);

function recordingClient(): { client: ChecksClient; runs: CheckRunOutput[]; targets: string[] } {
  const runs: CheckRunOutput[] = [];
  const targets: string[] = [];
  const client: ChecksClient = {
    async createCheckRun(owner, repo, run) {
      targets.push(`${owner}/${repo}`);
      runs.push(run);
      return { htmlUrl: 'https://github.com/owner/name/runs/1' };
    },
  };
  return { client, runs, targets };
}

describe('runReviewRecord', () => {
  it('publishes one success check carrying the table and the record for a valid file (§5.2)', async () => {
    const { client, runs, targets } = recordingClient();

    const result = await runReviewRecord({ readFile: async () => VALID, client }, { path: 'review-record.json', target: TARGET });

    expect(result).toEqual({ conclusion: 'success', published: true, checkUrl: 'https://github.com/owner/name/runs/1' });
    expect(runs).toHaveLength(1);
    expect(targets).toEqual(['owner/name']);
    expect(runs[0]?.name).toBe('review-record');
    expect(runs[0]?.headSha).toBe(HEAD);
    expect(runs[0]?.conclusion).toBe('success');
    expect(runs[0]?.output.summary).toContain('|');
    expect(runs[0]?.output.text).toContain(VALID);
  });

  it('publishes one neutral check for a missing file (§5.3)', async () => {
    const { client, runs } = recordingClient();

    const result = await runReviewRecord({ readFile: async () => undefined, client }, { path: 'review-record.json', target: TARGET });

    expect(result.conclusion).toBe('neutral');
    expect(result.published).toBe(true);
    expect(runs).toHaveLength(1);
    expect(runs[0]?.conclusion).toBe('neutral');
  });

  it('publishes one neutral check listing the errors for an invalid file (§5.3)', async () => {
    const { client, runs } = recordingClient();
    const invalid = JSON.stringify(buildRecord({ rounds: 0 }));

    const result = await runReviewRecord({ readFile: async () => invalid, client }, { path: 'review-record.json', target: TARGET });

    expect(result.conclusion).toBe('neutral');
    expect(runs).toHaveLength(1);
    expect(runs[0]?.conclusion).toBe('neutral');
    expect(runs[0]?.output.summary).toContain('/rounds');
  });

  it('reads the path it is given', async () => {
    const { client } = recordingClient();
    const asked: string[] = [];

    await runReviewRecord({ readFile: async (p) => { asked.push(p); return VALID; }, client }, { path: 'reviews/r.json', target: TARGET });

    expect(asked).toEqual(['reviews/r.json']);
  });

  it('resolves with published: false and the error when the client throws, never rejecting', async () => {
    const client: ChecksClient = {
      async createCheckRun() {
        throw new Error('Resource not accessible by integration');
      },
    };

    const result = await runReviewRecord({ readFile: async () => VALID, client }, { path: 'review-record.json', target: TARGET });

    expect(result).toEqual({ conclusion: 'success', published: false, error: 'Resource not accessible by integration' });
  });

  it('passes the HTTP status of a refused write through, so the Action can tell a read-only token apart', async () => {
    const client: ChecksClient = {
      async createCheckRun() {
        throw Object.assign(new Error('Resource not accessible by integration'), { status: 403 });
      },
    };

    const result = await runReviewRecord({ readFile: async () => VALID, client }, { path: 'review-record.json', target: TARGET });

    expect(result).toEqual({ conclusion: 'success', published: false, error: 'Resource not accessible by integration', status: 403 });
  });

  it('carries no status when the error has no numeric one', async () => {
    const client: ChecksClient = {
      async createCheckRun() {
        throw Object.assign(new Error('odd'), { status: '403' });
      },
    };

    const result = await runReviewRecord({ readFile: async () => VALID, client }, { path: 'review-record.json', target: TARGET });

    expect(result).not.toHaveProperty('status');
  });

  it('still publishes neutral when the reader rejects', async () => {
    const { client, runs } = recordingClient();

    const result = await runReviewRecord(
      { readFile: async () => { throw new Error('EACCES'); }, client },
      { path: 'review-record.json', target: TARGET },
    );

    expect(result.conclusion).toBe('neutral');
    expect(runs).toHaveLength(1);
  });
});
