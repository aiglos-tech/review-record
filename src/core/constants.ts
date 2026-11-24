export const CHECK_NAME = 'review-record';
export const SCHEMA_ID = 'review-record/v1';
export const DEFAULT_RECORD_PATH = 'review-record.json';
// GitHub rejects check-run output fields over 65,535 characters; staying well
// under it leaves room for the truncation notes (BRIEF §3).
export const OUTPUT_LIMIT = 60_000;
