#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { findRepoRoot, runCli } from '../cli.js';
import { createChecksClient } from '../github/checks-client.js';

// Same rule as the Action's bin: a missing record is an outcome, not an error,
// so ENOENT becomes undefined; any other read error is reported as invalid.
// Kept beside each entry point because building the real reader is the entry
// point's job (SYSTEM_MAP → core ↔ file system seam).
async function readRecordFile(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, 'utf8');
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return undefined;
    throw error;
  }
}

process.exitCode = await runCli(process.argv.slice(2), {
  readFile: readRecordFile,
  createClient: (token) => createChecksClient(token),
  env: process.env,
  out: (s) => process.stdout.write(`${s}\n`),
  err: (s) => process.stderr.write(`${s}\n`),
  cwd: process.cwd(),
  // Built here, not in runCli, so only the bin touches the disk.
  repoRootOf: (abs) => findRepoRoot(abs, { exists: existsSync, home: homedir() }),
});
