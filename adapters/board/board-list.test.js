/**
 * board-list.test.js — the compact board listing (TASK-175).
 *
 * Run:  node --test adapters/board/board-list.test.js
 *
 * The listing is what a session re-reads before every answer that depends on the board, so
 * what it leaves out matters as much as what it prints: a closed or archived card listed as
 * open sends a session to finished work; a parked card not marked as parked gets proposed.
 * Each case runs the script on a fixture in a temp dir with no `.env`: the listing must work
 * on a project with no tracker configured.
 */

"use strict";

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const SCRIPT = path.join(__dirname, "board-list.js");

const card = (id, title, status, extra = "") =>
  `### ${id}: ${title}\n**Status:** ${status}  \n**Priority:** High  \n**Duration:** 1 hour  \n` +
  `**Category:** Template  \n**Depends On:** ${extra.deps || "None"}  \n${extra.summary ? `**Summary:** ${extra.summary}  \n` : ""}` +
  `${extra.review ? `**Review:** ${extra.review}\n` : ""}` +
  `\n**Description:** ${extra.body || "Something."}\n\n`;

function fixture(board, archive) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "board-list-"));
  fs.writeFileSync(path.join(dir, "TASK.md"), board);
  if (archive) fs.writeFileSync(path.join(dir, "TASK_ARCHIVE.md"), archive);
  return dir;
}

function run(dir, args = []) {
  return execFileSync(process.execPath, [SCRIPT, ...args], { cwd: dir, encoding: "utf8", env: { PATH: process.env.PATH } });
}

const BOARD =
  "# Board\n\n## TODO\n\n" +
  card("TASK-010", "Build the `thing_one` widget", "TODO", { deps: "TASK-008, TASK-009" }) +
  card("TASK-011", "A design note — PARKED, waiting on a real user", "TODO") +
  card("TASK-012", "Later work", "TODO", { body: "Text.\n\n**PARKED 2026-11-11 (the user): later.** Unpark when scheduled." }) +
  card("TASK-013", "Mentions parked work in lower case", "TODO", { body: "Not parked: this card only talks about parked cards." }) +
  "## IN_PROGRESS\n\n" +
  card("TASK-014", "Being built", "IN_PROGRESS", { review: "PENDING (high)" }) +
  "## BLOCKED\n\n" +
  card("TASK-015", "Waiting on an outside action", "BLOCKED") +
  "## COMPLETED\n\n" +
  card("TASK-009", "Done already", "COMPLETED") +
  "---\n\n_Last Updated: 2026-11-11_\n";
const ARCHIVE = "# Archive\n\n" + card("TASK-016", "An archived card with the highest id", "COMPLETED");

test("one line per open card, with id, status, priority, dependencies and title", () => {
  const out = run(fixture(BOARD, ARCHIVE));
  const line = out.split("\n").find((l) => l.startsWith("TASK-010"));
  assert.ok(line, out);
  assert.match(line, /\bTODO\b/);
  assert.match(line, /\bHigh\b/);
  assert.match(line, /deps: TASK-008, TASK-009/);
  assert.match(line, /Build the thing_one widget/);
});

test("closed and archived cards are left out", () => {
  const out = run(fixture(BOARD, ARCHIVE));
  assert.doesNotMatch(out, /^TASK-009/m);
  assert.doesNotMatch(out, /^TASK-016/m);
  for (const id of ["TASK-010", "TASK-011", "TASK-012", "TASK-013", "TASK-014", "TASK-015"]) {
    assert.match(out, new RegExp(`^${id}\\b`, "m"), `${id} missing:\n${out}`);
  }
});

test("a card marked PARKED in its title or body is marked parked; the word in lower case is not", () => {
  const out = run(fixture(BOARD, ARCHIVE));
  const at = (id) => out.split("\n").find((l) => l.startsWith(id));
  assert.match(at("TASK-011"), /\[parked/);
  assert.match(at("TASK-012"), /\[parked/);
  assert.doesNotMatch(at("TASK-013"), /\[parked/);
  assert.doesNotMatch(at("TASK-010"), /\[parked/);
});

test("in progress, blocked and a pending review are shown", () => {
  const out = run(fixture(BOARD, ARCHIVE));
  const at = (id) => out.split("\n").find((l) => l.startsWith(id));
  assert.match(at("TASK-014"), /\bIN_PROGRESS\b/);
  assert.match(at("TASK-014"), /review pending/);
  assert.match(at("TASK-015"), /\bBLOCKED\b/);
});

test("the header counts open cards and gives the next free id across the board and its archive", () => {
  const out = run(fixture(BOARD, ARCHIVE));
  const head = out.split("\n")[0];
  assert.match(head, /6 open/);
  assert.match(head, /next id: TASK-017/);
});

test("--tasks reads another side's board; no archive is an empty one", () => {
  const dir = fixture("# x\n");
  fs.mkdirSync(path.join(dir, "backend"));
  fs.writeFileSync(path.join(dir, "backend", "TASK.md"), "## TODO\n\n" + card("TASK-001", "Backend card", "TODO"));
  const out = run(dir, ["--tasks", "backend/TASK.md"]);
  assert.match(out, /^TASK-001\b.*Backend card/m);
  assert.match(out.split("\n")[0], /next id: TASK-002/);
});

// ---- the stored plan (TASK-182) ------------------------------------------------------------
// `## Plan` at the top of TASK.md holds every open card in order, under goal sections. The
// listing prints it in that order and reports where it disagrees with the board; a clean plan
// reports nothing, so a report is always worth reading.

const PCARD = (id, status, deps, summary = `What ${id} delivers.`) =>
  card(id, `Title of ${id}`, status, { deps, summary });

function planBoard(planRows, cards) {
  return "# Board\n\n## Plan\n\n" + planRows + "\n\n---\n\n## TODO\n\n" + cards;
}

const CLEAN_PLAN =
  "### Now: the first release — done when it ships\n\n1. TASK-021 · BUILD · alongside TASK-023\n2. TASK-022 · BUILD\n\n" +
  "### Later\n\n3. TASK-023 · BUILD";
const CLEAN_CARDS =
  PCARD("TASK-023", "TODO", "None") + PCARD("TASK-021", "TODO", "None") + PCARD("TASK-022", "TODO", "TASK-021") +
  "## COMPLETED\n\n" + PCARD("TASK-020", "COMPLETED", "None");

const problems = (out) => out.split("\n").filter((l) => l.startsWith("!"));

test("a clean plan: cards in plan order under their sections, summaries shown, nothing reported", () => {
  const out = run(fixture(planBoard(CLEAN_PLAN, CLEAN_CARDS)));
  assert.deepStrictEqual(problems(out), [], out);
  const lines = out.split("\n");
  const at = (re) => lines.findIndex((l) => re.test(l));
  assert.ok(at(/Now: the first release/) < at(/^TASK-021/) && at(/^TASK-021/) < at(/^TASK-022/), out);
  assert.ok(at(/^TASK-022/) < at(/Later/) && at(/Later/) < at(/^TASK-023/), out);
  assert.match(lines[at(/^TASK-021/)], /What TASK-021 delivers\./);
  assert.match(lines[at(/^TASK-021/)], /plan: BUILD · alongside TASK-023/);
});

test("a card placed before one it depends on is reported", () => {
  const plan = "1. TASK-022 · BUILD\n2. TASK-021 · BUILD\n3. TASK-023 · BUILD";
  const out = run(fixture(planBoard(plan, CLEAN_CARDS)));
  assert.ok(problems(out).some((l) => /TASK-022.*before.*TASK-021/.test(l)), out);
});

test("an open card missing from the plan is reported, and still listed", () => {
  const plan = "1. TASK-021 · BUILD\n2. TASK-022 · BUILD";
  const out = run(fixture(planBoard(plan, CLEAN_CARDS)));
  assert.ok(problems(out).some((l) => /TASK-023.*not in the plan/.test(l)), out);
  assert.match(out, /^TASK-023\b/m);
});

test("a closed or unknown card still in the plan is reported", () => {
  const plan = CLEAN_PLAN + "\n4. TASK-020 · BUILD\n5. TASK-099 · BUILD";
  const out = run(fixture(planBoard(plan, CLEAN_CARDS)));
  assert.ok(problems(out).some((l) => /TASK-020.*not an open card/.test(l)), out);
  assert.ok(problems(out).some((l) => /TASK-099.*not an open card/.test(l)), out);
});

test("an open card with no Summary: is reported", () => {
  const cards = CLEAN_CARDS.replace("**Summary:** What TASK-022 delivers.  \n", "");
  const out = run(fixture(planBoard(CLEAN_PLAN, cards)));
  assert.ok(problems(out).some((l) => /TASK-022.*no Summary/.test(l)), out);
});

test("the tracker sync reads the same cards with or without a plan", () => {
  const { parseTasks } = require(path.join(__dirname, "..", "plane", "sync-plane.js"));
  const withPlan = path.join(fixture(planBoard(CLEAN_PLAN, CLEAN_CARDS)), "TASK.md");
  const without = path.join(fixture("# Board\n\n## TODO\n\n" + CLEAN_CARDS), "TASK.md");
  const strip = (ts) => ts.map(({ id, title, status, priority, dependsOn }) => ({ id, title, status, priority, dependsOn }));
  assert.deepStrictEqual(strip(parseTasks(withPlan)), strip(parseTasks(without)));
});

// ---- the readiness stamp (TASK-183) ---------------------------------------------------------
// SPEC stamps a checked card `**Ready:** <date> @ <commit>`. The listing compares the files the
// card names in its work steps between that commit and the working tree, so BUILD knows at once
// whether to build or re-check: ready (unchanged), stale (names what changed), unstamped. A stamp
// naming a commit git does not know is stale, never ready.

function gitFixture(cards) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "board-ready-"));
  const g = (...a) => execFileSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@t", "-c", "core.hooksPath=/dev/null", ...a], { encoding: "utf8" });
  g("init", "-q");
  fs.mkdirSync(path.join(dir, "src"));
  fs.writeFileSync(path.join(dir, "src", "a.js"), "a\n");
  fs.writeFileSync(path.join(dir, "src", "b.js"), "b\n");
  fs.writeFileSync(path.join(dir, "TASK.md"), "# Board\n");
  g("add", "-A"); g("commit", "-qm", "base");
  const sha = g("rev-parse", "--short", "HEAD").trim();
  fs.writeFileSync(path.join(dir, "TASK.md"), "# Board\n\n## TODO\n\n" + cards(sha));
  return { dir, g };
}
const RCARD = (id, ready, files) =>
  `### ${id}: Title of ${id}\n**Status:** TODO  \n**Priority:** High  \n**Duration:** 1 hour  \n**Category:** Template  \n` +
  `**Depends On:** None  \n**Summary:** What ${id} delivers.  \n${ready ? `**Ready:** 2026-11-11 @ ${ready}  \n` : ""}` +
  `\n**Description:** It mentions \`src/b.js\` here, outside its work steps.\n\n**Files and ordered work steps:**\n` +
  files.map((f, i) => `${i + 1}. \`${f}\`: change it.`).join("\n") + "\n\n**Acceptance Criteria:**\n- [ ] Done.\n\n";

test("a stamped card whose files are unchanged since its commit is ready", () => {
  const { dir } = gitFixture((sha) => RCARD("TASK-031", sha, ["src/a.js"]));
  fs.writeFileSync(path.join(dir, "src", "b.js"), "b changed, but the card names b only outside its steps\n");
  const line = run(dir).split("\n").find((l) => l.startsWith("TASK-031"));
  assert.match(line, /\[ready\]/, line);
});

test("a stamped card whose named file changed is stale, naming the file", () => {
  const { dir, g } = gitFixture((sha) => RCARD("TASK-032", sha, ["src/a.js", "src/b.js"]));
  fs.writeFileSync(path.join(dir, "src", "a.js"), "a changed and committed\n");
  g("commit", "-qam", "another build lands");
  const line = run(dir).split("\n").find((l) => l.startsWith("TASK-032"));
  assert.match(line, /\[stale: src\/a\.js\]/, line);
});

test("an uncommitted change alone reads stale (uncommitted edits): another session holds the file (TASK-191)", () => {
  const { dir } = gitFixture((sha) => RCARD("TASK-033", sha, ["src/b.js"]));
  fs.writeFileSync(path.join(dir, "src", "b.js"), "a parallel session's edit\n");
  const line = run(dir).split("\n").find((l) => l.startsWith("TASK-033"));
  assert.match(line, /\[stale \(uncommitted edits\): src\/b\.js\]/, line);
});

test("a committed change reads stale even when an uncommitted edit sits on top (TASK-191)", () => {
  const { dir, g } = gitFixture((sha) => RCARD("TASK-037", sha, ["src/a.js", "src/b.js"]));
  fs.writeFileSync(path.join(dir, "src", "a.js"), "a changed and committed\n");
  g("commit", "-qam", "another build lands");
  fs.writeFileSync(path.join(dir, "src", "b.js"), "and a session still editing b\n");
  const line = run(dir).split("\n").find((l) => l.startsWith("TASK-037"));
  assert.match(line, /\[stale: src\/a\.js, src\/b\.js\]/, line);
});

test("a card with no stamp is unstamped; a stamp naming an unknown commit is stale, never ready", () => {
  const { dir } = gitFixture(() => RCARD("TASK-034", null, ["src/a.js"]) + RCARD("TASK-035", "0badc0de", ["src/a.js"]));
  const out = run(dir).split("\n");
  assert.match(out.find((l) => l.startsWith("TASK-034")), /\[unstamped\]/);
  assert.match(out.find((l) => l.startsWith("TASK-035")), /\[stale: unknown commit 0badc0de\]/);
});

test("shared ledgers a card appends to (CHANGELOG.md, TASK.md, an outbox) never make it stale", () => {
  const { dir, g } = gitFixture((sha) => RCARD("TASK-036", sha, ["src/a.js", "CHANGELOG.md", "TASK.md"]));
  fs.writeFileSync(path.join(dir, "CHANGELOG.md"), "# Ledger\n"); g("add", "-A"); g("commit", "-qm", "ledger");
  fs.writeFileSync(path.join(dir, "CHANGELOG.md"), "# Ledger\n\n### an entry another task wrote\n");
  const line = run(dir).split("\n").find((l) => l.startsWith("TASK-036"));
  assert.match(line, /\[ready\]/, line);
});

// ---- batch cards (TASK-170) -----------------------------------------------------------------
// A batch card is an ordinary card whose `**Batch:**` field lists its members in run order. The
// membership lives only there; the listing derives the back-pointer, and a card in two open
// batches is reported, since two sessions would build it at once.

const BCARD = (id, members, status = "TODO") =>
  `### ${id}: Batch ${id}\n**Status:** ${status}  \n**Priority:** High  \n**Duration:** 1 day  \n**Category:** Template  \n` +
  `**Depends On:** None  \n**Summary:** Runs ${members.join(", ")}.  \n**Batch:** ${members.join(", ")}  \n\n**Description:** A batch.\n\n`;

test("a member of an open batch shows the batch that holds it; the batch card lists its members", () => {
  const out = run(fixture("# Board\n\n## TODO\n\n" + BCARD("TASK-050", ["TASK-041", "TASK-042"]) +
    PCARD("TASK-041", "TODO", "None") + PCARD("TASK-042", "TODO", "None") + PCARD("TASK-043", "TODO", "None")));
  const at = (id) => out.split("\n").find((l) => l.startsWith(id));
  assert.match(at("TASK-041"), /in batch TASK-050/);
  assert.match(at("TASK-042"), /in batch TASK-050/);
  assert.doesNotMatch(at("TASK-043"), /in batch/);
  assert.match(at("TASK-050"), /batch: TASK-041, TASK-042/);
});

test("a card in two open batches is reported; a closed batch holds nothing", () => {
  const out = run(fixture("# Board\n\n## TODO\n\n" + BCARD("TASK-050", ["TASK-041"]) + BCARD("TASK-051", ["TASK-041", "TASK-042"]) +
    PCARD("TASK-041", "TODO", "None") + PCARD("TASK-042", "TODO", "None") +
    "## COMPLETED\n\n" + BCARD("TASK-049", ["TASK-042"], "COMPLETED")));
  assert.ok(out.split("\n").some((l) => /^! TASK-041 is in two open batches: TASK-050, TASK-051/.test(l)), out);
  assert.ok(!out.split("\n").some((l) => /^! TASK-042 is in two/.test(l)), out);
});

// ---- readiness inside a batch (TASK-201) ----------------------------------------------------
// Earlier members leave their edits in the working tree, so every later member's stamp read
// `stale (uncommitted edits)` and was re-checked by hand. A change the batch's own earlier members
// made, as their latest snapshot holds it, is named apart: `stale (earlier members only)`.

const BATCH_SH = path.join(__dirname, "..", "batch", "batch.sh");
const GIT_ID = { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
const snapshot = (dir, batch, task, ...files) =>
  execFileSync("bash", [BATCH_SH, "--project", dir, "snapshot", batch, task, ...files], { encoding: "utf8", env: { PATH: process.env.PATH, ...GIT_ID } });
const batchBoard = (sha) =>
  BCARD("TASK-060", ["TASK-061", "TASK-062", "TASK-063"], "IN_PROGRESS") +
  RCARD("TASK-061", sha, ["src/a.js"]) + RCARD("TASK-062", sha, ["src/a.js", "src/b.js"]) + RCARD("TASK-063", sha, ["src/a.js"]);

test("in a batch, a file only an earlier member changed reads stale (earlier members only)", () => {
  const { dir } = gitFixture(batchBoard);
  fs.writeFileSync(path.join(dir, "src", "a.js"), "TASK-061's edit\n");
  snapshot(dir, "TASK-060", "TASK-061", "src/a.js");
  const line = run(dir).split("\n").find((l) => l.startsWith("TASK-062"));
  assert.match(line, /\[stale \(earlier members only\): src\/a\.js, in batch TASK-060\]/, line);
});

test("in a batch, the member's own snapshot is never its previous one; a stopped member is skipped", () => {
  const { dir } = gitFixture(batchBoard);
  fs.writeFileSync(path.join(dir, "src", "a.js"), "TASK-061's edit\n");
  snapshot(dir, "TASK-060", "TASK-061", "src/a.js");
  // TASK-062 stopped without a snapshot: TASK-063 compares with TASK-061's, the latest before it.
  const out = run(dir).split("\n");
  assert.match(out.find((l) => l.startsWith("TASK-063")), /\[stale \(earlier members only\): src\/a\.js/);
  // The first member has no earlier one: its own uncommitted edit is an ordinary one.
  assert.match(out.find((l) => l.startsWith("TASK-061")), /\[stale \(uncommitted edits\): src\/a\.js/);
});

test("in a batch, an edit on top of the earlier member's snapshot, or anyone else's, is still named", () => {
  const { dir } = gitFixture(batchBoard);
  fs.writeFileSync(path.join(dir, "src", "a.js"), "TASK-061's edit\n");
  snapshot(dir, "TASK-060", "TASK-061", "src/a.js");
  fs.writeFileSync(path.join(dir, "src", "b.js"), "a parallel session's edit\n");
  let line = run(dir).split("\n").find((l) => l.startsWith("TASK-062"));
  assert.match(line, /\[stale \(uncommitted edits\): src\/b\.js; earlier members: src\/a\.js, in batch/, line);
  fs.writeFileSync(path.join(dir, "src", "a.js"), "and someone edited a after the snapshot\n");
  line = run(dir).split("\n").find((l) => l.startsWith("TASK-062"));
  assert.match(line, /\[stale \(uncommitted edits\): src\/a\.js, src\/b\.js, in batch/, line);
});

test("a card outside any open batch ignores another batch's snapshots", () => {
  const { dir } = gitFixture((sha) => batchBoard(sha) + RCARD("TASK-064", sha, ["src/a.js"]));
  fs.writeFileSync(path.join(dir, "src", "a.js"), "TASK-061's edit\n");
  snapshot(dir, "TASK-060", "TASK-061", "src/a.js");
  const line = run(dir).split("\n").find((l) => l.startsWith("TASK-064"));
  assert.match(line, /\[stale \(uncommitted edits\): src\/a\.js\]/, line);
});

// A file the card names that did not exist at its stamp, created since and not yet added to git
// (TASK-206): `git diff` never lists an untracked file, so it read `ready`.
test("a named file absent at the stamp and created since, untracked, reads stale (TASK-206)", () => {
  const { dir } = gitFixture((sha) => RCARD("TASK-038", sha, ["src/a.js", "src/new.js"]));
  fs.writeFileSync(path.join(dir, "src", "new.js"), "made by another session\n");
  const line = run(dir).split("\n").find((l) => l.startsWith("TASK-038"));
  assert.match(line, /\[stale \(uncommitted edits\): src\/new\.js\]/, line);
});

test("in a batch, a file an earlier member created reads earlier members only; an edit on top is named (TASK-206)", () => {
  const { dir } = gitFixture((sha) => BCARD("TASK-060", ["TASK-061", "TASK-062"], "IN_PROGRESS") +
    RCARD("TASK-061", sha, ["src/new.js"]) + RCARD("TASK-062", sha, ["src/a.js", "src/new.js"]));
  fs.writeFileSync(path.join(dir, "src", "new.js"), "TASK-061 created it\n");
  snapshot(dir, "TASK-060", "TASK-061", "src/new.js");
  let line = run(dir).split("\n").find((l) => l.startsWith("TASK-062"));
  assert.match(line, /\[stale \(earlier members only\): src\/new\.js, in batch TASK-060\]/, line);
  fs.writeFileSync(path.join(dir, "src", "new.js"), "and someone edited it after the snapshot\n");
  line = run(dir).split("\n").find((l) => l.startsWith("TASK-062"));
  assert.match(line, /\[stale \(uncommitted edits\): src\/new\.js, in batch TASK-060\]/, line);
});

// ---- the requests view (TASK-186) -------------------------------------------------------------
// Whether a peer's request is done needs this side's cards (`Source: <XX>-INT-…`) AND the
// RESPONSE in this side's outbox; the default listing reads TASK.md only. `--requests` reads the
// outboxes through the archive script's own parser (adapters/consolidate/archive-outbox.js), so
// a session answers "are we done with frontend's request?" from the files as they are now.

const OUTBOX = (side, code, markers, entries) =>
  `# Project ${side} — Interface Outbox\n\nThis is ${side}'s **outbox**, code **\`${code}\`**.\n\n` +
  Object.entries(markers).map(([dir, id]) => `**Consumed from ${dir}:** up to \`${id}\`  <!-- last id processed -->`).join("\n") +
  `\n\n---\n\n## Entries (newest first)\n\n${entries.join("\n\n")}\n\n---\n\n_Last Updated: 2026-11-11_\n`;
const ENTRY = (id, kind, title, { to, re, status = "NEW" } = {}) =>
  `### ${id} — ${kind} — ${title}\n**Status:** ${status}\n${to ? `**To:** ${to}\n` : ""}**Re:** ${re || "—"}\n**Body:** Text.\n**Pointer:** —`;
const SCARD = (id, status, source) =>
  `### ${id}: Work for ${source}\n**Status:** ${status}  \n**Priority:** High  \n**Duration:** 1 hour  \n**Category:** Template  \n` +
  `**Depends On:** None  \n**Summary:** Does it.  \n**Source:** ${source}  \n\n**Description:** Text.\n\n`;

function requestsProject({ feArchive } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "board-req-"));
  for (const d of ["backend", "frontend", "infra"]) fs.mkdirSync(path.join(dir, d));
  fs.writeFileSync(path.join(dir, "backend", "TASK.md"), "# Board\n\n## TODO\n\n" +
    SCARD("TASK-013", "IN_PROGRESS", "FE-INT-20261109-01") +
    "## COMPLETED\n\n" + SCARD("TASK-012", "COMPLETED", "FE-INT-20261110-01") + SCARD("TASK-011", "COMPLETED", "FE-INT-20261108-01"));
  fs.writeFileSync(path.join(dir, "backend", "INTERFACE.md"), OUTBOX("backend", "BE",
    { frontend: "FE-INT-20261110-01", infra: "<none>" }, [
      ENTRY("BE-INT-20261110-01", "RESPONSE", "Done: the export", { re: "FE-INT-20261108-01" }),
      ENTRY("BE-INT-20261109-02", "REQUEST", "Show the new field", { to: "FE" }),
      ENTRY("BE-INT-20261109-01", "REQUEST", "Use the paged list", { to: "FE" }),
    ]));
  const fe = [
    ENTRY("FE-INT-20261110-04", "REQUEST", "Not ours: a bucket", { to: "IN" }),
    ENTRY("FE-INT-20261110-02", "REQUEST", "Add a sort order", { to: "BE" }),
    ENTRY("FE-INT-20261110-01", "REQUEST", "Add a filter", { to: "BE" }),
    ENTRY("FE-INT-20261109-01", "REQUEST", "Rename a field", { to: "BE" }),
    ENTRY("FE-INT-20261108-01", "REQUEST", "Export as CSV", { to: "BE" }),
  ];
  const answer = ENTRY("FE-INT-20261110-03", "RESPONSE", "Done: paged list", { re: "BE-INT-20261109-01" });
  if (feArchive) fs.writeFileSync(path.join(dir, "frontend", "INTERFACE_ARCHIVE.md"), `# frontend — outbox archive\n\n## Entries (newest first)\n\n${answer}\n`);
  else fe.unshift(answer);
  fs.writeFileSync(path.join(dir, "frontend", "INTERFACE.md"), OUTBOX("frontend", "FE", { backend: "BE-INT-20261109-01" }, fe));
  fs.writeFileSync(path.join(dir, "infra", "INTERFACE.md"), OUTBOX("infra", "IN", { backend: "<none>", frontend: "<none>" }, []));
  return dir;
}
const reqLine = (out, id) => out.split("\n").find((l) => l.startsWith(id));

test("--requests: a peer's request carded and done, with no RESPONSE yet, reads done, response not posted", () => {
  const out = run(requestsProject(), ["--tasks", "backend/TASK.md", "--requests"]);
  const l = reqLine(out, "FE-INT-20261110-01");
  assert.ok(l, out);
  assert.match(l, /from FE/);
  assert.match(l, /TASK-012 COMPLETED/);
  assert.match(l, /done, response not posted/);
});

test("--requests: a peer's request past the marker and not carded reads not carded", () => {
  const out = run(requestsProject(), ["--tasks", "backend/TASK.md", "--requests"]);
  const l = reqLine(out, "FE-INT-20261110-02");
  assert.ok(l, out);
  assert.match(l, /not carded/);
  assert.match(l, /past the marker/);
});

test("--requests: carded and still open reads open; carded, done and answered reads answered", () => {
  const out = run(requestsProject(), ["--tasks", "backend/TASK.md", "--requests"]);
  assert.match(reqLine(out, "FE-INT-20261109-01"), /carded TASK-013 IN_PROGRESS  open\b/);
  const done = reqLine(out, "FE-INT-20261108-01");
  assert.match(done, /answered \(BE-INT-20261110-01\)/);
  assert.doesNotMatch(done, /response not posted/);
});

test("--requests: this side's own request with a peer RESPONSE reads answered; one unread reads waiting", () => {
  const out = run(requestsProject(), ["--tasks", "backend/TASK.md", "--requests"]);
  assert.match(reqLine(out, "BE-INT-20261109-01"), /answered by FE \(FE-INT-20261110-03\)/);
  const waiting = reqLine(out, "BE-INT-20261109-02");
  assert.match(waiting, /waiting on FE/);
  assert.match(waiting, /not read yet/);
});

test("--requests: a RESPONSE already moved to the peer's archive still answers the request", () => {
  const out = run(requestsProject({ feArchive: true }), ["--tasks", "backend/TASK.md", "--requests"]);
  assert.match(reqLine(out, "BE-INT-20261109-01"), /answered by FE \(FE-INT-20261110-03\)/);
});

test("--requests lists only entries this side is party to; the default listing shows no requests", () => {
  const dir = requestsProject();
  const out = run(dir, ["--tasks", "backend/TASK.md", "--requests"]);
  assert.doesNotMatch(out, /FE-INT-20261110-04/);
  assert.doesNotMatch(out, /^FE-INT-20261110-03/m, "a RESPONSE to us is shown on our request, not as a request");
  assert.doesNotMatch(run(dir, ["--tasks", "backend/TASK.md"]), /-INT-/);
});

test("--requests with no outbox beside the board says so and exits 0", () => {
  const out = run(fixture(BOARD, ARCHIVE), ["--requests"]);
  assert.match(out, /no outbox/i);
});

// ---- a stated focus (TASK-192) -----------------------------------------------------------------
// The user says "focus on 41 and 42" or "focus on frontend's requests". Before the session writes
// `### Now: <their words>`, it resolves the words to cards and confirms the count. `--focus` does
// the mechanical half: ids and a peer's code resolve to open cards in dependency order, an open
// card they depend on comes along marked `needed by`, a peer's requests not carded yet are listed
// to card first, and anything that is not an open card is reported. A theme is the session's.

const FOCUS_CARDS =
  PCARD("TASK-041", "TODO", "TASK-042") + PCARD("TASK-042", "TODO", "TASK-044") + PCARD("TASK-043", "TODO", "None") +
  PCARD("TASK-044", "IN_PROGRESS", "None") + "## COMPLETED\n\n" + PCARD("TASK-040", "COMPLETED", "None");
const focusLines = (out) => out.split("\n").filter((l) => /^TASK-\d+/.test(l)).map((l) => l.split(/\s+/)[0]);

test("--focus: ids, bare numbers included, resolve to open cards in dependency order", () => {
  const out = run(fixture("# Board\n\n## TODO\n\n" + FOCUS_CARDS), ["--focus", "41,TASK-042"]);
  assert.match(out.split("\n")[0], /^Focus — 3 cards/, out);
  assert.deepStrictEqual(focusLines(out), ["TASK-044", "TASK-042", "TASK-041"], out);
  assert.doesNotMatch(out, /^TASK-043/m);
});

test("--focus: an open card the focus depends on comes along, marked needed by", () => {
  const out = run(fixture("# Board\n\n## TODO\n\n" + FOCUS_CARDS), ["--focus", "41,42"]);
  assert.match(reqLine(out, "TASK-044"), /needed by TASK-042/, out);
  assert.doesNotMatch(reqLine(out, "TASK-041"), /needed by/, out);
});

test("--focus: a closed, unknown or unreadable id is reported, never listed", () => {
  const out = run(fixture("# Board\n\n## TODO\n\n" + FOCUS_CARDS), ["--focus", "43,TASK-040,TASK-099,payments"]);
  assert.deepStrictEqual(focusLines(out), ["TASK-043"], out);
  assert.ok(problems(out).some((l) => /TASK-040 is not an open card/.test(l)), out);
  assert.ok(problems(out).some((l) => /TASK-099 is not an open card/.test(l)), out);
  assert.ok(problems(out).some((l) => /payments.*not a card id or a peer's code/.test(l)), out);
});

test("--focus: the header counts ready cards and the ones that need a readiness check", () => {
  const { dir } = gitFixture((sha) => RCARD("TASK-031", sha, ["src/a.js"]) + RCARD("TASK-034", null, ["src/a.js"]));
  const out = run(dir, ["--focus", "31,34"]);
  assert.match(out.split("\n")[0], /^Focus — 2 cards, 1 ready, 1 needs? a readiness check/, out);
});

test("--focus: a peer's code resolves to the open cards its requests produced, and lists those not carded yet", () => {
  const out = run(requestsProject(), ["--tasks", "backend/TASK.md", "--focus", "FE"]);
  assert.deepStrictEqual(focusLines(out), ["TASK-013"], out);
  const uncarded = out.split("\n").filter((l) => /-INT-/.test(l));
  assert.strictEqual(uncarded.length, 1, out);
  assert.match(uncarded[0], /FE-INT-20261110-02.*not carded/);
  assert.match(out.split("\n")[0], /1 request not carded/, out);
});

test("--focus: a request already answered without a card, and a peer's NOTICE, are never listed to card", () => {
  const dir = requestsProject();
  const add = (side, entry) => {
    const f = path.join(dir, side, "INTERFACE.md");
    fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace("## Entries (newest first)\n\n", `## Entries (newest first)\n\n${entry}\n\n`));
  };
  add("frontend", ENTRY("FE-INT-20261109-05", "REQUEST", "Declined: a cache", { to: "BE" }));
  add("frontend", ENTRY("FE-INT-20261109-06", "NOTICE", "We renamed a screen", { to: "BE" }));
  add("backend", ENTRY("BE-INT-20261110-02", "RESPONSE", "Declined: not needed", { re: "FE-INT-20261109-05" }));
  const out = run(dir, ["--tasks", "backend/TASK.md", "--focus", "FE"]);
  const uncarded = out.split("\n").filter((l) => /^FE-INT-/.test(l));
  assert.deepStrictEqual(uncarded.map((l) => l.split(/\s+/)[0]), ["FE-INT-20261110-02"], out);
  assert.match(out.split("\n")[0], /1 request not carded/, out);
});

test("--focus: a code that resolves to nothing, or this side's own code, is reported", () => {
  const out = run(requestsProject(), ["--tasks", "backend/TASK.md", "--focus", "IN,BE"]);
  assert.ok(problems(out).some((l) => /IN.*no open card/.test(l)), out);
  assert.ok(problems(out).some((l) => /BE is this side's own code/.test(l)), out);
});

test("--focus: a dependency cycle is reported", () => {
  const cards = PCARD("TASK-051", "TODO", "TASK-052") + PCARD("TASK-052", "TODO", "TASK-051");
  const out = run(fixture("# Board\n\n## TODO\n\n" + cards), ["--focus", "51"]);
  assert.ok(problems(out).some((l) => /cycle/.test(l)), out);
});

test("--focus: a lower-case code is read as the code; --focus without a list says so", () => {
  const out = run(requestsProject(), ["--tasks", "backend/TASK.md", "--focus", "fe"]);
  assert.deepStrictEqual(focusLines(out), ["TASK-013"], out);
  assert.throws(() => run(requestsProject(), ["--tasks", "backend/TASK.md", "--focus"]), /--focus needs a list/);
});

// ---- edge cases of the two views (TASK-200) ----------------------------------------------------
// A NOTICE is answered on receipt, so it never takes a request's verdicts; an outbox that declares
// no code is not "nobody asked"; the views run from the side folder, refuse to run together, and
// agree on product's entries (a notice and a returned question) as Delivery would card them.

const addEntry = (dir, side, entry) => {
  const f = path.join(dir, side, "INTERFACE.md");
  fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace("## Entries (newest first)\n\n", `## Entries (newest first)\n\n${entry}\n\n`));
};

test("--requests: a NOTICE gets a notice's verdict, answered or not, never a request's", () => {
  const dir = requestsProject();
  addEntry(dir, "frontend", ENTRY("FE-INT-20261109-06", "NOTICE", "We renamed a screen", { to: "BE" }));
  addEntry(dir, "frontend", ENTRY("FE-INT-20261109-07", "NOTICE", "We moved a route", { to: "BE" }));
  addEntry(dir, "backend", ENTRY("BE-INT-20261110-03", "RESPONSE", "Reviewed, no change", { re: "FE-INT-20261109-07" }));
  const out = run(dir, ["--tasks", "backend/TASK.md", "--requests"]);
  const open = reqLine(out, "FE-INT-20261109-06");
  assert.match(open, /NOTICE  from FE  notice — not answered/, out);
  assert.doesNotMatch(open, /not carded|\bopen\b/);
  assert.match(reqLine(out, "FE-INT-20261109-07"), /notice — answered \(BE-INT-20261110-03\)/, out);
});

test("--requests: a request to several recipients is listed for this side, and this side's own is shown per recipient", () => {
  const dir = requestsProject();
  addEntry(dir, "frontend", ENTRY("FE-INT-20261110-05", "REQUEST", "Both of you: a header", { to: "BE, IN" }));
  addEntry(dir, "backend", ENTRY("BE-INT-20261110-04", "REQUEST", "Both of you: a timeout", { to: "FE, IN" }));
  addEntry(dir, "infra", ENTRY("IN-INT-20261110-01", "RESPONSE", "Done: the timeout", { re: "BE-INT-20261110-04" }));
  const out = run(dir, ["--tasks", "backend/TASK.md", "--requests"]);
  assert.match(reqLine(out, "FE-INT-20261110-05"), /from FE  not carded/, out);
  const own = reqLine(out, "BE-INT-20261110-04");
  assert.match(own, /waiting on FE \(not read yet\)  answered by IN \(IN-INT-20261110-01\)/, out);
});

test("--requests: an outbox that declares no code says so, never none", () => {
  const dir = requestsProject();
  const f = path.join(dir, "backend", "INTERFACE.md");
  fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(", code **`BE`**", ""));
  const out = run(dir, ["--tasks", "backend/TASK.md", "--requests"]);
  const ofPart = out.split("— asked by")[0];
  assert.match(ofPart, /no code declared in backend\/INTERFACE\.md/, out);
  assert.doesNotMatch(ofPart, /^none$/m, out);
  assert.doesNotMatch(out, /\?\?/, out);
});

test("--focus: on a side whose outbox declares no code, a peer's code says so, never no open card", () => {
  const dir = requestsProject();
  const f = path.join(dir, "backend", "INTERFACE.md");
  fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(", code **`BE`**", ""));
  const out = run(dir, ["--tasks", "backend/TASK.md", "--focus", "FE"]);
  assert.ok(problems(out).some((l) => /FE: no code declared in backend\/INTERFACE\.md/.test(l)), out);
  assert.doesNotMatch(out, /no open card/, out);
  const lower = run(dir, ["--tasks", "backend/TASK.md", "--focus", "fe"]);
  assert.ok(problems(lower).some((l) => /FE: no code declared/.test(l)), lower);
});

test("--requests and --focus run from the side folder, with the default board", () => {
  const dir = requestsProject();
  const out = run(path.join(dir, "backend"), ["--requests"]);
  assert.match(out, /^Requests — backend \(BE\)/, out);
  assert.match(reqLine(out, "FE-INT-20261110-01"), /done, response not posted/, out);
  assert.deepStrictEqual(focusLines(run(path.join(dir, "backend"), ["--focus", "FE"])), ["TASK-013"]);
});

test("--requests --focus is refused: they are alternatives, exit 2", () => {
  let err;
  try { run(requestsProject(), ["--tasks", "backend/TASK.md", "--requests", "--focus", "FE"]); } catch (e) { err = e; }
  assert.ok(err, "expected a refusal");
  assert.strictEqual(err.status, 2);
  assert.match(String(err.stderr), /alternatives/);
});

test("product's unanswered NOTICE and returned question: --focus PD lists both to card, --requests both under asked of BE", () => {
  const dir = requestsProject();
  fs.mkdirSync(path.join(dir, "product"));
  fs.writeFileSync(path.join(dir, "product", "INTERFACE.md"), OUTBOX("product", "PD", { backend: "<none>" }, [
    ENTRY("PD-INT-20261111-02", "REQUEST", "Returned: not a product question", { to: "BE" }),
    ENTRY("PD-INT-20261111-01", "NOTICE", "FEATURE-007 is READY", { to: "BE, FE" }),
  ]));
  const focus = run(dir, ["--tasks", "backend/TASK.md", "--focus", "PD"]);
  const toCard = focus.split("\n").filter((l) => /^PD-INT-/.test(l)).map((l) => l.split(/\s+/)[0]);
  assert.deepStrictEqual(toCard.sort(), ["PD-INT-20261111-01", "PD-INT-20261111-02"], focus);
  assert.match(focus.split("\n")[0], /2 requests not carded/, focus);
  const reqs = run(dir, ["--tasks", "backend/TASK.md", "--requests"]);
  const ofBE = reqs.split("— asked by")[0];
  assert.match(ofBE, /^PD-INT-20261111-01  NOTICE  from PD  notice — not answered/m, reqs);
  assert.match(ofBE, /^PD-INT-20261111-02  REQUEST  from PD  not carded/m, reqs);
});

// Folded from TASK-201's review: the batch branch of readiness must not credit the earlier members
// with a change somebody committed, before the batch began or after it.
test("in a batch, a commit between the stamp and the batch's base is an ordinary change", () => {
  const { dir, g } = gitFixture(batchBoard);
  fs.writeFileSync(path.join(dir, "src", "a.js"), "committed before the batch\n");
  g("commit", "-qam", "another task");
  fs.writeFileSync(path.join(dir, "src", "a.js"), "TASK-061's edit\n");
  snapshot(dir, "TASK-060", "TASK-061", "src/a.js");
  const line = run(dir).split("\n").find((l) => l.startsWith("TASK-062"));
  assert.match(line, /\[stale: src\/a\.js, in batch/, line);
});

test("in a batch, another session's commit after the base, snapshotted by an earlier member, is still an ordinary change", () => {
  const { dir, g } = gitFixture(batchBoard);
  g("update-ref", "refs/batch/TASK-060/base", "HEAD");
  fs.writeFileSync(path.join(dir, "src", "a.js"), "another session, after the base\n");
  g("commit", "-qam", "another session");
  snapshot(dir, "TASK-060", "TASK-061", "src/a.js");
  const line = run(dir).split("\n").find((l) => l.startsWith("TASK-062"));
  assert.match(line, /\[stale: src\/a\.js, in batch/, line);
});

// ---- the batch view (TASK-226) --------------------------------------------------------------
// While a batch runs, the session is mid-turn and cannot be asked where it is. `--batch <id>` reads
// it from disk: each member's card and snapshot ref, and when the tree was last written, so the
// user can tell moving from stuck (a slept machine shows as a gap in the times).

const MEMBERS = ["TASK-071", "TASK-072", "TASK-073", "TASK-074"];
const AT = (hm) => new Date(2026, 0, 2, ...hm.split(":").map(Number)); // a past day: shown with its date
const statusBoard = (states, batchStatus = "IN_PROGRESS") => () =>
  BCARD("TASK-070", MEMBERS, batchStatus) +
  MEMBERS.map((m, i) => card(m, `Member ${m}`, states[i], { summary: `What ${m} delivers.`,
    body: states[i] === "COMPLETED" ? "Done.\n**Completed:** 2026-01-03" : "Work." })).join("");
// A snapshot taken at a known time, so the view's times can be asserted.
const snapAt = (dir, task, hm, file) => {
  fs.writeFileSync(path.join(dir, file), `${task}'s edit\n`);
  execFileSync("bash", [BATCH_SH, "--project", dir, "snapshot", "TASK-070", task, file],
    { encoding: "utf8", env: { PATH: process.env.PATH, ...GIT_ID, GIT_COMMITTER_DATE: AT(hm).toISOString() } });
};
const rowOf = (out, id) => out.split("\n").find((l) => l.startsWith(id));

test("--batch: a running batch reads done, done, running since the previous snapshot, waiting", () => {
  const { dir } = gitFixture(statusBoard(["IN_PROGRESS", "IN_PROGRESS", "IN_PROGRESS", "TODO"]));
  snapAt(dir, "TASK-071", "13:20", "src/a.js");
  snapAt(dir, "TASK-072", "14:01", "src/b.js");
  const out = run(dir, ["--batch", "TASK-070"]);
  assert.match(out.split("\n")[0], /^batch TASK-070 — 2 of 4 done · last write in the tree /, out);
  assert.match(rowOf(out, "TASK-071"), /^TASK-071  done\s+snapshot 2026-01-02 13:20$/, out);
  assert.match(rowOf(out, "TASK-072"), /^TASK-072  done\s+snapshot 2026-01-02 14:01$/, out);
  assert.match(rowOf(out, "TASK-073"), /^TASK-073  running\s+since 2026-01-02 14:01 \(the previous snapshot\)$/, out);
  assert.match(rowOf(out, "TASK-074"), /^TASK-074  waiting$/, out);
  // A bare number names the same batch.
  assert.strictEqual(run(dir, ["--batch", "70"]), out);
});

test("--batch: a member in progress with a later member started reads stopped", () => {
  let { dir } = gitFixture(statusBoard(["IN_PROGRESS", "IN_PROGRESS", "IN_PROGRESS", "TODO"]));
  snapAt(dir, "TASK-072", "14:01", "src/b.js");
  let out = run(dir, ["--batch", "TASK-070"]);
  assert.match(rowOf(out, "TASK-071"), /^TASK-071  stopped$/, out);
  assert.match(rowOf(out, "TASK-072"), /^TASK-072  done/, out);
  assert.match(rowOf(out, "TASK-073"), /^TASK-073  running\s+since 2026-01-02 14:01/, out);
  // No snapshot anywhere yet: the later member's card alone shows it started.
  ({ dir } = gitFixture(statusBoard(["IN_PROGRESS", "IN_PROGRESS", "TODO", "TODO"])));
  out = run(dir, ["--batch", "TASK-070"]);
  assert.match(rowOf(out, "TASK-071"), /^TASK-071  stopped$/, out);
  assert.match(rowOf(out, "TASK-072"), /^TASK-072  running\s+since the batch began \(no snapshot yet\)$/, out);
  assert.match(out.split("\n")[0], /— 0 of 4 done/, out);
});

// TASK-227: a member that stopped says why on its card (`**Stopped:**`), so it reads stopped even
// with no later member started — the last member, or every later one skipped. Without that line,
// an in-progress member with nothing after it reads running: at a resume, the interrupted one.
const withStop = (board, id, reason) =>
  board.replace(new RegExp(`(^### ${id}:[\\s\\S]*?)(\\n\\*\\*Description:\\*\\*)`, "m"), `$1**Stopped:** ${reason}\n$2`);
test("--batch: a member with a stop reason on its card reads stopped, with the reason, though nothing after it started (TASK-227)", () => {
  const { dir } = gitFixture(() => withStop(statusBoard(["IN_PROGRESS", "IN_PROGRESS", "TODO", "TODO"])(), "TASK-072",
    "an after TASK-070 premise failed"));
  snapAt(dir, "TASK-071", "13:20", "src/a.js");
  const out = run(dir, ["--batch", "TASK-070"]);
  assert.match(rowOf(out, "TASK-072"), /^TASK-072  stopped\s+an after TASK-070 premise failed$/, out);
  assert.match(rowOf(out, "TASK-073"), /^TASK-073  waiting$/, out);
  assert.match(out.split("\n")[0], /— 1 of 4 done/, out);
  // The last member stopped: still stopped, never running.
  const last = gitFixture(() => withStop(statusBoard(["IN_PROGRESS", "IN_PROGRESS", "IN_PROGRESS", "IN_PROGRESS"])(), "TASK-074", "a human-only reviewer"));
  snapAt(last.dir, "TASK-071", "13:20", "src/a.js");
  snapAt(last.dir, "TASK-072", "13:40", "src/b.js");
  snapAt(last.dir, "TASK-073", "14:01", "src/c.js");
  assert.match(rowOf(run(last.dir, ["--batch", "TASK-070"]), "TASK-074"), /^TASK-074  stopped\s+a human-only reviewer$/);
});

test("--batch: after approve (cards COMPLETED, refs gone, the batch card archived) every member reads committed", () => {
  const all = ["COMPLETED", "COMPLETED", "COMPLETED", "COMPLETED"];
  const { dir } = gitFixture(() => statusBoard(all)().replace(/^### TASK-070[\s\S]*?(?=^### TASK-071)/m, ""));
  fs.writeFileSync(path.join(dir, "TASK_ARCHIVE.md"), "# Archive\n\n" + BCARD("TASK-070", MEMBERS, "COMPLETED"));
  const out = run(dir, ["--batch", "TASK-070"]);
  assert.match(out.split("\n")[0], /— 4 of 4 done · .* · batch card COMPLETED$/, out);
  for (const m of MEMBERS) assert.match(rowOf(out, m), new RegExp(`^${m}  committed  2026-01-03$`), out);
});

test("--batch: the last write is the newest changed file or the batch file; a gitignored file never counts", () => {
  const { dir, g } = gitFixture(statusBoard(["IN_PROGRESS", "TODO", "TODO", "TODO"]));
  fs.writeFileSync(path.join(dir, ".gitignore"), "*.log\n**/batches/TASK-*.md\n");
  g("add", ".gitignore"); g("commit", "-qm", "ignore");
  const touch = (f, hm, text = "x\n") => {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), text);
    fs.utimesSync(path.join(dir, f), AT(hm), AT(hm));
  };
  touch("TASK.md", "09:00", fs.readFileSync(path.join(dir, "TASK.md"), "utf8"));
  touch("src/a.js", "10:00");
  touch("src/b.js", "11:00");
  touch("debug.log", "12:00");
  const head = () => run(dir, ["--batch", "TASK-070"]).split("\n")[0];
  assert.match(head(), /last write in the tree .* ago \(2026-01-02 11:00\)$/);
  touch("batches/TASK-070.md", "11:30");
  assert.match(head(), /\(2026-01-02 11:30\)$/);
  // An untracked file in a new folder counts on its own, not as its folder.
  touch("src/new/c.js", "11:45");
  assert.match(head(), /\(2026-01-02 11:45\)$/);
});

test("--batch: an id with no card, or a card with no Batch:, is one line and exit 1", () => {
  const { dir } = gitFixture(statusBoard(["TODO", "TODO", "TODO", "TODO"]));
  for (const [id, why] of [["TASK-099", /no such card/], ["TASK-071", /not a batch card/]]) {
    let err;
    try { run(dir, ["--batch", id]); } catch (e) { err = e; }
    assert.ok(err, `${id} exited 0`);
    assert.strictEqual(err.status, 1);
    assert.strictEqual(String(err.stdout).trim().split("\n").length, 1, String(err.stdout));
    assert.match(String(err.stdout), why);
  }
});

test("--batch is an alternative to --requests and --focus: given with either, exit 2", () => {
  const { dir } = gitFixture(statusBoard(["TODO", "TODO", "TODO", "TODO"]));
  for (const other of [["--focus", "TASK-071"], ["--requests"]]) {
    let err;
    try { run(dir, ["--batch", "TASK-070", ...other]); } catch (e) { err = e; }
    assert.ok(err && err.status === 2, `--batch with ${other[0]} was accepted`);
    assert.match(String(err.stderr), /alternatives/);
  }
});

test("--batch writes nothing: the status, the refs and the index are as before", () => {
  const { dir, g } = gitFixture(statusBoard(["IN_PROGRESS", "TODO", "TODO", "TODO"]));
  snapAt(dir, "TASK-071", "13:20", "src/a.js");
  // A tracked file rewritten with the same content leaves the index's stat data stale, which a
  // plain `git status` would refresh by rewriting the index.
  fs.writeFileSync(path.join(dir, "src", "b.js"), "b\n");
  fs.utimesSync(path.join(dir, "src", "b.js"), AT("12:00"), AT("12:00"));
  const index = path.join(dir, ".git", "index");
  const before = [g("status", "--porcelain"), g("for-each-ref"), fs.readFileSync(index).toString("base64")];
  const mtime = fs.statSync(index).mtimeMs;
  run(dir, ["--batch", "TASK-070"]);
  assert.strictEqual(fs.statSync(index).mtimeMs, mtime, "the index was rewritten");
  assert.deepStrictEqual([g("status", "--porcelain"), g("for-each-ref"), fs.readFileSync(index).toString("base64")], before);
});

test("runs in a project whose root package.json declares ES modules (WFC-20261118-01)", () => {
  // Node takes a .js file's module type from the nearest package.json. A host root of
  // {"type":"module"} would make every CommonJS adapter die at its first require; the marker
  // in adapters/ (copied here with the folder, as scaffold and apply-updates copy it) pins it.
  const dir = fixture(BOARD);
  fs.writeFileSync(path.join(dir, "package.json"), '{ "type": "module" }\n');
  fs.cpSync(path.join(__dirname, ".."), path.join(dir, "adapters"), { recursive: true });
  const out = execFileSync(process.execPath, ["adapters/board/board-list.js", "--tasks", "TASK.md"], {
    cwd: dir, encoding: "utf8", env: { PATH: process.env.PATH },
  });
  assert.match(out.split("\n")[0], /^TASK\.md — \d+ open/, out);
});
