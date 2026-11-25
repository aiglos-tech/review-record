export const CHECK_NAME = 'review-record';
export const SCHEMA_ID = 'review-record/v1';
export const DEFAULT_RECORD_PATH = 'review-record.json';
// GitHub rejects check-run output fields over 65,535 characters; staying well
// under it leaves room for the truncation notes (BRIEF §3).
export const OUTPUT_LIMIT = 60_000;
// About 5x a very large real record. Checked before parsing, because Ajv with
// allErrors on a huge invalid file is what could exhaust memory and fail the job.
export const MAX_RECORD_BYTES = 262_144;
