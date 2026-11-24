# Board listing — `board-list.js`


**One line per open card, so a session can re-read the board before every answer that depends on it** without re-reading the whole `TASK.md`. Other sessions finish, file and change cards while this one talks; a recommendation built on the board read at start-up sends a session to a card that is taken, done or changed. The rule is the spine's: [`WORKFLOW.md`](../../WORKFLOW.md) → Operating Modes (SPEC) and *Recommending what to do next*.

```bash
# from the project root; --tasks names the side's board
node adapters/board/board-list.js --tasks backend/TASK.md
node adapters/board/board-list.js --tasks backend/TASK.md --requests     # the requests view
node adapters/board/board-list.js --tasks backend/TASK.md --focus 15,FE  # resolve a stated focus
node adapters/board/board-list.js --tasks backend/TASK.md --batch 223    # how far a batch has got
```

```
TASK.md — 18 open (1 in progress, 0 blocked, 17 to do; 6 parked) · next id: TASK-184
— Now: the planning loop — done when what's next reads this plan
TASK-182  IN_PROGRESS  High  deps: TASK-175  plan: BUILD · running  What's next reads a stored, ordered plan …
TASK-172  TODO  High  deps: none  plan: BUILD · after TASK-182  The what's-next table gains a plain column …
— Later
TASK-127  TODO  Low  deps: none  [parked]  plan: parked  A design note for projects spread over many …
! TASK-176 is open but not in the plan
```

- **Open only:** `TODO`, `IN_PROGRESS`, `BLOCKED`. Closed and archived cards are never listed.
- **In plan order** where the board has a `## Plan` (TASK-182): its goal sections (`### Now: <goal>`, …) as `—` lines, each card with its plan row's note, then any open card the plan lacks. Without a plan, board order. Each card is named by its `**Summary:**`, its title where it has none.
- **`!` lines say where the plan and the board disagree:** a card placed before one it depends on, an open card not in the plan, a plan row that is not an open card (closed, archived or unknown), a row listed twice, an open card with no `Summary:`, or no plan at all. A clean board prints none, so a `!` line is always worth reading.
- **Readiness** (TASK-183): `ready` when SPEC stamped the card `**Ready:** <date> @ <commit>` and no file its work steps name has changed since that commit (uncommitted edits count, as does a named file created since then that git does not track yet: TASK-206); `stale: <files>` when some did, or the commit is unknown — `stale (uncommitted edits): <files>` when the change is only in the working tree, which means a session is editing the file now (TASK-191); `unstamped` otherwise. **Inside an open batch** (TASK-201), a file the batch's earlier members changed — exactly as the latest earlier member's snapshot (`refs/batch/<batch>/<member>`, from [`../batch/`](../batch/README.md)) holds it, and changed by no commit since the stamp — reads `stale (earlier members only): <files>`, or follows an ordinary change as `; earlier members: <files>`: the member re-checks only what those members changed, and an edit on top of their snapshot is still named as anyone's. The files are the path-shaped code spans under *Files and ordered work steps*; shared ledgers a card only appends to (`TASK.md`, `CHANGELOG.md`, an outbox, a session log) never count. Paths are read from the repository root.
- **Flags:** `parked` when the card says **PARKED** in capitals, in its title or at the start of a body line (the lower-case word is prose, not a mark); `review pending` when its `Review:` reads `PENDING`.
- **Next id:** the highest id across the board **and** `TASK_ARCHIVE.md` beside it, plus one. Re-run it right before writing a new card: the id is a [read-then-write race](../../WORKFLOW.md#task-synchronization-protocol).
- **`--requests`** (TASK-186) prints the cross-side requests instead of the cards, for *"are we done with frontend's request?"* or *"what did infra ask us?"*. It reads this side's `INTERFACE.md` (beside the board) and every peer's, plus their `INTERFACE_ARCHIVE.md` for answers already moved:
  ```
  Requests — backend (BE)
  — asked of BE
  FE-INT-20261110-02  REQUEST  from FE  not carded (past the marker)  Add a sort order
  FE-INT-20261110-01  REQUEST  from FE  carded TASK-012 COMPLETED  done, response not posted  Add a filter
  FE-INT-20261108-01  REQUEST  from FE  carded TASK-011 COMPLETED  answered (BE-INT-20261110-01)  Export as CSV
  — asked by BE
  BE-INT-20261109-02  REQUEST  waiting on FE (not read yet)  Show the new field
  BE-INT-20261109-01  REQUEST  answered by FE (FE-INT-20261110-03)  Use the paged list
  ```
  *Asked of* lists each `REQUEST` or `NOTICE` a peer addressed to this side, with the cards whose `Source:` names it (board and archive) and one verdict: `answered (<id>)` once this side's `RESPONSE` names it; `not carded` (`past the marker` when not yet consumed); `done, response not posted` (post it: the requester is waiting for *done*); or `open`. A `NOTICE` is answered on receipt, so it reads `notice — answered (<id>)` or `notice — not answered`, never a request's verdict. An outbox that declares no code prints `no code declared in <side>/INTERFACE.md` here, not `none`: no peer can address it. *Asked by* lists each `REQUEST` this side wrote, per recipient: `answered by XX (<id>)`, or `waiting on XX` (`read`, or `not read yet` by its marker). `--requests` and `--focus` are alternatives: given both, it exits 2. Outboxes are parsed by [`../consolidate/archive-outbox.js`](../consolidate/archive-outbox.js), the script that archives them: one reader of an outbox.
- **`--focus <list>`** (TASK-192) resolves a focus the user stated (*"focus on 15 and frontend's requests"*) before the session writes it as `### Now:` ([the rule](../../WORKFLOW.md#task-synchronization-protocol)). The list is card ids (`12` or `TASK-012`) and peer codes (`FE`: the open cards that peer's requests produced), comma-separated. It prints the count the session confirms with the user, the cards in dependency order (an open card they depend on comes along, marked `needed by`, so the new section never sits above one it depends on), the peer's unanswered requests not carded yet (card them first, as Delivery does: an unanswered request, or an unanswered notice from product, with no card; a request answered without a card, or another peer's notice, is not one), and a `!` line per item that resolves to nothing (a closed or unknown id, this side's own code, a peer with nothing open, any peer when this side's outbox declares no code) or a dependency cycle. Codes may be given in either case:
  ```
  Focus — 3 cards, 1 ready, 2 need a readiness check, 1 request not carded (card first)
  TASK-014  TODO  High  deps: none  [ready, needed by TASK-015]  Store the sort order
  TASK-015  TODO  High  deps: TASK-014  [unstamped]  Sort the list
  TASK-012  IN_PROGRESS  High  deps: none  [stale: src/list.js]  Add a filter
  FE-INT-20261110-02  REQUEST  from FE  not carded (past the marker)  Add a sort order
  ! TASK-099 is not an open card
  ```
  A theme (*"the payment flow"*) is not resolved here: the session proposes those cards itself.
- **`--batch <id>`** (TASK-226) shows how far a batch has got, for the user to read from any terminal while the batch's session is busy (it cannot be asked mid-turn). Run it from the project root; `<id>` is the batch card (`223` or `TASK-223`), on the board or in its archive:
  ```
  batch TASK-223 — 2 of 4 done · last write in the tree 3 min ago (15:20)
  TASK-219  done       snapshot 13:20
  TASK-220  done       snapshot 14:01
  TASK-221  running    since 14:01 (the previous snapshot)
  TASK-222  waiting
  ```
  Each member, in run order, is **`committed`** (its card is `COMPLETED`, after *approve*), **`done`** (its snapshot `refs/batch/<id>/<member>` exists, from [`../batch/`](../batch/README.md)), **`running`** (`IN_PROGRESS`, no snapshot, no stop reason, no later member started; *since* the previous snapshot — once the batch's session has ended, this is the interrupted member a resume finishes first: TASK-227), **`stopped`** (`IN_PROGRESS`, no snapshot, and a `**Stopped:** <reason>` line on its card, the reason shown — or, with no such line, a later member has started: the stop rule skipped past it) or **`waiting`** (`TODO`). The last write is the newest modification time among the files `git status` reports (modified, and untracked not ignored) and the batch file `batches/<id>.md`: any session's edits count, not only the batch's, and in client-repo mode the workflow docs `.git/info/exclude` hides do not. Times are local; another day's carry their date. There is **no percentage** (members differ in size, so *2 of 4* says nothing about time left) and **no stuck verdict**: a long member and a stuck one look alike, so the gap is yours to read — a machine that slept shows as one. It writes nothing, not even git's index, and exits 1 when `<id>` is not a batch card. `--batch`, `--requests` and `--focus` are alternatives.
- **Then read in full only the cards the answer touches.** On a busy board the listing is one or two thousand tokens; the whole file can be tens of thousands.

**One parser for cards:** it requires the tracker sync's own (`adapters/plane/sync-plane.js`, which is require-safe), so the listing and the mirror can never read a card differently. The `## Plan` section is read here alone: the sync never reads it (a test holds that), so there is no second reader to drift from. It reads no `.env` and needs no tracker. Node 18+, no dependencies.

**`adapters/package.json` pins every `.js` adapter to CommonJS** (WFC-20261118-01): Node takes a `.js` file's module type from the nearest `package.json`, so in a project whose root sets `"type": "module"` the adapters would otherwise die at their first `require`. Never delete it there. It has no `name`: an npm workspaces glob of `*` still installs cleanly over it (npm 11, checked).

**Tests:** `node --test adapters/board/board-list.test.js`.
