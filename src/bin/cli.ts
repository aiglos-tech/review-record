#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { findRepoRoot, homeOrUndefined, missingOnNoSuchFile, runCli } from '../cli.js';
import { createChecksClient } from '../github/checks-client.js';

process.exitCode = await runCli(process.argv.slice(2), {
  // Built here because building the real reader is the entry point's job
  // (SYSTEM_MAP → core ↔ file system seam). No such file → missing, which
  // validate reports and publish refuses; other read errors → invalid.
  readFile: missingOnNoSuchFile((path) => readFile(path, 'utf8')),
  createClient: (token) => createChecksClient(token),
  env: process.env,
  out: (s) => process.stdout.write(`${s}\n`),
  err: (s) => process.stderr.write(`${s}\n`),
  cwd: process.cwd(),
  // Built here, not in runCli, so only the bin touches the disk.
  repoRootOf: (abs) => findRepoRoot(abs, { exists: existsSync, home: homeOrUndefined(homedir) }),
});
