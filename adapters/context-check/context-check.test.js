// Tests for context-check.js — run: node --test adapters/context-check/context-check.test.js
// Each case builds a session log in a temporary folder and runs the script as Claude Code would:
// the hook's JSON on stdin, its stdout read back. Nothing outside the temporary folder is touched.
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const SCRIPT = process.env.CONTEXT_CHECK || path.join(__dirname, "context-check.js");

function sandbox(git = true) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "context-check-"));
  if (git) execFileSync("git", ["init", "-q", dir]);
  return dir;
}

let n = 0;
const at = () => new Date(Date.UTC(2026, 10, 12, 10, 0, n++)).toISOString();
const human = (text) => ({ type: "user", timestamp: at(), message: { role: "user", content: text } });
const toolResult = () => ({ type: "user", timestamp: at(), message: { role: "user", content: [{ type: "tool_result", content: "ok" }] } });
// One call whose context is `ctx` tokens: most of it read from cache, as a real session's is.
const call = (ctx, extra = {}) => ({
  type: "assistant", timestamp: at(), ...extra,
  message: { id: `m${n}`, model: "m", usage: { input_tokens: 10, cache_read_input_tokens: ctx - 1010, cache_creation_input_tokens: 1000, output_tokens: 50 } },
});

/** A log: the first turn (init) ends at `start`; later turns reach each value of `later`. */
function writeLog(dir, start, later, extra = []) {
  const recs = [human("ARCHITECT.md spec"), call(30000), toolResult(), call(start)];
  for (const ctx of later) recs.push(human("next question"), call(ctx));
  recs.push(...extra);
  const file = path.join(dir, "session.jsonl");
  fs.writeFileSync(file, recs.map((r) => JSON.stringify(r)).join("\n") + "\n");
  return file;
}

function hook(dir, transcript, session = "s1", args = []) {
  const r = spawnSync("node", [SCRIPT, ...args], {
    input: JSON.stringify({ session_id: session, transcript_path: transcript, cwd: dir, hook_event_name: "UserPromptSubmit", prompt: "x" }),
    encoding: "utf8",
  });
  return { code: r.status, out: r.stdout.trim(), err: r.stderr.trim() };
}

test("below the limit: prints nothing", () => {
  const dir = sandbox();
  const r = hook(dir, writeLog(dir, 180000, [250000]));
  assert.strictEqual(r.code, 0);
  assert.strictEqual(r.out, "");
});

test("the limit is relative to the session's start, not absolute", () => {
  const dir = sandbox();
  // 250k would be past a fixed 150k, but it is only 70k past this SPEC session's 180k start.
  assert.strictEqual(hook(dir, writeLog(dir, 180000, [250000])).out, "");
  const low = sandbox();
  // A session that started at 60k is advised at 170k.
  assert.match(hook(low, writeLog(low, 60000, [170000])).out, /fresh session/);
});

test("past start + 100k: one line, then quiet in the same session", () => {
  const dir = sandbox();
  const log = writeLog(dir, 180000, [300000]);
  const first = hook(dir, log);
  assert.strictEqual(first.code, 0);
  assert.strictEqual(first.out.split("\n").length, 1);
  assert.match(first.out, /~300k/);
  assert.match(first.out, /next task boundary/);
  assert.match(first.out, /same files may be worth it/);
  assert.strictEqual(hook(dir, log).out, "", "a second prompt at the same level stays quiet");
});

test("a second crossing (start + 250k) speaks once more, strongly", () => {
  const dir = sandbox();
  hook(dir, writeLog(dir, 180000, [300000]));
  const log = writeLog(dir, 180000, [300000, 450000]);
  const r = hook(dir, log);
  assert.match(r.out, /strongly/);
  assert.doesNotMatch(r.out, /same files/);
  assert.strictEqual(hook(dir, log).out, "");
});

test("another session in the same checkout keeps its own state", () => {
  const dir = sandbox();
  const log = writeLog(dir, 180000, [300000]);
  assert.notStrictEqual(hook(dir, log, "s1").out, "");
  assert.notStrictEqual(hook(dir, log, "s2").out, "");
});

test("state lives inside .git, nowhere else", () => {
  const dir = sandbox();
  hook(dir, writeLog(dir, 180000, [300000]), "abc-123");
  assert.ok(fs.existsSync(path.join(dir, ".git", "context-check", "abc-123")));
  assert.deepStrictEqual(fs.readdirSync(dir).sort(), [".git", "session.jsonl"]);
});

test("subagent calls do not count toward the session's context", () => {
  const dir = sandbox();
  const log = writeLog(dir, 180000, [200000], [call(900000, { isSidechain: true })]);
  assert.strictEqual(hook(dir, log).out, "");
});

test("a zero-usage <synthetic> record (an API error) does not reset the reading", () => {
  const dir = sandbox();
  const synthetic = { type: "assistant", timestamp: "2026-11-13T00:00:00.000Z", message: { id: "syn", model: "<synthetic>", usage: { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } };
  assert.match(hook(dir, writeLog(dir, 180000, [300000], [synthetic])).out, /~300k/);
});

test("host-injected user records are not prompts: the first turn is not cut short", () => {
  const dir = sandbox();
  const injected = [
    { type: "user", timestamp: at(), message: { role: "user", content: "<task-notification>agent done</task-notification>" } },
    { type: "user", timestamp: at(), message: { role: "user", content: [{ type: "text", text: "[Request interrupted by user]" }] } },
    { type: "user", timestamp: at(), isCompactSummary: true, message: { role: "user", content: "summary" } },
    { type: "user", timestamp: at(), isMeta: true, message: { role: "user", content: "meta" } },
  ];
  // Init grows to 180k across the injected records; were they prompts, the start would read 40k.
  const recs = [human("ARCHITECT.md spec"), call(40000), ...injected, call(180000), human("next"), call(250000)];
  const file = path.join(dir, "session.jsonl");
  fs.writeFileSync(file, recs.map((r) => JSON.stringify(r)).join("\n"));
  assert.strictEqual(hook(dir, file).out, "");
});

test("still in the first turn (init): prints nothing", () => {
  const dir = sandbox();
  const file = path.join(dir, "session.jsonl");
  fs.writeFileSync(file, [human("ARCHITECT.md spec"), call(30000), toolResult(), call(400000)].map((r) => JSON.stringify(r)).join("\n"));
  assert.strictEqual(hook(dir, file).out, "");
});

test("an unreadable log, bad input or no input: prints nothing and exits 0", () => {
  const dir = sandbox();
  assert.deepStrictEqual(hook(dir, path.join(dir, "missing.jsonl")), { code: 0, out: "", err: "" });
  fs.writeFileSync(path.join(dir, "junk.jsonl"), "not json\n{\n");
  assert.deepStrictEqual(hook(dir, path.join(dir, "junk.jsonl")), { code: 0, out: "", err: "" });
  for (const input of ["", "{not json", "null", "[]"]) {
    const r = spawnSync("node", [SCRIPT], { input, encoding: "utf8" });
    assert.strictEqual(r.status, 0, `input ${JSON.stringify(input)}`);
    assert.strictEqual(r.stdout, "");
  }
});

test("no .git: still advises, writes nothing, never fails", () => {
  const dir = sandbox(false);
  const log = writeLog(dir, 180000, [300000]);
  const r = hook(dir, log);
  assert.strictEqual(r.code, 0);
  assert.match(r.out, /fresh session/);
  assert.deepStrictEqual(fs.readdirSync(dir), ["session.jsonl"]);
});

test("a session id that is not a plain name writes no state outside .git/context-check", () => {
  const dir = sandbox();
  hook(dir, writeLog(dir, 180000, [300000]), "../../escape");
  assert.ok(!fs.existsSync(path.join(dir, "escape")));
  assert.ok(!fs.existsSync(path.join(dir, ".git", "escape")));
});

test("--print (rung 2): always one reading, from a named transcript or the project's newest log", () => {
  const dir = sandbox();
  const log = writeLog(dir, 180000, [230000]);
  const below = spawnSync("node", [SCRIPT, "--print", "--transcript", log], { encoding: "utf8" });
  assert.strictEqual(below.status, 0);
  assert.match(below.stdout, /~230k.*start ~180k/);
  assert.match(below.stdout, /no advice/);

  const logs = sandbox(false), project = sandbox(false);
  const slug = path.resolve(project).replace(/[^A-Za-z0-9-]/g, "-");
  fs.mkdirSync(path.join(logs, slug));
  writeLog(path.join(logs, slug), 180000, [500000]);
  const above = spawnSync("node", [SCRIPT, "--print", "--project", project, "--logs", logs], { encoding: "utf8" });
  assert.strictEqual(above.status, 0);
  assert.match(above.stdout, /strongly/);
});

test("--print with no log found says so and exits 1", () => {
  const logs = sandbox(false), project = sandbox(false);
  const r = spawnSync("node", [SCRIPT, "--print", "--project", project, "--logs", logs], { encoding: "utf8" });
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /no Claude Code session/);
});

test("--advise / --strong move the limits", () => {
  const dir = sandbox();
  assert.match(hook(dir, writeLog(dir, 180000, [230000]), "s1", ["--advise", "40000"]).out, /fresh session/);
});

test("--print-settings prints a UserPromptSubmit hook naming this script by absolute path", () => {
  const r = spawnSync("node", [SCRIPT, "--print-settings"], { encoding: "utf8" });
  assert.strictEqual(r.status, 0);
  const s = JSON.parse(r.stdout);
  const cmd = s.hooks.UserPromptSubmit[0].hooks[0];
  assert.strictEqual(cmd.type, "command");
  assert.ok(cmd.command.includes(path.resolve(SCRIPT)), cmd.command);
});
