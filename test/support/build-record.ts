// One place that knows what a minimal valid record looks like, so tests
// override only the field they are about instead of hand-rolling the JSON.
export type RecordShape = { readonly [key: string]: unknown };

export function buildRecord(overrides: RecordShape = {}): RecordShape {
  return {
    schema: 'review-record/v1',
    pr: { repo: 'owner/name', number: 42, head_sha: 'abc123' },
    reviewer: { name: 'Reviewer', kind: 'human' },
    rounds: 1,
    findings: [],
    questions: [],
    recorded_at: '2026-10-22T10:00:00Z',
    ...overrides,
  };
}
