#!/usr/bin/env node
/**
 * context-check.js — tells the agent when its session has grown costly, so it can advise a fresh
 * session at the next task boundary. A Claude Code Binding of the spine's rule (WORKFLOW.md →
 * Session start); other hosts get their own file beside this one once one is verified.
 *
 * Why: every call re-sends the whole context, so a long session costs more per call (measured on
 * real logs: ~1.25x at 200–300k, ~1.7x at 300–500k, ~2.8x past 500k, against a fresh task's
 * 100–200k) and loses early context to compaction. The advice is the agent's to give, at a
 * boundary, and the user's to take; this script only informs the agent.
 *
 * Usage:
 *   (hook)  node context-check.js [--advise <tokens>] [--strong <tokens>]
 *           Claude Code's UserPromptSubmit hook: reads the hook's JSON on stdin, prints one line
 *           (which Claude Code adds to the agent's context) the first time the session passes
 *           start + 100k, and once more past start + 250k; otherwise prints nothing.
 *   (rung 2) node context-check.js --print [--transcript <file> | --project <dir> [--logs <dir>]]
 *           One reading, always printed: for an agent running it at a task boundary itself.
 *   node context-check.js --print-settings
 *           The settings snippet that installs the hook. Installing it is the user's call.
 *
 * The session's start is its context at the end of its first turn (the init and its receipt):
 * a SPEC session's full read and a BUILD session's narrow one start in different places, so a
 * fixed limit would fire at once in one and late in the other.
 *
 * Never blocks a prompt: as a hook, every failure prints nothing and exits 0. It reads the log
 * through the cost report's reader (one parser), and writes only `.git/context-check/<session>`.
 */

"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { slugFor, readJsonl, callsOf } = require("../measure/task-cost-claude-code.js");

const DEFAULTS = { advise: 100000, strong: 250000 };

// Text Claude Code writes as a user record that nobody typed: a background task's notice, an
// interruption marker. Counted as prompts, they would end the first turn early and lower the start.
const INJECTED = /^\s*(<task-notification>|\[Request interrupted)/;

/** A prompt the person typed: not a tool's result, not a subagent's, not one the host injected. */
function isPrompt(r) {
  if (r.type !== "user" || r.isSidechain || r.isMeta || r.isCompactSummary || !r.message) return false;
  const c = r.message.content;
  if (typeof c === "string") return !INJECTED.test(c);
  if (!Array.isArray(c) || c.some((x) => x && x.type === "tool_result")) return false;
  const text = c.map((x) => (x && x.text) || "").join("");
  return !INJECTED.test(text);
}

const contextOf = (c) => c.inp + c.cr + c.cw5m + c.cw1h;

/** A session log's records → { start, now }, or null while the session is still in its first turn. */
function reading(records) {
  const prompts = records.map((r, i) => (isPrompt(r) ? i : -1)).filter((i) => i >= 0);
  if (prompts.length < 2) return null;
  // A subagent's calls carry its own context, not this session's. A record with no tokens at all
  // (Claude Code's `<synthetic>` one, for an API error) is no reading: it would read as 0.
  const main = (recs) => callsOf(recs).filter((c) => !c.sidechain && contextOf(c) > 0);
  const firstTurn = main(records.slice(0, prompts[1]));
  const all = main(records);
  if (!firstTurn.length || !all.length) return null;
  return { start: contextOf(firstTurn[firstTurn.length - 1]), now: contextOf(all[all.length - 1]) };
}

/** 0 below the limit, 1 past start + advise, 2 past start + strong. */
const levelOf = (r, lim) => (r.now - r.start >= lim.strong ? 2 : r.now - r.start >= lim.advise ? 1 : 0);

const k = (n) => `~${Math.round(n / 1000)}k`;

function advice(r, level) {
  const where = `This session's context is ${k(r.now)} tokens, ${k(r.now - r.start)} past its start (${k(r.start)}).`;
  if (level === 2) return `Context check: ${where} At the next task boundary or natural pause, strongly advise the user to open a fresh session, whatever comes next.`;
  return `Context check: ${where} At the next task boundary or natural pause, advise the user to open a fresh session; continuing the same files may be worth it.`;
}

function gitDir(cwd) {
  try {
    return execFileSync("git", ["-C", cwd, "rev-parse", "--absolute-git-dir"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || null;
  } catch { return null; }
}

function runHook(lim) {
  let input;
  try { input = JSON.parse(fs.readFileSync(0, "utf8")); } catch { return; }
  if (!input || typeof input !== "object" || typeof input.transcript_path !== "string") return;
  let r;
  try { r = reading(readJsonl(input.transcript_path)); } catch { return; }
  if (!r) return;
  const level = levelOf(r, lim);
  if (!level) return;
  // Once per crossing: remember the highest level announced in this session. Without a .git (or
  // with a session id that is not a plain name) there is nowhere safe to remember, so it may repeat.
  const dir = typeof input.cwd === "string" && gitDir(input.cwd);
  const id = typeof input.session_id === "string" && /^[A-Za-z0-9_-]+$/.test(input.session_id) ? input.session_id : null;
  const state = dir && id ? path.join(dir, "context-check", id) : null;
  if (state) {
    let seen = 0;
    try { seen = Number(fs.readFileSync(state, "utf8")) || 0; } catch { /* first crossing */ }
    if (level <= seen) return;
    try { fs.mkdirSync(path.dirname(state), { recursive: true }); fs.writeFileSync(state, String(level)); } catch { /* still advise */ }
  }
  process.stdout.write(advice(r, level) + "\n");
}

function newestLog(project, logsDir) {
  const dir = path.join(logsDir, slugFor(project));
  let files = [];
  try { files = fs.readdirSync(dir).filter((f) => f.endsWith(".jsonl")); } catch { /* none */ }
  if (!files.length) return null;
  return files.map((f) => path.join(dir, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
}

function fail(m) { console.error(`[context-check] ERROR: ${m}`); process.exit(1); }

function runPrint(opts, lim) {
  const project = path.resolve(opts.project || ".");
  const file = opts.transcript || newestLog(project, opts.logs || path.join(os.homedir(), ".claude", "projects"));
  if (!file || !fs.existsSync(file)) fail(`no Claude Code session found for ${project}`);
  const r = reading(readJsonl(file));
  if (!r) return console.log("Context check: the session is still in its first turn; no advice.");
  const level = levelOf(r, lim);
  console.log(level ? advice(r, level) : `Context check: ${k(r.now)} tokens, start ${k(r.start)}: below the limit, no advice.`);
}

function main() {
  const a = process.argv.slice(2), opts = {}, lim = { ...DEFAULTS };
  for (let i = 0; i < a.length; i++) {
    if (a[i] === "--print") opts.print = true;
    else if (a[i] === "--print-settings") opts.settings = true;
    else if (a[i] === "--transcript") opts.transcript = a[++i];
    else if (a[i] === "--project") opts.project = a[++i];
    else if (a[i] === "--logs") opts.logs = a[++i];
    else if (a[i] === "--advise") lim.advise = Number(a[++i]);
    else if (a[i] === "--strong") lim.strong = Number(a[++i]);
    else if (opts.print || opts.settings) fail(`unknown argument: ${a[i]}`);
    // As a hook, an unknown argument is ignored: a typo in settings must never block a prompt.
  }
  if (opts.settings) {
    const command = `node ${JSON.stringify(path.resolve(__filename))}`;
    return console.log(JSON.stringify({ hooks: { UserPromptSubmit: [{ hooks: [{ type: "command", command }] }] } }, null, 2));
  }
  if (opts.print) return runPrint(opts, lim);
  try { runHook(lim); } catch { /* never block a prompt */ }
}

if (require.main === module) main();
module.exports = { reading, levelOf, isPrompt };
