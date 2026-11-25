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

// The schema's own pattern for "must not be blank". Ajv would print it as
// `must match pattern "\S"`, which a reader of the check cannot act on.
const NOT_BLANK_PATTERN = '\\S';

// The schema's pattern for pr.head_sha. A raw "must match pattern" would not
// tell a reviewer who wrote a branch name what the field expects.
const HEX_SHA_PATTERN = '^[0-9a-fA-F]+$';

function isStringArray(value: unknown): value is ReadonlyArray<string> {
  return Array.isArray(value) && value.every((v) => typeof v === 'string');
}

// Ajv's enum and const messages say "one of the allowed values" without naming
// them; a reviewer fixing the file needs the values, so they are spelled out.
function describeMessage(error: ErrorObject): string {
  const params: Record<string, unknown> = error.params;
  if (error.keyword === 'enum' && isStringArray(params['allowedValues'])) {
    return `must be one of: ${params['allowedValues'].join(', ')}`;
  }
  if (error.keyword === 'const' && typeof params['allowedValue'] === 'string') {
    return `must be "${params['allowedValue']}"`;
  }
  if (error.keyword === 'pattern' && params['pattern'] === NOT_BLANK_PATTERN) {
    return 'must not be blank';
  }
  if (error.keyword === 'pattern' && params['pattern'] === HEX_SHA_PATTERN) {
    return 'must be a hexadecimal commit SHA';
  }
  return error.message ?? 'is invalid';
}

function describeError(error: ErrorObject): string {
  return `${error.instancePath || '(root)'} ${describeMessage(error)}`;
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
