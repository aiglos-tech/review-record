import { describe, expect, it } from 'vitest';
import { createChecksClient } from '../src/github/checks-client.js';
import type { CheckRunOutput } from '../src/types.js';

type Sent = { readonly url: string; readonly method: string; readonly body: unknown; readonly auth: string | null };

function stubFetch(status: number, reply: unknown): { fetch: typeof fetch; sent: Sent[] } {
  const sent: Sent[] = [];
  const stub = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const request = new Request(input, init);
    const text = await request.text();
    sent.push({
      url: request.url,
      method: request.method,
      body: text === '' ? undefined : JSON.parse(text),
      auth: request.headers.get('authorization'),
    });
    return new Response(JSON.stringify(reply), { status, headers: { 'content-type': 'application/json' } });
  };
  return { fetch: stub as typeof fetch, sent };
}

const RUN: CheckRunOutput = {
  name: 'review-record',
  headSha: 'abc1234def5678abc1234def5678abc1234def56',
  conclusion: 'success',
  output: { title: 'T', summary: 'S', text: '```json\n{}\n```' },
};

describe('createChecksClient', () => {
  it('creates one completed check run with the payload mapped to the REST fields', async () => {
    const { fetch, sent } = stubFetch(201, { html_url: 'https://github.com/o/r/runs/7' });
    const client = createChecksClient('tok-123', { fetch });

    const result = await client.createCheckRun('o', 'r', RUN);

    expect(result).toEqual({ htmlUrl: 'https://github.com/o/r/runs/7' });
    expect(sent).toHaveLength(1);
    expect(sent[0]?.method).toBe('POST');
    expect(sent[0]?.url).toBe('https://api.github.com/repos/o/r/check-runs');
    expect(sent[0]?.auth).toBe('token tok-123');
    expect(sent[0]?.body).toEqual({
      name: 'review-record',
      head_sha: RUN.headSha,
      status: 'completed',
      conclusion: 'success',
      output: { title: 'T', summary: 'S', text: '```json\n{}\n```' },
    });
  });

  it('omits output.text when the payload has none', async () => {
    const { fetch, sent } = stubFetch(201, { html_url: 'u' });
    const client = createChecksClient('tok', { fetch });

    await client.createCheckRun('o', 'r', { ...RUN, conclusion: 'neutral', output: { title: 'T', summary: 'S' } });

    expect(sent[0]?.body).toMatchObject({ conclusion: 'neutral', output: { title: 'T', summary: 'S' } });
    expect((sent[0]?.body as { output: Record<string, unknown> }).output).not.toHaveProperty('text');
  });

  it('rejects when GitHub refuses the write (the caller turns it into a warning)', async () => {
    const { fetch } = stubFetch(403, { message: 'Resource not accessible by integration' });
    const client = createChecksClient('tok', { fetch });

    await expect(client.createCheckRun('o', 'r', RUN)).rejects.toThrow(/Resource not accessible/);
  });

  // The Action shows the fork hint only on a 403, read from this field: if an
  // Octokit upgrade or a wrapper dropped it, the hint would vanish silently.
  it.each([403, 422, 500])('rejects with the numeric HTTP status (%i) the core reads', async (status) => {
    const { fetch } = stubFetch(status, { message: 'refused' });
    const client = createChecksClient('tok', { fetch });

    await expect(client.createCheckRun('o', 'r', RUN)).rejects.toMatchObject({ status });
  });
});

describe('createChecksClient changedFiles', () => {
  it('reads the three-dot compare from base to head and returns its status and file names', async () => {
    const { fetch, sent } = stubFetch(200, {
      status: 'ahead',
      files: [{ filename: 'review-record.json', status: 'modified' }, { filename: 'src/a.ts', status: 'added' }],
    });
    const client = createChecksClient('tok', { fetch });

    const result = await client.changedFiles('o', 'r', 'abc1234', 'def5678');

    expect(result).toEqual({ status: 'ahead', files: ['review-record.json', 'src/a.ts'] });
    expect(sent).toHaveLength(1);
    expect(sent[0]?.method).toBe('GET');
    expect(sent[0]?.url).toBe('https://api.github.com/repos/o/r/compare/abc1234...def5678');
  });

  // A rename is one entry, but two paths changed: the old one is gone. Listing
  // both keeps a file moved onto the record path from reading as "only the record".
  it('lists both paths of a renamed file', async () => {
    const { fetch } = stubFetch(200, {
      status: 'ahead',
      files: [{ filename: 'review-record.json', status: 'renamed', previous_filename: 'src/a.ts' }],
    });
    const client = createChecksClient('tok', { fetch });

    await expect(client.changedFiles('o', 'r', 'abc1234', 'def5678')).resolves.toEqual({
      status: 'ahead',
      files: ['review-record.json', 'src/a.ts'],
    });
  });

  it('returns no files when GitHub sends none', async () => {
    const { fetch } = stubFetch(200, { status: 'identical' });
    const client = createChecksClient('tok', { fetch });

    await expect(client.changedFiles('o', 'r', 'abc1234', 'def5678')).resolves.toEqual({ status: 'identical', files: [] });
  });

  it('rejects when GitHub refuses the read (the core keeps the stale warning)', async () => {
    const { fetch } = stubFetch(404, { message: 'Not Found' });
    const client = createChecksClient('tok', { fetch });

    await expect(client.changedFiles('o', 'r', 'abc1234', 'def5678')).rejects.toThrow(/Not Found/);
  });
});
