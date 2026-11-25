import { Ajv2020, type ErrorObject } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import schema from '../../schema/review-record.v1.json' with { type: 'json' };
import type { ReviewRecord } from '../types.js';

export type ValidationResult =
  | { readonly ok: true; readonly record: ReviewRecord }
  | { readonly ok: false; readonly errors: ReadonlyArray<string> };

// Compiled once at load: the validator holds no client or token, so it is not
// the kind of module-level singleton Critical Rule 1 forbids. allErrors lets the
// neutral check list every problem at once instead of one per push.
const ajv = new Ajv2020({ strict: true, allErrors: true });
// ajv-formats' default export is typed as a CJS namespace under NodeNext.
(addFormats as unknown as (a: Ajv2020) => void)(ajv);
const check = ajv.compile<ReviewRecord>(schema);

function describeError(error: ErrorObject): string {
  return `${error.instancePath || '(root)'} ${error.message ?? 'is invalid'}`;
}

// A failed if/then also reports `must match "then" schema` on the finding,
// beside the real error naming the missing field. It adds nothing a reader can
// act on, so each missing ref or reason is reported once.
function isConditionalWrapper(error: ErrorObject): boolean {
  return error.keyword === 'if';
}

export function validateRecord(data: unknown): ValidationResult {
  if (check(data)) {
    return { ok: true, record: data };
  }
  const errors = (check.errors ?? []).filter((e) => !isConditionalWrapper(e));
  return { ok: false, errors: errors.map(describeError) };
}
