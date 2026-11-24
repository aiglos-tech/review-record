// task-cost-claude-code.test.js — the per-task cost reader, on a fake log folder and a tiny git repo
// built in a temp dir. Never reads the real ~/.claude.
// Run: node --test adapters/measure/task-cost-claude-code.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const SCRIPT = path.join(__dirname, "task-cost-claude-code.js");
const { slugFor } = require(SCRIPT);

// One session, in order:
//   10:00–10:03  four calls (one message repeated, one subagent call), then `git commit` → closes TASK-001
//   12:30        a call after 2.5 h idle (a cold restart), then `git commit` → closes TASK-002
//   12:40        `git commit` that closes no card → it does not end a window; its call goes on to TASK-003
//   12:50–12:59  two calls, no commit call; a commit at 13:00:30 closes TASK-003 → matched by time alone
//   13:10        one more call → open (not yet approved)
const day = "2026-10-01T";
const call = (id, t, u, extra = {}) => ({
  type: "assistant", timestamp: day + t + "Z", cwd: "PROJECT", sessionId: "s1", isSidechain: false,
  message: { id, model: "claude-test", usage: {
    input_tokens: u.inp || 0, cache_read_input_tokens: u.cr || 0, output_tokens: u.out || 0,
    cache_creation_input_tokens: (u.w5 || 0) + (u.w1 || 0),
    cache_creation: { ephemeral_5m_input_tokens: u.w5 || 0, ephemeral_1h_input_tokens: u.w1 || 0 } },
    content: extra.cmd ? [{ type: "tool_use", name: "Bash", input: { command: extra.cmd } }] : [{ type: "text", text: "…" }] },
  ...(extra.sidechain ? { isSidechain: true } : {}),
});
const MAIN = [
  { type: "user", timestamp: day + "09:59:59Z", cwd: "PROJECT", sessionId: "s1", message: { content: "build 001" } },
  call("a1", "10:00:00", { inp: 10, w1: 1000, out: 50 }),
  call("a2", "10:01:00", { inp: 5, cr: 1000, out: 20 }),
  call("a2", "10:01:00", { inp: 5, cr: 1000, out: 20 }),                       // same message twice
  call("a3", "10:03:00", { inp: 1, cr: 1100, out: 5 }, { cmd: "git add -A && git commit -q -m 'x'" }),
  call("b1", "12:30:00", { inp: 2, w1: 1200, out: 30 }),                       // cold restart
  call("b2", "12:31:00", { inp: 1, cr: 1200, out: 5 }, { cmd: "git commit -q -m \"y\"" }),
  call("c1", "12:40:00", { inp: 1, cr: 1300, out: 5 }, { cmd: "git -C . commit -m docs" }),
  call("d1", "12:50:00", { inp: 1, cr: 1400, out: 5 }),
  call("e1", "12:59:00", { inp: 1, cr: 1500, out: 5 }),
  call("f1", "13:10:00", { inp: 1, cr: 1600, out: 5 }),
];
const SUB = [call("s1", "10:02:00", { inp: 3, cr: 500, out: 10 }, { sidechain: true })];

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "taskcost-"));
  const project = path.join(root, "proj.x");
  fs.mkdirSync(project);
  const git = (args, env = {}) => execFileSync("git", ["-C", project, ...args],
    { env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@e", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@e", ...env } });
  const board = (s1, s2, s3) => `# Board\n\n### TASK-001: one\n**Status:** ${s1}  \n\n### TASK-002: two\n**Status:** ${s2}  \n\n### TASK-003: three\n**Status:** ${s3}  \n`;
  const commit = (t, msg) => { git(["add", "-A"]); git(["commit", "-qm", msg], { GIT_AUTHOR_DATE: day + t + "Z", GIT_COMMITTER_DATE: day + t + "Z" }); };
  git(["init", "-q"]);
  fs.writeFileSync(path.join(project, "TASK.md"), board("IN_PROGRESS", "TODO", "TODO")); commit("09:00:00", "start");
  fs.writeFileSync(path.join(project, "TASK.md"), board("COMPLETED", "IN_PROGRESS", "TODO")); commit("10:03:30", "x");
  fs.writeFileSync(path.join(project, "TASK.md"), board("COMPLETED", "COMPLETED", "IN_PROGRESS")); commit("12:31:20", "y");
  fs.writeFileSync(path.join(project, "README.md"), "docs\n"); commit("12:40:10", "docs");
  fs.writeFileSync(path.join(project, "TASK.md"), board("COMPLETED", "COMPLETED", "COMPLETED")); commit("13:00:30", "z");
  const logs = path.join(root, "projects");
  const sess = path.join(logs, slugFor(project));
  fs.mkdirSync(path.join(sess, "s1", "subagents"), { recursive: true });
  const jsonl = (recs) => recs.map((r) => JSON.stringify(r).replace(/"PROJECT"/g, JSON.stringify(project))).join("\n") + "\n";
  fs.writeFileSync(path.join(sess, "s1.jsonl"), jsonl(MAIN));
  fs.writeFileSync(path.join(sess, "s1", "subagents", "agent-1.jsonl"), jsonl(SUB));
  return { root, project, logs };
}
const snap = (dir) => execFileSync("bash", ["-c", `cd "${dir}" && find . -type f -print0 | sort -z | xargs -0 md5sum | md5sum`]).toString();
function run(f, ...args) {
  const r = spawnSync(process.execPath, [SCRIPT, "--project", f.project, "--logs", f.logs, ...args], { encoding: "utf8" });
  return r;
}
const json = (f) => { const r = run(f, "--json"); assert.strictEqual(r.status, 0, r.stderr); return JSON.parse(r.stdout); };
const task = (q, id) => q.tasks.find((t) => t.id === id);

test("the project's log folder is named the way Claude Code names it", () => {
  assert.strictEqual(slugFor("/home/a/work/proj.x"), "-home-a-work-proj-x");
  // Every character that is not a letter, digit or `-` becomes `-` (seen on real logs: a project
  // folder "Budget & Finances" is logged under "...-Budget---Finances").
  assert.strictEqual(slugFor("/home/a/Personal/Budget & Finances"), "-home-a-Personal-Budget---Finances");
});

test("per-task tokens by kind: a repeated message counted once, the subagent's call included", () => {
  const f = fixture();
  try {
    const t = task(json(f), "TASK-001");
    assert.deepStrictEqual(t.tokens, { input: 19, write5m: 0, write1h: 1000, read: 2600, output: 85 });
    assert.strictEqual(t.calls, 4);
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test("average context and cold restarts are read from the main thread", () => {
  const f = fixture();
  try {
    const q = json(f);
    assert.strictEqual(task(q, "TASK-001").avgContext, 1039);   // (1010 + 1005 + 1101) / 3; the subagent's 503 is not the session's context
    assert.strictEqual(task(q, "TASK-001").coldRestarts, 0);
    assert.strictEqual(task(q, "TASK-002").coldRestarts, 1);    // b1, after 2.5 h idle
    assert.deepStrictEqual(task(q, "TASK-002").tokens, { input: 3, write5m: 0, write1h: 1200, read: 1200, output: 35 });
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test("confidence: high from a commit call in the session, low when matched by time alone", () => {
  const f = fixture();
  try {
    const q = json(f);
    assert.strictEqual(task(q, "TASK-001").confidence, "high");
    assert.strictEqual(task(q, "TASK-002").confidence, "high");
    assert.strictEqual(task(q, "TASK-003").confidence, "low");
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test("a commit that closed no card does not end a window: its calls go to the next close, and are counted", () => {
  const f = fixture();
  try {
    const q = json(f);
    assert.strictEqual(task(q, "TASK-003").calls, 3);          // c1, d1, e1
    assert.strictEqual(task(q, "TASK-003").otherCommits, 1);   // c1's commit closed nothing
    assert.strictEqual(task(q, "TASK-001").otherCommits, 0);
    assert.strictEqual(q.open.calls, 1);                       // f1, after the last close
    assert.strictEqual(q.approximate, true);
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test("the report says it is approximate and states the rule", () => {
  const f = fixture();
  try {
    const r = run(f);
    assert.strictEqual(r.status, 0, r.stderr);
    assert.match(r.stdout, /approximate/i);
    assert.match(r.stdout, /TASK-001/);
    assert.match(r.stdout, /up to and including the commit/);
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test("read-only: the log folder and the git repo are unchanged after a run", () => {
  const f = fixture();
  try {
    const before = [snap(f.logs), snap(f.project)];
    run(f, "--json"); run(f);
    assert.deepStrictEqual([snap(f.logs), snap(f.project)], before);
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test("two sessions near one closing commit: the nearest commit call takes it, whichever is read first", () => {
  const f = fixture();
  try {
    // A second session, named to be read first, runs an unrelated `git -c … commit` 90 s before
    // the commit that closed TASK-001; the real session's commit call is 30 s before it.
    const sess = path.join(f.logs, slugFor(f.project));
    const decoy = [call("z1", "10:01:30", { inp: 1, cr: 100, out: 1 }, { cmd: "git -c core.hooksPath=/dev/null commit -q -m 'wip snapshot'" })]
      .map((r) => ({ ...r, sessionId: "a0" }));
    fs.writeFileSync(path.join(sess, "a0.jsonl"), decoy.map((r) => JSON.stringify(r).replace(/"PROJECT"/g, JSON.stringify(f.project))).join("\n") + "\n");
    const q = json(f);
    assert.strictEqual(task(q, "TASK-001").confidence, "high");
    assert.strictEqual(task(q, "TASK-001").calls, 4, "TASK-001 keeps the real session's calls");
    assert.strictEqual(q.open.calls, 2, "the decoy's commit closed no card and nothing closes after it, so its call is open (with f1)");
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

// A batch (TASK-198's gap): the coordinator spawns one sub-agent per member, each member's reviewer
// runs inside it, and every member is committed together at the end. Before, the whole run went to
// the first commit's card. In order:
//   14:00        the coordinator opens the batch (main thread)
//   14:01–14:10  member TASK-011 (the brief's first-line marker); its reviewer at 14:08, spawned by it
//   14:11–14:20  member TASK-012 (an older brief: only the `batch.sh … snapshot` command names it);
//                its reviewer at 14:18 has no parent recorded, so its time decides
//   14:21        a cross-member review, inside no member → the batch card
//   14:30        the review stop; 14:31 `batch.sh commit` closes TASK-011, 14:31:40 closes TASK-012
const BATCH_MAIN = [
  { type: "user", timestamp: day + "13:59:59Z", cwd: "PROJECT", sessionId: "b1", message: { content: "ARCHITECT.md build TASK-010" } },
  call("m1", "14:00:00", { inp: 1, cr: 100, out: 1 }),
  call("m2", "14:30:00", { inp: 1, cr: 200, out: 1 }),
  call("m3", "14:31:00", { inp: 1, cr: 300, out: 1 }, { cmd: "bash adapters/batch/batch.sh --shared CHANGELOG.md commit TASK-010 TASK-011 -m 'one'" }),
  call("m4", "14:31:30", { inp: 1, cr: 300, out: 1 }, { cmd: "bash adapters/batch/batch.sh --shared CHANGELOG.md commit TASK-010 TASK-012 -m 'two'" }),
];
const brief = (t, text) => ({ type: "user", timestamp: day + t + "Z", cwd: "PROJECT", sessionId: "b1", isSidechain: true, message: { role: "user", content: text } });
const sub = (id, t, u) => call(id, t, u, { sidechain: true });
const AGENTS = {
  "agent-m11": [brief("14:00:30", "You are building **TASK-011**, member 1 of batch **TASK-010** (members in order: TASK-011, TASK-012), in **the root**.\n5. Snapshot: `bash adapters/batch/batch.sh snapshot TASK-010 TASK-011 <files>`"),
    sub("x1", "14:01:00", { inp: 10, cr: 1000, out: 10 }), sub("x2", "14:10:00", { inp: 10, cr: 1000, out: 10 })],
  "agent-r11": [brief("14:07:59", "You are an independent reviewer for one change."), sub("y1", "14:08:00", { inp: 5, cr: 100, out: 5 })],
  "agent-m12": [brief("14:10:30", "You are one member of a batch BUILD. When done: `bash adapters/batch/batch.sh --shared CHANGELOG.md snapshot TASK-010 TASK-012 <declared files…>`"),
    sub("z1", "14:11:00", { inp: 20, cr: 2000, out: 20 }), sub("z2", "14:20:00", { inp: 20, cr: 2000, out: 20 })],
  "agent-r12": [brief("14:17:59", "You are an independent reviewer for one change."), sub("w1", "14:18:00", { inp: 7, cr: 100, out: 7 })],
  "agent-cross": [brief("14:20:59", "You are an independent reviewer for a batch of two tasks."), sub("v1", "14:21:00", { inp: 9, cr: 100, out: 9 })],
  // A helper the coordinator spawned while TASK-012 ran: its meta records no parent, so not the member's.
  "agent-help": [brief("14:14:59", "Count the open cards."), sub("u1", "14:15:00", { inp: 4, cr: 100, out: 4 })],
};
function batchFixture() {
  const f = fixture();
  const git = (args, env = {}) => execFileSync("git", ["-C", f.project, ...args],
    { env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@e", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@e", ...env } });
  const board = (a, b) => `# Board\n\n### TASK-001: one\n**Status:** COMPLETED  \n\n### TASK-002: two\n**Status:** COMPLETED  \n\n### TASK-003: three\n**Status:** COMPLETED  \n\n` +
    `### TASK-010: batch\n**Status:** IN_PROGRESS  \n\n### TASK-011: m1\n**Status:** ${a}  \n\n### TASK-012: m2\n**Status:** ${b}  \n`;
  const commit = (t, msg) => { git(["add", "-A"]); git(["commit", "-qm", msg], { GIT_AUTHOR_DATE: day + t + "Z", GIT_COMMITTER_DATE: day + t + "Z" }); };
  fs.writeFileSync(path.join(f.project, "TASK.md"), board("IN_PROGRESS", "IN_PROGRESS")); commit("13:30:00", "batch opened");
  fs.writeFileSync(path.join(f.project, "TASK.md"), board("COMPLETED", "IN_PROGRESS")); commit("14:31:05", "one");
  fs.writeFileSync(path.join(f.project, "TASK.md"), board("COMPLETED", "COMPLETED")); commit("14:31:35", "two");
  const sess = path.join(f.logs, slugFor(f.project));
  const jsonl = (recs) => recs.map((r) => JSON.stringify(r).replace(/"PROJECT"/g, JSON.stringify(f.project))).join("\n") + "\n";
  fs.writeFileSync(path.join(sess, "b1.jsonl"), jsonl(BATCH_MAIN));
  const subDir = path.join(sess, "b1", "subagents");
  fs.mkdirSync(subDir, { recursive: true });
  for (const [name, recs] of Object.entries(AGENTS)) fs.writeFileSync(path.join(subDir, name + ".jsonl"), jsonl(recs));
  // Claude Code records who spawned a sub-agent beside its log; the first reviewer has it, the second does not.
  fs.writeFileSync(path.join(subDir, "agent-r11.meta.json"), JSON.stringify({ description: "review", parentAgentId: "m11" }));
  fs.writeFileSync(path.join(subDir, "agent-help.meta.json"), JSON.stringify({ description: "helper", spawnDepth: 1 }));
  return f;
}

test("a batch: each member's sub-agent books to its card, its reviewer with it, the coordinator to the batch card", () => {
  const f = batchFixture();
  try {
    const q = json(f);
    const m1 = task(q, "TASK-011"), m2 = task(q, "TASK-012"), b = task(q, "TASK-010");
    assert.ok(m1 && m2 && b, `members and the batch card reported: ${q.tasks.map((t) => t.id)}`);
    assert.strictEqual(m1.calls, 3, "x1, x2 and its reviewer's y1 (by its recorded parent)");
    assert.deepStrictEqual(m1.tokens, { input: 25, write5m: 0, write1h: 0, read: 2100, output: 25 });
    assert.strictEqual(m2.calls, 3, "z1, z2 (an older brief, named by its snapshot command) and w1 (inside its run)");
    assert.strictEqual(m2.tokens.input, 47);
    assert.strictEqual(b.calls, 6, "the coordinator's m1–m4, its helper and the cross-member review");
    assert.strictEqual(b.confidence, "high", "`batch.sh commit` is a commit call, so the closes match it");
    assert.strictEqual(m1.batch, "TASK-010");
    assert.strictEqual(m1.role, "member");
    assert.strictEqual(b.role, "batch");
    assert.strictEqual(m1.avgContext, 1010, "a member's context is its own thread's");
    assert.strictEqual(task(q, "TASK-001").calls, 4, "the single tasks around it are unchanged");
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test("a side's member is keyed by this session's own close, never another side's card with the same number", () => {
  const { attribute } = require(SCRIPT);
  const c = (t, extra) => ({ t, inp: 1, cr: 0, out: 0, cw5m: 0, cw1h: 0, sidechain: false, agent: null, ...extra });
  const sessions = [{ id: "s", agents: [{ id: "m", prompt: "You are building **TASK-063**, member 1 of batch **TASK-060** (…)", parent: null, meta: true }],
    calls: [c(100, { sidechain: true, agent: "m" }), c(200)], commits: [{ t: 300, cmd: "git commit -m x" }] }];
  const closed = [{ t: 50, hash: "a", ids: ["frontend/TASK-063"] }, { t: 300, hash: "b", ids: ["backend/TASK-063"] }];
  const q = attribute(sessions, closed);
  assert.deepStrictEqual(q.tasks.map((t) => t.id).sort(), ["TASK-060", "backend/TASK-063"]);
});

test("a batch not yet approved: members still book to their cards, the coordinator's calls to the batch card", () => {
  const f = batchFixture();
  try {
    // Drop the two closing commits: the run waits at the review stop.
    execFileSync("git", ["-C", f.project, "reset", "-q", "--hard", "HEAD~2"]);
    const q = json(f);
    assert.strictEqual(task(q, "TASK-011").calls, 3);
    assert.strictEqual(task(q, "TASK-012").calls, 3);
    assert.strictEqual(task(q, "TASK-010").calls, 6);
    assert.strictEqual(q.open.calls, 1, "only f1 from the single-task session");
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
});

test("the batch marker: the brief's first line, else its snapshot command, else nothing", () => {
  const { batchMemberOf } = require(SCRIPT);
  assert.deepStrictEqual(batchMemberOf("You are building **TASK-204**, member 2 of batch **TASK-207** (members…)"), { member: "TASK-204", batch: "TASK-207" });
  assert.deepStrictEqual(batchMemberOf("Old brief.\n`bash adapters/batch/batch.sh --shared CHANGELOG.md snapshot TASK-193 TASK-189 <files>`"), { member: "TASK-189", batch: "TASK-193" });
  assert.strictEqual(batchMemberOf("`bash adapters/batch/batch.sh snapshot <batch> <member> <files>`"), null, "an unfilled brief names nobody");
  assert.strictEqual(batchMemberOf("You are an independent reviewer."), null);
  // Seen on real logs: a reviewer's brief describing snapshots in prose named a member "exactly" of batch "holds".
  assert.strictEqual(batchMemberOf("batch.sh snapshots under refs/batch/…, a file that the latest earlier member's snapshot holds exactly"), null);
  assert.strictEqual(batchMemberOf("`batch.sh --shared CHANGELOG.md snapshot TASK-1 TASK-2 TASK-3.md`").member, "TASK-2");
});

// The marker is matched by text alone, so it is read from the skill itself: rewording the brief's
// first line fails here instead of quietly sending member costs back to time windows.
test("the batch skill's member brief, as the skill writes it, names its member", () => {
  const { batchMemberOf } = require(SCRIPT);
  const skill = fs.readFileSync(path.join(__dirname, "../../skills/batch-build/SKILL.md"), "utf8");
  const brief = skill.split("\n").find((l) => l.startsWith("> You are building"));
  assert.ok(brief, "the skill's member brief opens with `> You are building`");
  const filled = brief.replace(/^> /, "").replaceAll("<member>", "TASK-001").replaceAll("<n>", "1").replaceAll("<batch>", "TASK-002");
  assert.deepStrictEqual(batchMemberOf(filled), { member: "TASK-001", batch: "TASK-002" });
});
