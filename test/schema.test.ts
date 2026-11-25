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

  it('accepts empty findings and questions', () => {
    expect(validateRecord(buildRecord()).ok).toBe(true);
  });
});
