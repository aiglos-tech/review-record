import { describe, expect, it } from 'vitest';
import { runReviewRecord } from '../src/core/run.js';
import type { ChecksClient } from '../src/github/checks-client.js';
import type { CheckRunOutput, PublishTarget } from '../src/types.js';
import { buildRecord } from './support/build-record.js';

const HEAD = 'abc1234def5678abc1234def5678abc1234def56';
const TARGET: PublishTarget = { owner: 'owner', repo: 'name', headSha: HEAD };
const VALID = JSON.stringify(buildRecord({ pr: { repo: 'owner/name', number: 42, head_sha: HEAD } }), null, 2);

type Compare = Awaited<ReturnType<ChecksClient['changedFiles']>>;

function recordingClient(compare?: () => Promise<Compare>): {
  client: ChecksClient;
  runs: CheckRunOutput[];
  targets: string[];
  compared: string[][];
} {
  const runs: CheckRunOutput[] = [];
  const targets: string[] = [];
  const compared: string[][] = [];
  const client: ChecksClient = {
    async createCheckRun(owner, repo, run) {
      targets.push(`${owner}/${repo}`);
      runs.push(run);
      return { htmlUrl: 'https://github.com/owner/name/runs/1' };
    },
    async changedFiles(owner, repo, base, head) {
      compared.push([owner, repo, base, head]);
      if (compare === undefined) throw new Error('compare not stubbed');
      return compare();
    },
  };
  return { client, runs, targets, compared };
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
      async changedFiles() {
        throw new Error('compare not stubbed');
      },
      async createCheckRun() {
        throw new Error('Resource not accessible by integration');
      },
    };

    const result = await runReviewRecord({ readFile: async () => VALID, client }, { path: 'review-record.json', target: TARGET });

    expect(result).toEqual({ conclusion: 'success', published: false, error: 'Resource not accessible by integration' });
  });

  it('passes the HTTP status of a refused write through, so the Action can tell a read-only token apart', async () => {
    const client: ChecksClient = {
      async changedFiles() {
        throw new Error('compare not stubbed');
      },
      async createCheckRun() {
        throw Object.assign(new Error('Resource not accessible by integration'), { status: 403 });
      },
    };

    const result = await runReviewRecord({ readFile: async () => VALID, client }, { path: 'review-record.json', target: TARGET });

    expect(result).toEqual({ conclusion: 'success', published: false, error: 'Resource not accessible by integration', status: 403 });
  });

  it('carries no status when the error has no numeric one', async () => {
    const client: ChecksClient = {
      async changedFiles() {
        throw new Error('compare not stubbed');
      },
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

// BRIEF §2.1: committing the record after the review is not a change the
// review missed, so a head whose only change since head_sha is the record file
// is not stale. Anything else, a failed read included, keeps the warning.
describe('runReviewRecord: the record-only commit', () => {
  const REVIEWED = 'def5678abc1234def5678abc1234def5678abc12';
  const AFTER = JSON.stringify(buildRecord({ pr: { repo: 'owner/name', number: 42, head_sha: REVIEWED } }), null, 2);
  const ONLY_RECORD_LINE = `Reviewed commit ${REVIEWED}; the only later change is the record file.`;
  const run = (client: ChecksClient, path = 'review-record.json') =>
    runReviewRecord({ readFile: async () => AFTER, client }, { path, target: TARGET });

  it('shows no stale warning, and says so, when only the record changed since the reviewed commit', async () => {
    const { client, runs, compared } = recordingClient(async () => ({ status: 'ahead', files: ['review-record.json'] }));

    const result = await run(client);

    expect(result).toMatchObject({ conclusion: 'success', published: true });
    expect(compared).toEqual([['owner', 'name', REVIEWED, HEAD]]);
    expect(runs[0]?.output.summary).not.toContain('Stale review');
    expect(runs[0]?.output.summary).toContain(ONLY_RECORD_LINE);
  });

  it('matches a path given with a leading ./', async () => {
    const { client, runs } = recordingClient(async () => ({ status: 'ahead', files: ['reviews/r.json'] }));

    await run(client, './reviews/r.json');

    expect(runs[0]?.output.summary).not.toContain('Stale review');
  });

  it.each([
    ['the record and another file changed', { status: 'ahead', files: ['review-record.json', 'src/a.ts'] }],
    ['another file changed', { status: 'ahead', files: ['src/a.ts'] }],
    ['nothing is listed', { status: 'ahead', files: [] }],
    ['the head diverged from the reviewed commit', { status: 'diverged', files: ['review-record.json'] }],
    ['the head is behind the reviewed commit', { status: 'behind', files: ['review-record.json'] }],
  ])('keeps the stale warning when %s', async (_name, compare) => {
    const { client, runs } = recordingClient(async () => compare);

    await run(client);

    expect(runs[0]?.output.summary).toContain('Stale review');
    expect(runs[0]?.output.summary).not.toContain('only later change');
  });

  it('keeps the stale warning when the changed file is not the record the check read', async () => {
    const { client, runs } = recordingClient(async () => ({ status: 'ahead', files: ['review-record.json'] }));

    await run(client, 'reviews/r.json');

    expect(runs[0]?.output.summary).toContain('Stale review');
  });

  it('keeps the stale warning and still publishes when the compare read rejects', async () => {
    const { client, runs } = recordingClient(async () => { throw new Error('Not Found'); });

    const result = await run(client);

    expect(result).toEqual({ conclusion: 'success', published: true, checkUrl: 'https://github.com/owner/name/runs/1' });
    expect(runs).toHaveLength(1);
    expect(runs[0]?.output.summary).toContain('Stale review');
  });

  it('does not read the compare when head_sha already matches the head', async () => {
    const { client, compared } = recordingClient(async () => ({ status: 'ahead', files: ['review-record.json'] }));

    await runReviewRecord({ readFile: async () => VALID, client }, { path: 'review-record.json', target: TARGET });

    expect(compared).toEqual([]);
  });

  it('does not read the compare for a head_sha shorter than 7 characters, which stays stale', async () => {
    const { client, runs, compared } = recordingClient(async () => ({ status: 'ahead', files: ['review-record.json'] }));
    const short = JSON.stringify(buildRecord({ pr: { repo: 'owner/name', number: 42, head_sha: 'abc12' } }));

    await runReviewRecord({ readFile: async () => short, client }, { path: 'review-record.json', target: TARGET });

    expect(compared).toEqual([]);
    expect(runs[0]?.output.summary).toContain('Stale review');
  });

  it('does not read the compare for an invalid record', async () => {
    const { client, compared } = recordingClient(async () => ({ status: 'ahead', files: ['review-record.json'] }));

    await runReviewRecord({ readFile: async () => JSON.stringify(buildRecord({ rounds: 0 })), client }, { path: 'review-record.json', target: TARGET });

    expect(compared).toEqual([]);
  });
});
