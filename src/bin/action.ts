import { readFile } from 'node:fs/promises';
import * as core from '@actions/core';
import { context } from '@actions/github';
import { runAction } from '../action.js';
import { createChecksClient } from '../github/checks-client.js';

// A missing record is an outcome (a neutral check), not an error, so ENOENT
// becomes undefined; any other read error is reported by the core as invalid.
async function readRecordFile(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, 'utf8');
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return undefined;
    throw error;
  }
}

// runAction never rejects; the catch is a last guard so an unexpected rejection
// cannot surface as an unhandled one, which Node turns into a failed job.
runAction({ core, context, readFile: readRecordFile, createClient: (token) => createChecksClient(token) }).catch(() => undefined);
