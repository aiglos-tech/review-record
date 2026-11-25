import type { LoadResult } from '../types.js';
import { MAX_RECORD_BYTES } from './constants.js';
import { validateRecord } from './validate-record.js';

export type ReadFile = (path: string) => Promise<string | undefined>;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// Never throws: every failure becomes an outcome, because a thrown error would
// escape to the entry point and could fail the job (the never-block rule).
// readFile resolves undefined for a missing file; the entry points map ENOENT to that.
export async function loadRecord(path: string, readFile: ReadFile): Promise<LoadResult> {
  let raw: string | undefined;
  try {
    raw = await readFile(path);
  } catch (error: unknown) {
    return { kind: 'invalid', path, errors: [`could not read file: ${messageOf(error)}`] };
  }
  if (raw === undefined) {
    return { kind: 'missing', path };
  }

  // An oversized file is invalid, not a new outcome: it still gets a neutral
  // check with a plain reason, and no caller has to learn a new kind.
  const bytes = Buffer.byteLength(raw, 'utf8');
  if (bytes > MAX_RECORD_BYTES) {
    // Rounded up, so a file just over the limit never reads as "256 KB, over 256 KB".
    const kb = (n: number): number => Math.ceil(n / 1024);
    return {
      kind: 'invalid',
      path,
      errors: [`file is ${kb(bytes)} KB, over the ${kb(MAX_RECORD_BYTES)} KB limit for a review record`],
    };
  }

  let data: unknown;
  try {
    // A leading UTF-8 BOM (PowerShell's `-Encoding UTF8` writes one) is not an
    // error in the record, but JSON.parse rejects it. raw keeps it, as read.
    data = JSON.parse(raw.startsWith('\uFEFF') ? raw.slice(1) : raw);
  } catch (error: unknown) {
    return { kind: 'invalid', path, errors: [`not valid JSON: ${messageOf(error)}`] };
  }

  const result = validateRecord(data);
  return result.ok
    ? { kind: 'valid', path, record: result.record, raw }
    : { kind: 'invalid', path, errors: result.errors };
}
