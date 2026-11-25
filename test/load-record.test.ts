import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadRecord } from '../src/core/load-record.js';

const PATH = 'review-record.json';

function fixtureText(name: string): string {
  return readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url)), 'utf8');
}

describe('loadRecord', () => {
  it('is missing when the reader returns undefined', async () => {
    const result = await loadRecord(PATH, async () => undefined);
    expect(result).toEqual({ kind: 'missing', path: PATH });
  });

  it('is invalid on malformed JSON', async () => {
    const result = await loadRecord(PATH, async () => '{ not json');
    expect(result.kind).toBe('invalid');
    if (result.kind !== 'invalid') return;
    expect(result.path).toBe(PATH);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatch(/^not valid JSON: /);
  });

  it('is invalid, not thrown, when the reader rejects', async () => {
    const result = await loadRecord(PATH, async () => {
      throw new Error('EACCES: permission denied');
    });
    expect(result).toEqual({
      kind: 'invalid',
      path: PATH,
      errors: ['could not read file: EACCES: permission denied'],
    });
  });

  it('is invalid, not thrown, when the reader rejects with a non-Error', async () => {
    const result = await loadRecord(PATH, () => Promise.reject('boom'));
    expect(result).toEqual({ kind: 'invalid', path: PATH, errors: ['could not read file: boom'] });
  });

  it('is invalid with the schema errors on a schema failure', async () => {
    const result = await loadRecord(PATH, async () => fixtureText('invalid-rounds-zero.json'));
    expect(result).toEqual({ kind: 'invalid', path: PATH, errors: ['/rounds must be >= 1'] });
  });

  it('is invalid, naming the limit, when the file is over 256 KB', async () => {
    // Checked before parsing: Ajv with allErrors on a huge file is what could
    // exhaust memory and fail the job.
    const text = JSON.stringify({ pad: 'x'.repeat(262_145 - 10) });
    expect(Buffer.byteLength(text, 'utf8')).toBe(262_145);
    const result = await loadRecord(PATH, async () => text);
    expect(result).toEqual({
      kind: 'invalid',
      path: PATH,
      errors: ['file is 257 KB, over the 256 KB limit for a review record'],
    });
  });

  it('counts bytes, not characters, against the limit', async () => {
    // 'é' is two bytes in UTF-8: 131,073 of them are 262,146 bytes.
    const result = await loadRecord(PATH, async () => 'é'.repeat(131_073));
    expect(result.kind).toBe('invalid');
    if (result.kind !== 'invalid') return;
    expect(result.errors[0]).toMatch(/over the 256 KB limit/);
  });

  it('parses a file of exactly 256 KB as usual', async () => {
    const text = JSON.stringify({ pad: 'x'.repeat(262_144 - 10) });
    expect(Buffer.byteLength(text, 'utf8')).toBe(262_144);
    const result = await loadRecord(PATH, async () => text);
    expect(result.kind).toBe('invalid');
    if (result.kind !== 'invalid') return;
    // Schema errors, not the size error: the file was parsed and validated.
    expect(result.errors.some((e) => /256 KB/.test(e))).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('is valid with raw byte-identical to the file text', async () => {
    const text = fixtureText('brief-example.json');
    const result = await loadRecord(PATH, async () => text);
    expect(result.kind).toBe('valid');
    if (result.kind !== 'valid') return;
    expect(result.raw).toBe(text);
    expect(result.record.pr.head_sha).toBe('9f2c4e1a7b3d5f60812c3e4d5a6b7c8d9e0f1a2b');
    expect(result.record.findings).toHaveLength(3);
  });

  it('accepts a leading UTF-8 byte-order mark and keeps raw as read', async () => {
    // Windows PowerShell 5.1 writes UTF-8 files with a BOM, which JSON.parse rejects.
    const text = '\uFEFF' + fixtureText('brief-example.json');
    const result = await loadRecord(PATH, async () => text);
    expect(result.kind).toBe('valid');
    if (result.kind !== 'valid') return;
    expect(result.raw).toBe(text);
  });

  it('passes the path it was given to the reader', async () => {
    const seen: string[] = [];
    await loadRecord('custom/path.json', async (p) => {
      seen.push(p);
      return undefined;
    });
    expect(seen).toEqual(['custom/path.json']);
  });
});
