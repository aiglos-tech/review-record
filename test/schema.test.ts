import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { describe, expect, it } from 'vitest';
import schema from '../schema/review-record.v1.json' with { type: 'json' };
import { validateRecord } from '../src/core/validate-record.js';
import { buildRecord } from './support/build-record.js';

const SCHEMA_URL =
  'https://raw.githubusercontent.com/aiglos-tech/review-record/main/schema/review-record.v1.json';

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

  it('has its public URL as $id (§5.10)', () => {
    expect(schema.$id).toBe(SCHEMA_URL);
  });

  // Agents and editors name the schema in "$schema" to validate while writing.
  // This holds only while the schema has no top-level additionalProperties: false.
  it('accepts the brief example naming the schema URL in "$schema" (§5.10)', () => {
    const record = { ...(fixture('brief-example.json') as object), $schema: SCHEMA_URL };
    expect(validateRecord(record)).toMatchObject({ ok: true });
  });

  it('accepts unknown top-level and nested fields', () => {
    expect(validateRecord(fixture('extra-fields.json'))).toMatchObject({ ok: true });
  });

  it.each([
    ['invalid-kind.json', '/reviewer/kind'],
    ['invalid-rounds-zero.json', '/rounds'],
    ['invalid-missing-pr.json', "'pr'"],
    ['invalid-schema-const.json', '/schema'],
    ['invalid-carded-no-ref.json', "'ref'"],
    ['invalid-dropped-no-reason.json', "'reason'"],
    ['invalid-status-recorded.json', '/findings/1/status'],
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

  it.each([
    ['invalid-carded-no-ref.json', "/findings/1 must have required property 'ref'"],
    ['invalid-dropped-no-reason.json', "/findings/1 must have required property 'reason'"],
  ])('rejects %s with exactly one error naming the field (§5.1)', (name, error) => {
    expect(validateRecord(fixture(name))).toEqual({ ok: false, errors: [error] });
  });

  it('rejects the old status recorded, naming the field (§5.1)', () => {
    const result = validateRecord(fixture('invalid-status-recorded.json'));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain('/findings/1/status');
  });

  it.each([
    ['carded', 'ref', ''],
    ['carded', 'ref', '   '],
    ['dropped', 'reason', ''],
    ['dropped', 'reason', ' \t\n'],
  ])('rejects a %s finding whose %s is %j', (status, field, value) => {
    const finding = { severity: 'advisory', summary: 's', status, [field]: value };
    const result = validateRecord(buildRecord({ findings: [finding] }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.startsWith(`/findings/0/${field} `)).toBe(true);
  });

  it.each([
    ['carded with a card id', { status: 'carded', ref: 'VOVO-131' }],
    ['carded with an issue URL', { status: 'carded', ref: 'https://github.com/o/r/issues/7' }],
    ['dropped with a reason', { status: 'dropped', reason: 'Not reachable.' }],
    ['fixed with a stray ref and reason', { status: 'fixed', ref: 'X-1', reason: 'ignored' }],
    ['material and carded', { severity: 'material', status: 'carded', ref: 'X-2' }],
    // The unknown-field rule: ref and reason mean nothing on another status, so
    // a serializer that writes every key as null or blank must not invalidate it.
    ['fixed with a null ref and a numeric reason', { status: 'fixed', ref: null, reason: 42 }],
    ['fixed with a blank ref', { status: 'fixed', ref: '' }],
    ['dropped with a null ref', { status: 'dropped', reason: 'r', ref: null }],
    ['carded with a blank reason', { status: 'carded', ref: 'X-3', reason: '  ' }],
  ])('accepts a finding %s', (_label, fields) => {
    const finding = { severity: 'advisory', summary: 's', ...fields };
    expect(validateRecord(buildRecord({ findings: [finding] })).ok).toBe(true);
  });

  // TASK-017: head_sha is hex only. A branch name or a SHA with stray
  // whitespace used to validate and then always show as stale.
  const withHeadSha = (v: string): Record<string, unknown> => ({
    pr: { repo: 'o/r', number: 1, head_sha: v },
  });

  it.each(['main', 'abc1234\n', ' abc1234', 'abc123…', '', '   ', ' \t\n'])(
    'rejects head_sha %j with one "hexadecimal commit SHA" error',
    (value) => {
      expect(validateRecord(buildRecord(withHeadSha(value)))).toEqual({
        ok: false,
        errors: ['/pr/head_sha must be a hexadecimal commit SHA'],
      });
    },
  );

  // A shorter-than-7 prefix still validates; to-check-run shows it as stale.
  it.each(['ABC1234', 'abc1234', '9f2c4e1a7b3d5f60812c3e4d5a6b7c8d9e0f1a2b', 'abc'])(
    'accepts head_sha %j',
    (value) => {
      expect(validateRecord(buildRecord(withHeadSha(value))).ok).toBe(true);
    },
  );

  // TASK-009: the other required text fields reject a blank value with one
  // error each, whether empty or whitespace only.
  it.each([
    ['/reviewer/name', (v: string) => ({ reviewer: { name: v, kind: 'human' } })],
    [
      '/findings/0/summary',
      (v: string) => ({ findings: [{ severity: 'advisory', summary: v, status: 'fixed' }] }),
    ],
    ['/questions/0/question', (v: string) => ({ questions: [{ question: v, answered: false }] })],
  ])('rejects a blank %s with one "must not be blank" error', (path, override) => {
    for (const value of ['', '   ', ' \t\n']) {
      expect(validateRecord(buildRecord(override(value)))).toEqual({
        ok: false,
        errors: [`${path} must not be blank`],
      });
    }
  });

  it('accepts required text fields with surrounding whitespace', () => {
    const record = buildRecord({
      reviewer: { name: ' Reviewer ', kind: 'human' },
      findings: [{ severity: 'advisory', summary: ' s ', status: 'fixed' }],
      questions: [{ question: ' Why? ', answered: false }],
    });
    expect(validateRecord(record).ok).toBe(true);
  });

  it('reports a blank ref or reason as "must not be blank"', () => {
    const finding = { severity: 'advisory', summary: 's', status: 'carded', ref: '  ' };
    expect(validateRecord(buildRecord({ findings: [finding] }))).toEqual({
      ok: false,
      errors: ['/findings/0/ref must not be blank'],
    });
  });

  it('names the allowed values on an enum error', () => {
    const result = validateRecord(buildRecord({ reviewer: { name: 'R', kind: 'bot' } }));
    expect(result).toEqual({ ok: false, errors: ['/reviewer/kind must be one of: human, ai'] });
  });

  it('names the allowed value on a const error', () => {
    const result = validateRecord(buildRecord({ schema: 'v0' }));
    expect(result).toEqual({ ok: false, errors: ['/schema must be "review-record/v1"'] });
  });

  it('keeps other error messages as Ajv writes them', () => {
    const result = validateRecord(buildRecord({ pr: { repo: 'name', number: 1, head_sha: 'a' } }));
    expect(result).toEqual({ ok: false, errors: ['/pr/repo must match pattern "^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$"'] });
  });

  it('states the stale rule in the head_sha description', () => {
    expect(schema.properties.pr.properties.head_sha.description).toContain('at least 7 characters');
  });

  it('accepts empty findings and questions', () => {
    expect(validateRecord(buildRecord()).ok).toBe(true);
  });
});
