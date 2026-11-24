import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { describe, expect, it } from 'vitest';
import schema from '../schema/review-record.v1.json' with { type: 'json' };
import { validateRecord } from '../src/core/validate-record.js';
import { buildRecord } from './support/build-record.js';

function fixture(name: string): unknown {
  const url = new URL(`./fixtures/${name}`, import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), 'utf8'));
}

describe('schema/review-record.v1.json', () => {
  it('compiles under Ajv2020 in strict mode', () => {
    const ajv = new Ajv2020({ strict: true, allErrors: true });
    (addFormats as unknown as (a: Ajv2020) => void)(ajv);
    expect(() => ajv.compile(schema)).not.toThrow();
  });

  it('accepts the brief §2.1 example verbatim (§5.1)', () => {
    const result = validateRecord(fixture('brief-example.json'));
    expect(result).toMatchObject({ ok: true });
  });

  it('accepts unknown top-level and nested fields', () => {
    expect(validateRecord(fixture('extra-fields.json'))).toMatchObject({ ok: true });
  });

  it.each([
    ['invalid-kind.json', '/reviewer/kind'],
    ['invalid-rounds-zero.json', '/rounds'],
    ['invalid-missing-pr.json', "'pr'"],
    ['invalid-schema-const.json', '/schema'],
  ])('rejects %s, naming %s', (name, path) => {
    const result = validateRecord(fixture(name));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.includes(path))).toBe(true);
  });

  it('formats an error as "<instancePath> <message>"', () => {
    const result = validateRecord(buildRecord({ rounds: 0 }));
    expect(result).toEqual({ ok: false, errors: ['/rounds must be >= 1'] });
  });

  it('reports a root-level error as (root)', () => {
    const result = validateRecord(['not', 'an', 'object']);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]).toMatch(/^\(root\) /);
  });

  it('reports every error, not only the first', () => {
    const result = validateRecord(buildRecord({ rounds: 0, recorded_at: 'yesterday' }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(2);
  });

  it.each([
    ['severity', { severity: 'critical', summary: 's', status: 'fixed' }],
    ['status', { severity: 'material', summary: 's', status: 'ignored' }],
    ['summary', { severity: 'material', status: 'fixed' }],
  ])('rejects a finding with a bad or missing %s', (_field, finding) => {
    expect(validateRecord(buildRecord({ findings: [finding] })).ok).toBe(false);
  });

  it.each([
    ['answered missing', { question: 'Why?' }],
    ['question missing', { answered: true }],
  ])('rejects a question with %s', (_label, question) => {
    expect(validateRecord(buildRecord({ questions: [question] })).ok).toBe(false);
  });

  it.each([
    ['repo without owner', { repo: 'name', number: 1, head_sha: 'a' }],
    ['number 0', { repo: 'o/r', number: 0, head_sha: 'a' }],
    ['empty head_sha', { repo: 'o/r', number: 1, head_sha: '' }],
  ])('rejects a pr with %s', (_label, pr) => {
    expect(validateRecord(buildRecord({ pr })).ok).toBe(false);
  });

  it('accepts empty findings and questions', () => {
    expect(validateRecord(buildRecord()).ok).toBe(true);
  });
});
