#!/usr/bin/env node
/**
 * board-list.js — the board in one line per open card, for a session to re-read cheaply.
 *
 * Other sessions finish, file and change cards while this one talks, so the board read at
 * start-up goes stale within the hour. Re-reading the whole TASK.md before every answer that
 * depends on it costs tens of thousands of tokens on a busy board; this listing costs one or
 * two thousand. Read it, then read in full only the cards the answer touches.
 * Canonical rule: WORKFLOW.md → Operating Modes (SPEC) and "Recommending what to do next".
 *
 * Usage:  node adapters/board/board-list.js [--tasks PATH] [--requests | --focus LIST | --batch ID]
 *   --tasks PATH  the board to list (default: ./TASK.md); its archive is TASK_ARCHIVE.md beside it
 *   --requests    print the requests view instead of the cards (below)
 *   --focus LIST  resolve a focus the user stated to cards, instead of the cards (below)
 *   --batch ID    how far a batch has got, instead of the cards (below)
 *
 * Prints a header (open count, and the next free id across the board AND its archive, for the
 * id race), then one line per TODO / IN_PROGRESS / BLOCKED card:
 *   <id>  <status>  <priority>  deps: <ids|none>  [parked] [review pending]  [plan: <row>]  <summary|title>
 * With a `## Plan` section (TASK-182) the cards come in plan order under its goal sections, then
 * any open card the plan lacks; without one, in board order. Closed and archived cards are never
 * listed. Last, one `!` line per place the plan and the board disagree: a card before one it
 * depends on, an open card not in the plan, a plan row that is not an open card, an open card
 * with no `Summary:`. A clean board prints no `!` line.
 * Each open card also shows its readiness (TASK-183): `[ready]` when SPEC stamped it
 * `**Ready:** <date> @ <commit>` and none of the files its work steps name changed since that
 * commit (uncommitted edits count, as does a named file created since then that git does not
 * track yet), `[stale: <files>]` when some did or the commit is unknown
 * (`stale (uncommitted edits)` when only the working tree changed: a session holds the file),
 * `[unstamped]` when it has no stamp. Shared ledgers a card only appends to never count.
 * In an open batch (TASK-201), a file the batch's earlier members changed, exactly as the latest
 * earlier snapshot holds it and changed by no commit since the stamp, reads
 * `stale (earlier members only): <files>`, or is added after an ordinary change as
 * `; earlier members: <files>`: the member re-checks only their diff.
 * A batch card (TASK-170) carries `**Batch:** TASK-a, TASK-b` and shows `batch: …`; each member of
 * an open batch shows `in batch TASK-x`, derived here (members carry no back-pointer). A card in
 * two open batches is a `!` line: two sessions would build it at once.
 *
 * --requests (TASK-186): whether a peer's request is done needs this side's cards AND the
 * RESPONSE in this side's outbox, so the view reads both. The outbox is INTERFACE.md beside the
 * board; its peers are every other <dir>/INTERFACE.md one level up. Two parts:
 *   asked of <code>:  each REQUEST or NOTICE a peer addressed to this side, with the cards whose
 *     `Source:` names it (board and archive) and their status, then one verdict: `answered (<id>)`
 *     when this side's RESPONSE names it, else `not carded` (`past the marker` when this side
 *     has not consumed it yet), `done, response not posted`, or `open` (a card not done). A NOTICE
 *     is answered on receipt, so it reads `notice — answered (<id>)` or `notice — not answered`
 *     (TASK-200). An outbox with no declared code says so here, since no peer can address it;
 *   asked by <code>:  each REQUEST this side wrote, per recipient: `answered by XX (<id>)`, or
 *     `waiting on XX` (`read` past its marker, `not read yet` before it).
 * A RESPONSE already moved to INTERFACE_ARCHIVE.md still counts. Outboxes are parsed by
 * adapters/consolidate/archive-outbox.js, never a second outbox parser.
 *
 * --focus LIST (TASK-192): the mechanical half of turning "focus on …" into `### Now:`. LIST is
 * comma-separated card ids (`12` or `TASK-012`) and peer codes (`FE`: the cards that peer's
 * requests produced). Prints `Focus — n cards, r ready, k need a readiness check`, then each open
 * card in dependency order (an open card they depend on comes along, `needed by <id>`), then the
 * peer's requests Delivery would still card (unanswered, no card), then a `!` line per item that
 * resolves to nothing (a closed or unknown id, this side's own code, a peer with nothing open,
 * any peer when this side's outbox declares no code) and
 * per dependency cycle. A theme ("the payment flow") is not resolved here: the session proposes those cards.
 *
 * --batch ID (TASK-226): a running batch's session is mid-turn and cannot be asked where it is.
 * This reads it from disk, for the user, from any terminal. ID is the batch card (`229` or
 * `TASK-229`), found on the board or in its archive. Prints `batch <id> — d of n done · last write
 * in the tree <age> ago (<time>)`, then one line per member in run order:
 *   committed  its card is COMPLETED (after approve), with its Completed: date
 *   done       its snapshot ref refs/batch/<id>/<member> exists, with the snapshot's time
 *   running    IN_PROGRESS, no snapshot, no stop reason, no later member started; since the
 *              previous snapshot. Whether a session still runs it is not on disk: when the batch's
 *              session has ended, this is the interrupted member a resume finishes first (TASK-227)
 *   stopped    IN_PROGRESS, no snapshot, and a `**Stopped:** <reason>` line on its card (the reason
 *              shown), or a later member has a snapshot or left TODO
 *   waiting    TODO
 * The last write is the newest modification time among the files `git status` reports (modified,
 * and untracked not ignored) and the batch file batches/<id>.md beside the board. No percentage
 * (members differ in size) and no stuck verdict: a gap in the times is the user's to read.
 * Writes nothing, not even git's index; exit 1 when ID is not a batch card.
 *
 * Parsing is the tracker sync's own (adapters/plane/sync-plane.js, require-safe): one parser
 * for TASK.md, never a second. Nothing here reads .env or talks to a tracker.
 */

"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { parseTasks, sourceTasks } = require(path.join(__dirname, "..", "plane", "sync-plane.js"));
const outbox = require(path.join(__dirname, "..", "consolidate", "archive-outbox.js"));

const OPEN = new Set(["TODO", "IN_PROGRESS", "BLOCKED"]);

// A parked card says so in capitals, in its title ("— PARKED, waiting on …") or at the start of
// a body line ("**PARKED 2026-11-11 …**"). The lower-case word is prose about parking, not a mark.
const isParked = (t) => /\bPARKED\b/.test(t.title) || /^\**PARKED\b/m.test(t.block);
const reviewPending = (t) => /^\*\*Review:\*\*\s*PENDING\b/m.test(t.block);

function nextId(tasks) {
  let max = 0;
  let width = 3;
  for (const t of tasks) {
    const digits = t.id.replace(/^TASK-/, "");
    const n = Number(digits);
    if (n > max) max = n;
    width = Math.max(width, digits.length);
  }
  return `TASK-${String(max + 1).padStart(width, "0")}`;
}

// The `## Plan` section: rows `N. TASK-XXX · <run as> · …` under `### <goal>` headings. Returns
// null when the board has none. The first id on a row is its card; the rest is the row's note.
function readPlan(tasksFile) {
  const lines = fs.readFileSync(tasksFile, "utf8").split("\n");
  const start = lines.findIndex((l) => /^##\s+Plan\s*$/.test(l));
  if (start < 0) return null;
  const items = [];
  for (let i = start + 1; i < lines.length && !/^##\s/.test(lines[i]); i++) {
    const head = lines[i].match(/^###\s+(.+?)\s*$/);
    if (head) items.push({ section: head[1] });
    const row = lines[i].match(/^\s*\d+\.\s+.*?(TASK-\d+)\s*(.*)$/);
    if (row) items.push({ id: row[1], note: row[2].replace(/^[·\s]+/, "").trim() });
  }
  return items;
}

// Readiness (TASK-183). The files a card names are the path-shaped code spans in its work steps;
// a span elsewhere in the card (a reference, an example) is not something it edits.
// Shared ledgers change with every task and a card only appends to them, so they never make it stale.
const LEDGERS = new Set(["TASK.md", "TASK_ARCHIVE.md", "INTERFACE.md", "INTERFACE_ARCHIVE.md", "SESSION_LOG.md", "CHANGELOG.md", "WORKFLOW_CHANGELOG.md"]);
function gitIn(root, args) {
  return execFileSync("git", ["-C", root, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
}
function repoRoot(dir) {
  try { return gitIn(dir, ["rev-parse", "--show-toplevel"]).trim(); } catch { return null; }
}
function namedFiles(block) {
  const m = block.match(/^\*\*(?:Files and ordered work steps|Ordered work steps|Files):\*\*([\s\S]*?)(?=^\*\*[A-Z][^*\n]*:\*\*|(?![\s\S]))/m);
  if (!m) return [];
  const out = new Set();
  for (const [, tok] of m[1].matchAll(/`([^`\s]+)`/g)) {
    if (!/\/|\.[A-Za-z0-9]+$/.test(tok) || /[<>*{}$()]/.test(tok) || tok.startsWith("-")) continue;
    const p = tok.replace(/^\.\//, "").replace(/\/+$/, "");
    if (!LEDGERS.has(path.basename(p))) out.add(p);
  }
  return [...out];
}
function readiness(t, root) {
  const m = t.block.match(/^\*\*Ready:\*\*\s*\S+\s*@\s*([0-9a-f]{4,40})\b/m);
  if (!m) return "unstamped";
  if (!root) return "unchecked: not a git checkout";
  const sha = m[1];
  try { gitIn(root, ["cat-file", "-e", `${sha}^{commit}`]); } catch { return `stale: unknown commit ${sha}`; }
  const atStamp = (f) => { try { gitIn(root, ["cat-file", "-e", `${sha}:${f}`]); return true; } catch { return false; } };
  const files = namedFiles(t.block).filter((f) => atStamp(f) || fs.existsSync(path.join(root, f)));
  if (!files.length) return "ready";
  const lines = (args) => gitIn(root, args).split("\n").filter(Boolean);
  const names = (args) => lines(["diff", "--name-only", ...args]);
  // `git diff` never lists an untracked file, so a named file absent at the stamp and created since,
  // not yet added (by an earlier batch member, or another session), would read as unchanged (TASK-206).
  const absent = files.filter((f) => !atStamp(f));
  const created = absent.length ? lines(["ls-files", "--others", "--exclude-standard", "--", ...absent]) : [];
  const changed = [...names([sha, "--", ...files]), ...created];
  if (!changed.length) return "ready";
  // In a batch, earlier members leave their edits in the working tree (TASK-201). A file the
  // batch's latest earlier snapshot holds exactly, and that no commit changed since the stamp,
  // was changed by those members only: named apart, so the member re-checks
  // just their diff. An edit on top of that snapshot is anyone's, and stays an ordinary change.
  const prev = earlierSnapshot(t, root);
  let earlier = [];
  if (prev) {
    // Changed since the snapshot, before the batch began, or committed after it began: none of
    // those are the earlier members' edits. Members commit only at the batch's approve, and each
    // member's ref is deleted with its commit, so its files then read as an ordinary change.
    const tracked = changed.filter((f) => !created.includes(f));
    // An untracked file is compared by content: `git diff <snapshot>` would call it deleted, since
    // the index does not hold it.
    const blob = (rev) => { try { return gitIn(root, ["rev-parse", "-q", "--verify", rev]).trim(); } catch { return null; } };
    const unlikeSnap = created.filter((f) => blob(`${prev.snap}:${f}`) !== gitIn(root, ["hash-object", "--", f]).trim());
    // An empty pathspec would diff every file, so the tracked comparisons run only when one is left.
    const diffs = tracked.length ? [[prev.snap], [sha, prev.base], [prev.base, "HEAD"]].flatMap((r) => names([...r, "--", ...tracked])) : [];
    const moved = new Set([...diffs, ...unlikeSnap]);
    earlier = changed.filter((f) => !moved.has(f));
  }
  const rest = changed.filter((f) => !earlier.includes(f));
  if (!rest.length) return `stale (earlier members only): ${earlier.join(", ")}`;
  const also = earlier.length ? `; earlier members: ${earlier.join(", ")}` : "";
  // Changed only in the working tree means another session is editing the file now (TASK-191):
  // SPEC waits for that card to land rather than re-checking a moving target.
  const committed = names([sha, "HEAD", "--", ...rest]);
  return (committed.length ? `stale: ${rest.join(", ")}` : `stale (uncommitted edits): ${rest.join(", ")}`) + also;
}
// The snapshot (adapters/batch/batch.sh) of the latest member before this one, in the open batch
// holding it, with the batch's base; null outside a batch or before any earlier member snapshotted.
// A member that stopped has no snapshot, so the one before it counts.
function earlierSnapshot(t, root) {
  const ref = (r) => { try { return gitIn(root, ["rev-parse", "--verify", "-q", `${r}^{commit}`]).trim(); } catch { return null; } };
  for (const b of HELD_BY.get(t.id) || []) {
    const members = BATCH_MEMBERS.get(b) || [];
    const base = ref(`refs/batch/${b}/base`);
    if (!base) continue;
    for (let i = members.indexOf(t.id) - 1; i >= 0; i--) {
      const snap = ref(`refs/batch/${b}/${members[i]}`);
      if (snap) return { snap, base };
    }
  }
  return null;
}

// A batch card's members, in run order; [] for any other card.
const membersOf = (t) => {
  const m = t.block.match(/^\*\*Batch:\*\*(.*)$/m);
  return m ? [...new Set(m[1].match(/TASK-\d+/g) || [])] : [];
};
let ROOT = null;
let HELD_BY = new Map(); // member id → the open batch cards that list it
const BATCH_MEMBERS = new Map(); // open batch card id → its members in run order
function holdBatches(open) {
  for (const b of open) {
    const members = membersOf(b);
    if (members.length) BATCH_MEMBERS.set(b.id, members);
    for (const m of members) HELD_BY.set(m, [...(HELD_BY.get(m) || []), b.id]);
  }
}
function line(t, note, extra = []) {
  const members = membersOf(t);
  const holders = HELD_BY.get(t.id) || [];
  const flags = [
    isParked(t) && "parked", reviewPending(t) && "review pending", readiness(t, ROOT),
    members.length && `batch: ${members.join(", ")}`, holders.length && `in batch ${holders.join(", ")}`, ...extra,
  ].filter(Boolean);
  const deps = t.dependsOn.length ? t.dependsOn.join(", ") : "none";
  const summary = (t.block.match(/^\*\*Summary:\*\*\s*(.+?)\s*$/m) || [])[1];
  return [
    t.id, t.status, t.priority, `deps: ${deps}`,
    ...(flags.length ? [`[${flags.join(", ")}]`] : []),
    ...(note !== undefined ? [`plan: ${note || "—"}`] : []),
    summary || t.title,
  ].join("  ");
}

// The outboxes as this side sees them (TASK-186), read from disk at this moment: { why } when
// there are none to read, else this side's box, its peers', every RESPONSE by the request it
// answers, and each REQUEST or NOTICE a peer addressed here with the cards it produced and a verdict.
function readRequests(tasksFile) {
  const sideDir = path.dirname(tasksFile);
  const side = path.basename(sideDir);
  if (!fs.existsSync(path.join(sideDir, "INTERFACE.md")))
    return { why: `no outbox beside ${path.basename(tasksFile)} (no ${side}/INTERFACE.md): nothing to list` };
  const boxes = outbox.loadOutboxes(path.dirname(sideDir));
  const me = boxes.find((b) => b.dir === side);
  if (!me) return { why: `${side}/INTERFACE.md is not one level below a project root: no peers to read` };
  const { field, idsIn, codesIn, idKey, entriesOf } = outbox;
  // Every RESPONSE in the project, outboxes and archives: request id → [{ code, id }].
  const answers = new Map();
  for (const b of boxes) {
    const af = path.join(path.dirname(b.file), "INTERFACE_ARCHIVE.md");
    const archived = fs.existsSync(af) ? entriesOf(fs.readFileSync(af, "utf8").split("\n")) : [];
    for (const e of [...b.entries, ...archived]) {
      if (e.kind !== "RESPONSE") continue;
      for (const id of idsIn(field(e.text, "Re"))) answers.set(id, [...(answers.get(id) || []), { code: b.code, id: e.id }]);
    }
  }
  const title = (e) => e.text.split("\n")[0].replace(/^###\s+\S+\s*/, "").replace(/^—\s*(REQUEST|RESPONSE|NOTICE)\s*—\s*/, "");
  const cards = sourceTasks(tasksFile);
  const consumed = (reader, writerDir, id) => {
    const mark = reader && reader.markers[writerDir];
    return Boolean(mark) && idKey(mark) >= idKey(id);
  };
  // An outbox with no declared code cannot be addressed: `asked of` says so rather than `none`.
  const code = me.code;
  const askedOf = [];
  for (const b of boxes) {
    if (b === me) continue;
    for (const e of b.entries) {
      if (!["REQUEST", "NOTICE"].includes(e.kind) || !codesIn(field(e.text, "To")).includes(code)) continue;
      const made = cards.filter((t) => idsIn((t.block.match(/^\*\*Source:\*\*(.*)$/m) || [])[1] || "").includes(e.id));
      const reply = (answers.get(e.id) || []).find((a) => a.code === code);
      const past = !consumed(me, b.dir, e.id);
      let verdict;
      // A NOTICE is answered on receipt, with the cards it produced: it is never `not carded` or `open`.
      if (e.kind === "NOTICE") verdict = reply ? `notice — answered (${reply.id})` : "notice — not answered";
      else if (reply) verdict = `answered (${reply.id})`;
      else if (!made.length) verdict = past ? "not carded (past the marker)" : "not carded";
      else if (made.every((t) => t.status === "COMPLETED")) verdict = "done, response not posted";
      else verdict = "open";
      const carded = made.length ? `carded ${made.map((t) => `${t.id} ${t.status}`).join(", ")}` : "";
      askedOf.push({ from: b.code || b.dir, kind: e.kind, made, answered: Boolean(reply), verdict, text: [e.id, e.kind, `from ${b.code || b.dir}`, carded, verdict, title(e)].filter(Boolean).join("  ") });
    }
  }
  return { side, code, me, boxes, answers, askedOf, consumed, title };
}

// Without its own code a side cannot be addressed, so "nothing asked" would be the wrong answer
// in both views (TASK-200, TASK-210).
const noCode = (side) => `no code declared in ${side}/INTERFACE.md: peers address a side by its code, so none can ask this one`;

// The requests view (TASK-186): see the header.
function requests(tasksFile) {
  const r = readRequests(tasksFile);
  if (r.why) { console.log(`Requests — ${r.why}.`); return; }
  const { side, code, me, boxes, answers, askedOf, consumed, title } = r;
  const { field, codesIn } = outbox;
  const label = code || side;
  console.log(`Requests — ${side}${code ? ` (${code})` : ""}`);

  console.log(`— asked of ${label}`);
  for (const a of askedOf) console.log(a.text);
  if (!code) console.log(noCode(side));
  else if (!askedOf.length) console.log("none");

  console.log(`— asked by ${label}`);
  const asked = me.entries.filter((e) => e.kind === "REQUEST");
  for (const e of asked) {
    const parts = codesIn(field(e.text, "To")).filter((c) => c !== code).map((c) => {
      const peer = boxes.find((b) => b.code === c);
      const reply = (answers.get(e.id) || []).find((a) => a.code === c);
      if (reply) return `answered by ${c} (${reply.id})`;
      if (!peer) return `waiting on ${c} (no outbox declares ${c})`;
      return `waiting on ${c} (${consumed(peer, me.dir, e.id) ? "read" : "not read yet"})`;
    });
    const status = field(e.text, "Status").split(/\s/)[0];
    console.log([e.id, e.kind, ...parts, status && !/^NEW$/i.test(status) && `status ${status}`, title(e)].filter(Boolean).join("  "));
  }
  if (!asked.length) console.log("none");
}

// The focus view (TASK-192): see the header.
function focus(tasksFile, list) {
  const open = parseTasks(tasksFile).filter((t) => OPEN.has(t.status));
  const byId = new Map(open.map((t) => [t.id, t]));
  const byNumber = new Map(open.map((t) => [Number(t.id.replace(/^TASK-/, "")), t]));
  holdBatches(open);
  const wanted = [];
  const uncarded = [];
  const problems = [];
  let reqs = null;
  for (const item of list.split(",").map((x) => x.trim()).filter(Boolean)) {
    if (/^(TASK-)?\d+$/i.test(item)) {
      const t = byNumber.get(Number(item.replace(/^TASK-/i, "")));
      if (t) wanted.push(t.id);
      else problems.push(`${/^\d+$/.test(item) ? `TASK-${item.padStart(3, "0")}` : item.toUpperCase()} is not an open card`);
    } else if (/^[A-Za-z][A-Za-z0-9]*$/.test(item) && (reqs = reqs || readRequests(tasksFile)) &&
               (/^[A-Z][A-Z0-9]*$/.test(item) || (!reqs.why && reqs.boxes.some((b) => b.code === item.toUpperCase())))) {
      // A peer's code, any case: the open cards its requests produced, and its requests to card.
      const code = item.toUpperCase();
      if (reqs.why) { problems.push(`${code}: ${reqs.why}`); continue; }
      if (!reqs.code) { problems.push(`${code}: ${noCode(reqs.side)}`); continue; }
      if (code === reqs.code) { problems.push(`${code} is this side's own code: name a peer's`); continue; }
      if (!reqs.boxes.some((b) => b.code === code)) { problems.push(`${code} is not a peer's code (no outbox declares it)`); continue; }
      let found = 0;
      for (const a of reqs.askedOf.filter((x) => x.from === code)) {
        for (const t of a.made) if (byId.has(t.id)) { wanted.push(t.id); found++; }
        // Only what Delivery would card: an unanswered REQUEST (or a product NOTICE) with no card.
        // A request answered without a card was declined or routed; a peer's NOTICE is informational.
        if (!a.made.length && !a.answered && (a.kind === "REQUEST" || code === "PD")) { uncarded.push(a.text); found++; }
      }
      if (!found) problems.push(`${code}: its requests to this side produced no open card and none waits to be carded (see --requests)`);
    } else problems.push(`${item} is not a card id or a peer's code: a theme is resolved by the session, which proposes the cards`);
  }
  // Dependency order: each card after the open cards it depends on, otherwise in the order named.
  // An open dependency the user did not name comes along, since `### Now` placed above it would
  // put a card before one it depends on (the plan check's own rule).
  const named = new Set(wanted);
  const order = [];
  const neededBy = new Map();
  const seen = new Set();
  const visiting = new Set();
  const visit = (id, by) => {
    if (visiting.has(id)) { problems.push(`dependency cycle through ${id}: no order puts each card after its dependencies`); return; }
    if (seen.has(id)) return;
    seen.add(id);
    visiting.add(id);
    if (!named.has(id) && by) neededBy.set(id, by);
    for (const d of byId.get(id).dependsOn) if (byId.has(d)) visit(d, id);
    visiting.delete(id);
    order.push(id);
  };
  for (const id of wanted) visit(id, null);
  ROOT = repoRoot(path.dirname(tasksFile));
  const ready = order.filter((id) => readiness(byId.get(id), ROOT) === "ready").length;
  const check = order.length - ready;
  const parts = [`${order.length} card${order.length === 1 ? "" : "s"}`, `${ready} ready`,
    `${check} need${check === 1 ? "s" : ""} a readiness check`];
  if (uncarded.length) parts.push(`${uncarded.length} request${uncarded.length === 1 ? "" : "s"} not carded (card first)`);
  console.log(`Focus — ${parts.join(", ")}`);
  for (const id of order) console.log(line(byId.get(id), undefined, neededBy.has(id) ? [`needed by ${neededBy.get(id)}`] : []));
  for (const u of uncarded) console.log(u);
  for (const p of problems) console.log(`! ${p}`);
}

// The batch view (TASK-226): see the header. A member's state comes from its card and its snapshot
// ref, the same facts the coordinator checks, so the user reads where a running batch is without
// asking the session, which cannot be asked mid-turn.
function batchStatus(tasksFile, wanted) {
  const id = /^\d+$/.test(wanted) ? `TASK-${wanted.padStart(3, "0")}` : wanted.toUpperCase();
  // Board and archive: a finished batch's cards may already be archived.
  const cards = new Map(sourceTasks(tasksFile).map((t) => [t.id, t]));
  const card = cards.get(id);
  const members = card ? membersOf(card) : [];
  if (!members.length) {
    console.log(`batch ${id}: ${card ? "not a batch card (no Batch: field)" : "no such card"} in ${path.basename(tasksFile)} or its archive`);
    process.exitCode = 1;
    return;
  }
  const root = repoRoot(path.dirname(tasksFile));
  // Snapshot refs and their commit times. `base` and `tip` are batch.sh's own refs, never a member's;
  // members are looked up by name, so neither is read as one.
  const snaps = new Map();
  if (root) {
    let refs = "";
    try { refs = gitIn(root, ["for-each-ref", "--format=%(refname) %(committerdate:unix)", `refs/batch/${id}/`]); } catch { /* none */ }
    for (const l of refs.split("\n").filter(Boolean)) {
      const [ref, unix] = l.split(" ");
      snaps.set(ref.slice(`refs/batch/${id}/`.length), Number(unix) * 1000);
    }
  }
  const status = (m) => (cards.get(m) || {}).status;
  // A later member has started once it has a snapshot or its card left TODO: then an earlier one
  // still IN_PROGRESS with no snapshot was skipped by the stop rule, not still running.
  const started = (m) => snaps.has(m) || ["IN_PROGRESS", "COMPLETED"].includes(status(m));
  const rows = [];
  let done = 0;
  let lastSnap = null;
  members.forEach((m, i) => {
    const t = cards.get(m);
    let state;
    let note = "";
    if (!t) state = "no card";
    else if (t.status === "COMPLETED") {
      state = "committed";
      const date = (t.block.match(/^\*\*Completed:\*\*\s*(\S+)/m) || [])[1];
      if (date) note = date;
    } else if (snaps.has(m)) state = "done", note = `snapshot ${clock(snaps.get(m))}`;
    else if (t.status === "IN_PROGRESS") {
      // A stopped member writes `**Stopped:** <reason>` on its card (TASK-227): that alone tells it
      // from the member a session was building, even with nothing started after it. A later member
      // started, with no reason on the card, is still a stop (a batch run before that line existed).
      const reason = (t.block.match(/^\*\*Stopped:\*\*[ \t]*(.*?)\s*$/m) || [])[1];
      if (reason !== undefined) state = "stopped", note = reason;
      else if (members.slice(i + 1).some(started)) state = "stopped";
      else {
        state = "running";
        // The previous snapshot is the only start time on disk: the base ref holds HEAD's own commit
        // time, which can be days old, and does not exist before the first snapshot.
        note = lastSnap ? `since ${clock(lastSnap)} (the previous snapshot)` : "since the batch began (no snapshot yet)";
      }
    } else state = t.status === "TODO" ? "waiting" : t.status.toLowerCase();
    if (state === "done" || state === "committed") done++;
    if (snaps.has(m)) lastSnap = snaps.get(m);
    rows.push(`${m}  ${state.padEnd(9)}  ${note}`.trimEnd());
  });
  const last = root ? lastWrite(root, path.join(path.dirname(tasksFile), "batches", `${id}.md`)) : null;
  const write = last ? `last write in the tree ${ago(last)} (${clock(last)})` : "no uncommitted write in the tree";
  const closed = OPEN.has(card.status) ? "" : ` · batch card ${card.status}`;
  console.log(`batch ${id} — ${done} of ${members.length} done · ${write}${closed}`);
  for (const r of rows) console.log(r);
}

// The newest modification time among the files git reports as changed (modified, added, renamed,
// untracked and not ignored) and the batch file, which git ignores. Read-only: `--no-optional-locks`
// keeps `git status` from refreshing the index, and times come from fs.statSync, never `stat`,
// whose flags differ on macOS.
function lastWrite(root, batchFile) {
  let out = "";
  try { out = gitIn(root, ["--no-optional-locks", "status", "--porcelain", "-z", "--untracked-files=all"]); } catch { return null; }
  const files = [];
  const parts = out.split("\0");
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    files.push(path.join(root, parts[i].slice(3)));
    if (/^[RC]/.test(parts[i])) i++; // -z puts a rename's old path next; it no longer exists
  }
  let newest = null;
  for (const f of [...files, batchFile]) {
    try { const t = fs.statSync(f).mtimeMs; if (newest === null || t > newest) newest = t; } catch { /* deleted */ }
  }
  return newest;
}
const pad2 = (n) => String(n).padStart(2, "0");
// Local time; the date too when it is not today, so a batch left overnight reads right.
function clock(ms) {
  const d = new Date(ms);
  const now = new Date();
  const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return d.toDateString() === now.toDateString() ? hm : `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${hm}`;
}
function ago(ms) {
  const min = Math.floor((Date.now() - ms) / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ${min % 60} min ago`;
  return `${Math.floor(h / 24)} d ${h % 24} h ago`;
}

function main(argv) {
  let tasksFile = "TASK.md";
  let wantRequests = false;
  let focusList = null;
  let batchId = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--tasks" && argv[i + 1]) tasksFile = argv[++i];
    else if (argv[i] === "--requests") wantRequests = true;
    else if (argv[i] === "--focus") {
      if (!argv[i + 1] || !argv[i + 1].replace(/[\s,]/g, "")) { console.error("board-list: --focus needs a list: ids and peer codes, comma-separated"); process.exit(2); }
      focusList = argv[++i];
    }
    else if (argv[i] === "--batch") {
      if (!argv[i + 1] || !argv[i + 1].trim()) { console.error("board-list: --batch needs a batch card's id"); process.exit(2); }
      batchId = argv[++i].trim();
    }
    else if (argv[i] === "-h" || argv[i] === "--help") {
      console.log("usage: node adapters/board/board-list.js [--tasks PATH] [--requests | --focus LIST | --batch ID]");
      return;
    } else {
      console.error(`board-list: unknown argument: ${argv[i]}`);
      process.exit(2);
    }
  }
  tasksFile = path.resolve(tasksFile);
  if (!fs.existsSync(tasksFile)) {
    console.error(`board-list: no board at ${tasksFile}`);
    process.exit(2);
  }
  if ([wantRequests, focusList !== null, batchId !== null].filter(Boolean).length > 1) {
    console.error("board-list: --requests, --focus and --batch are alternatives: give one"); process.exit(2);
  }
  if (batchId !== null) return batchStatus(tasksFile, batchId);
  if (wantRequests) return requests(tasksFile);
  if (focusList !== null) return focus(tasksFile, focusList);
  const open = parseTasks(tasksFile).filter((t) => OPEN.has(t.status));
  ROOT = repoRoot(path.dirname(tasksFile));
  holdBatches(open);
  const byId = new Map(open.map((t) => [t.id, t]));
  const count = (s) => open.filter((t) => t.status === s).length;
  const parked = open.filter(isParked).length;
  console.log(
    `${path.basename(tasksFile)} — ${open.length} open (${count("IN_PROGRESS")} in progress, ` +
      `${count("BLOCKED")} blocked, ${count("TODO")} to do; ${parked} parked) · next id: ${nextId(sourceTasks(tasksFile))}`
  );

  const plan = readPlan(tasksFile);
  const problems = [];
  if (!plan) {
    for (const t of open) console.log(line(t));
    problems.push("no ## Plan section: what's next has no stored order to read");
  } else {
    const pos = new Map();
    for (const item of plan) {
      if (item.section) { console.log(`— ${item.section}`); continue; }
      if (pos.has(item.id)) { problems.push(`${item.id} is in the plan twice`); continue; }
      pos.set(item.id, pos.size);
      const t = byId.get(item.id);
      if (t) console.log(line(t, item.note));
      else problems.push(`${item.id} is in the plan but is not an open card`);
    }
    const missing = open.filter((t) => !pos.has(t.id));
    if (missing.length) console.log("— not in the plan");
    for (const t of missing) {
      console.log(line(t));
      problems.push(`${t.id} is open but not in the plan`);
    }
    for (const t of open) {
      for (const d of t.dependsOn) {
        if (pos.has(t.id) && pos.has(d) && byId.has(d) && pos.get(d) > pos.get(t.id))
          problems.push(`${t.id} is placed before ${d}, which it depends on`);
      }
    }
  }
  for (const t of open) if (!/^\*\*Summary:\*\*\s*\S/m.test(t.block)) problems.push(`${t.id} has no Summary:`);
  for (const [m, holders] of HELD_BY) if (holders.length > 1) problems.push(`${m} is in two open batches: ${holders.join(", ")}`);
  for (const p of problems) console.log(`! ${p}`);
}

main(process.argv.slice(2));
