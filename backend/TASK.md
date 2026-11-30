# review-record Backend — Task Tracker


## Canonical Task Format

**The format and its rules:** [`../WORKFLOW.md` → Canonical Task Format](../WORKFLOW.md#canonical-task-format). Place each task under the matching status section. What Backend adds:

- **`Category`:** Backend | Infrastructure | Integration.
- **Description:** 1-2 paragraphs: what to implement, its role, how it interacts with other components.
- **Technical Constraints** name the [`CLAUDE.md` → Critical Rules](./CLAUDE.md#critical-rules) the card touches: immutability, injection, transactions.
- **Acceptance Criteria** name the method and its expected outcome (`methodSignature(params)` → outcome), and include the tests that confirm the behaviour, or the exception on bad state.

---

**Tracker sync:** none — `STACK.md` → Task tracker reads `none` (since the upgrade to master 8c67966, 2026-11-28), a local-only board: no sync runs after an edit ([`CLAUDE.md` → Plane Task Sync](./CLAUDE.md#plane-task-sync)).

---

## Plan

_Every open card, in order, under goal sections: [`WORKFLOW.md` → Recommending what to do next](../WORKFLOW.md#task-synchronization-protocol)._

### Now: v1 ready for the owner's release check (BRIEF §5)

_None open: TASK-032 closed 2026-11-30, approved; carded nothing (the review's 2 advisory findings dropped). Its commit `1c005af` sent to the master on the owner's word: `~/workspace/ai-dev-workflow-pro/inbox/review-record-20261130-03.md` (asks it to close the §5 acceptance pass). Answer arrives in `backend/inbox/`. The owner chose not to wait for that answer: TASK-033 set `1.0.0` the same day, and the owner runs the release steps (`STACK.md` → User-run)._

_Order changed 2026-11-30: the master's acceptance pass answered (`backend/inbox/ai-dev-workflow-pro-20261130-01.md`): v1 passes once TASK-032 lands. Then the owner takes its commit to the master to close the pass; then the release steps. Its finding 3 (BRIEF §2.2 says Node 20, §5.9 names other repos) is the owner's brief to amend; nothing to build. Amended on the owner's word the same day (BRIEF revision note 2026-11-30)._

_Earlier: TASK-031 closed 2026-11-30: approved; carded nothing (review's 5 advisory findings dropped). All v1 build and testing work is done: the owner takes v1 to the release check (BRIEF §5) and the master's acceptance pass (BRIEF §6)._

_Sent 2026-11-30, on the owner's word: `~/workspace/ai-dev-workflow-pro/inbox/review-record-20261130-01.md` (v1 build done; asks for the §5 acceptance pass and for the review-gate agent to be told schema v1 is final) and `-02.md` (correction: TASK-031 had already landed, 6c128e9). Answer arrives in `backend/inbox/`; its findings become cards. **Keep holding the v1 tag** until it answers._

_Order changed 2026-11-30: TASK-031 filed from TASK-006's SPEC session (the README promises a personal token can `publish`; GitHub refuses it). Placed in Now: the README is what the release check reads (§5.8), so it lands before the v1 tag._

_Batch D (TASK-027) closed 2026-11-25: TASK-026 and TASK-025 committed; carded nothing. TASK-025's live proof folded onto TASK-006._

_Batch C (TASK-024) closed 2026-11-25: TASK-018, 020, 021, 022, 023 committed. TASK-025 and TASK-026 filed from its review stop, beside it. **Release order (owner):** run `npm publish`, or at least claim the `review-record` name, before making the repo public: the README's agent block runs `npx review-record`._

### Next: testing — the real run, once all the above is done

_None — TASK-006 closed 2026-11-30: approved; steps 3–6 passed on private PRs #1 and #2 (fork). Carded TASK-031 (placed in Now). Goal kept until TASK-031 lands, then the owner takes v1 to the master's acceptance pass (BRIEF §6)._

_TASK-030 closed 2026-11-27: approved and committed; carded nothing. Its real-page check is on TASK-006. All three `cell()` fixes have landed, so the owner can push and re-pin the test repo._

_Order changed 2026-11-27: owner chose TASK-030's rule; it moves from Later to here, so one re-pin of the test repo re-checks all three `cell()` fixes. Keep holding the v1 tag until it lands._

_Batch E (TASK-029) closed 2026-11-27: TASK-028 and TASK-019 committed. TASK-030 filed from its review stop, under Later._

_Order changed 2026-11-27 (TASK-006 step 3): TASK-028 filed from the real run's `&amp;` in a ref URL, placed before TASK-019, which now drops a backslash rather than splitting a cell. Keep holding the v1 tag until both land and TASK-006 re-checks._

_Moved 2026-11-25 on the owner's word: the real run is testing, done when all build work is finished._

_Order changed 2026-11-25: the master answered review-record-20261125-01 (TASK-284). TASK-020 to TASK-023 filed and placed before the real run, so TASK-006 tests them too. **Keep holding the v1 tag** until they land._

_Order changed 2026-11-25 (after batch B): TASK-018 first; TASK-019 now depends on TASK-006's real-page observation._

_(Answered 2026-11-25, see above.) **Hold the v1 tag** until the master answers `~/workspace/ai-dev-workflow-pro/inbox/review-record-20261125-01.md` (how agents outside the workflow learn the schema; whether the schema's `$id` becomes a fetchable URL — free only before v1 is tagged). The answer arrives in that repo's `outbox/` under the same file name. Filed 2026-11-25._

_Order changed 2026-11-25 (after TASK-012): TASK-014 placed second, behind the Critical schema change._
_Order changed 2026-11-25: owner's four decisions recorded, so TASK-009/010/011 move from SPEC to BUILD; TASK-006 (the real run) runs last, so it tests the finished code._


### Later

_None._

---

## TODO

### TASK-033: Version the package 1.0.0 for the v1 release
**Status:** COMPLETED  
**Completed:** 2026-11-30  
**Priority:** High  
**Duration:** 15 minutes  
**Category:** Backend  
**Depends On:** TASK-032  
**Summary:** `package.json` and `package-lock.json` say `1.0.0`, so the owner's `npm publish` and the `v1` tag release v1.  
**Source:** the owner's release instruction, 2026-11-30 (`STACK.md` → User-run: `npm publish` after setting `version`)  
**Questions:** none  
**Review:** code-review (medium) — none, 1 round  

**Description:** The package still says `0.0.0`. The owner releases v1: set the version, then the owner runs `npm publish`, makes the repo public, tags `v1` and lists it on the Marketplace (all User-run; printed, never run).

**Technical Constraints:** version only: `npm version 1.0.0 --no-git-tag-version` (no tag: tagging is the owner's). No source change; `src/` never reads the version. Confirm `dist/` is current with a build. Tier **medium**.

**Acceptance Criteria:**
- [x] `package.json` and `package-lock.json` read `1.0.0`; nothing else changes.
- [x] `npm run build` leaves `dist/` unchanged; `npm test` green; `npm publish --dry-run` packs `dist/` and `schema/` as `review-record@1.0.0`.
- [x] The owner's release commands printed.

**References:** BRIEF §5; TASK-032.

---

### TASK-032: The README's setup and workflow link paste as is
**Status:** COMPLETED  
**Completed:** 2026-11-30  
**Priority:** High  
**Duration:** 30 minutes  
**Category:** Backend  
**Depends On:** None  
**Summary:** The README names `aiglos-tech` wherever it says `<owner>` for this Action, and links the AI Dev Workflow, so its setup pastes as is and the §5.8 criterion passes.  
**Ready:** 2026-11-30 @ 0bc9d0d — SPEC checked the card against that commit  
**Source:** `ai-dev-workflow-pro-20261130-01.md` (the master's §5 acceptance pass, findings 1 and 2)  
**Owner approval:** not needed — docs only; no access added  
**Questions:** none  
**Review:** code-review (medium) — 0 material / 2 advisory, 1 round  

**Description:** The master's acceptance pass (answer to `review-record-20261130-01`/`-02`) passes v1 once two README placeholders are filled; this card is the whole of that. (1) §5.8 fails in part: the closing section links the workflow as a literal `<link>`. The owner chose the community edition, `https://github.com/theagester12345/ai-dev-workflow`. (2) The setup lines say `<owner>/review-record`; the owner is `aiglos-tech` (TASK-006, master TASK-284), so they should paste as is. When this card's commit lands, the owner takes it to the master to close the pass.

**Technical Constraints:** README only, plus one guard test; no source, schema, `action.yml` or `dist/` change. Leave the placeholders that stand for the **reader's** repo as they are: `<owner/name>` in the CLI usage (README:219), `owner/name` in the example record (README:78) and the agent block (README:117). Tier **medium** (docs).

**Readiness (SPEC, 2026-11-30 @ 0bc9d0d):**
- checked: `<owner>` meaning this Action's owner appears exactly four times — `README.md:34` (five-line setup), `:53` (complete workflow), `:196` (fork publish workflow), `:214` (`npm i -g github:<owner>/review-record`); `<link>` once, `README.md:244` under `## Built with the AI Dev Workflow`. — `grep -n "<link>\|<owner>" README.md`.
- checked: the reader's placeholders at `:78`, `:117`, `:219` are a different string (`owner/name`, `<owner/name>`), so step 2's replacement does not touch them.
- checked: `test/package.test.ts` already reads repo files with `readFileSync` + `fileURLToPath` (l.1, l.8): the guard test goes there. Suite green at HEAD — 245 passed.

**Files and ordered work steps:**
1. `test/package.test.ts`: a test that reads `README.md` and asserts it contains no `<owner>/` and no `(<link>)`. Seen red first.
2. `README.md:34, :53, :196`: `uses: <owner>/review-record@v1` → `uses: aiglos-tech/review-record@v1`. `README.md:214`: `github:<owner>/review-record` → `github:aiglos-tech/review-record`.
3. `README.md:244`: `[AI Dev Workflow](<link>)` → `[AI Dev Workflow](https://github.com/theagester12345/ai-dev-workflow)`.
4. `npm test`, `npm run typecheck`. No build: `dist/` does not include the README.

**Acceptance Criteria:**
- [x] The README has no `<owner>/` and no `<link>`; the four setup lines name `aiglos-tech/review-record`, and the workflow link is the community edition's URL.
- [x] The guard test seen red, then green; the reader's `owner/name` placeholders unchanged.
- [x] After *approve*: the owner is told the commit, to take to the master to close the pass.

**References:** `backend/inbox/ai-dev-workflow-pro-20261130-01.md`; BRIEF §5.8; TASK-006.

---


### TASK-030: A backslash inside a reviewer's backticks shows as written on the check page
**Status:** COMPLETED  
**Completed:** 2026-11-27  
**Priority:** Low  
**Duration:** 1–2 hours  
**Category:** Backend  
**Depends On:** None  
**Summary:** A backslash in record text that is not before a pipe (e.g. in a reviewer's `` `a\d+` ``) shows on the check page as written; since TASK-019 it shows `&#92;` inside a code span.  
**Ready:** 2026-11-27 @ b3615ad — SPEC checked the card against that commit  
**Source:** TASK-019 review (verdict *card (d)*, design change; owner's approve of batch TASK-029, 2026-11-27)  
**Questions:** none  
**Review:** code-review (medium) — 1 material / 4 advisory, 2 rounds

**Description:** TASK-019 made `cell()` in `src/core/to-check-run.ts` turn every `\` into `&#92;`, so `a\|b` keeps its backslash. GFM does not decode entities inside a code span, so a backslash a reviewer writes inside backticks (a regex, a path) now shows as `&#92;`. Same class as TASK-010's trade-off for `<` and `>`, but backslashes are commoner in code. Proposed: escape only a run of backslashes directly before a pipe (`/\\+(?=\|)/`, each one to `&#92;`), leaving other backslashes raw.

**Premise to weigh in SPEC before stamping:** outside a code span, a raw backslash before ASCII punctuation is a GFM escape (`a\\b` shows `a\b`, `\*` shows `*`), so the narrower rule brings those cases back to "dropped backslash" while fixing code spans; the current rule is right outside code spans and wrong inside them. The owner chooses which to favour, or a rule that covers both (e.g. `&#92;` only before punctuation and outside backtick runs). The cross-task review's invariant (the only `\` left in output is the one in `\|`) no longer holds under the narrower rule; re-check that no `\` can pair with the pipe escape.

**Technical Constraints:** no new dependency; TASK-010 and TASK-028 guarantees unchanged; clip before escaping; `output.text` unescaped.
**Readiness (SPEC, 2026-11-27 @ b3615ad):**
- checked: `cell()` is `src/core/to-check-run.ts` (after the TASK-010/028/019 comment); its steps are `CHARACTER_REFERENCE_START` → `&amp;`, `<`, `>`, every `\` → `&#92;`, then `|` → `\|`. The TASK-019 test is `test/to-check-run.test.ts:254` (`a&#92;\|b`). Suite green at HEAD — `npx vitest run`, 9 files, 237 tests.
- checked, three rules rendered in a table cell by a CommonMark renderer (markdown-it 14.1.0 in the scratchpad, `linkify` on — a stand-in for GitHub's cmark-gfm; backslash escapes and entities-in-code-spans are CommonMark spec, common to both):

| Input | **now** (every `\`) | **narrow** (`\` before `\|` only) | **before punctuation** |
|---|---|---|---|
| ``use `a\d+` `` | `a&#92;d+` in code ✗ | `a\d+` ✓ | `a\d+` ✓ |
| `` `C:\Users\x` `` | `C:&#92;Users&#92;x` ✗ | ✓ | ✓ |
| `a\|b` | ✓ | ✓ | ✓ |
| `a\*b` | ✓ | `a*b` ✗ | ✓ |
| `a\\b` | ✓ | `a\b` ✗ | ✓ |
| `\<b>` | ✓ | `&lt;b>` ✗ | ✓ |
| `` `x\|y` `` | `x&#92;\|y` ✗ | ✗ | ✗ |

  Every case kept a two-cell row. **before punctuation** = turn a backslash into `&#92;` only where the next character is ASCII punctuation (`/\\(?=[!-\/:-@[-`{-~])/g`; the scratch run used the equivalent run form, same outputs), which is exactly where Markdown reads a backslash as an escape; anywhere else a backslash is literal and is left raw. It is right in every case the other two get right, and fails only a backslash before punctuation **inside** backticks (a regex's `\.` or `\(`), which every rule fails.
- checked: the exact outputs step 1 names (`node -e`, scratch): `` use `a\d+` here `` and `` `C:\Users\x` `` unchanged; `a\*b` → `a&#92;*b`; `a\\b` → `a&#92;\b`; `\<b>` → `&#92;&lt;b&gt;`; `a\|b` → `a&#92;\|b`.
- checked: the pairing invariant holds under **before punctuation**: any raw `\` left is followed by a non-punctuation character, and `|` is punctuation, so no raw `\` can meet the pipe escape.
- untested: GitHub's own renderer (User-run); TASK-006 re-checks on the real page.
- **Decided by the owner 2026-11-27: *before punctuation*** (recommended). Rejected: *now* (code spans show `&#92;`), *narrow* (prose drops backslashes and `\<b>` shows `&lt;b>`), and detecting backtick spans in `cell()` (fixes the last row, but a wrong guess would let `<details>` through as markup, which TASK-010 forbids).


**Files and ordered work steps:**
1. `test/to-check-run.test.ts`, beside the TASK-019 test (line 254, `a&#92;\|b`): one row per case of the readiness table — `` use `a\d+` here `` and `` `C:\Users\x` `` keep their backslashes raw; `a\*b` → `a&#92;*b`; `a\\b` → `a&#92;\b` (only the first backslash is before punctuation; it displays `a\\b`); `\<b>` → `&#92;&lt;b&gt;`; `a\|b` still `a&#92;\|b`; each row keeps four cells. Seen red first (the two code-span rows fail today).
2. `src/core/to-check-run.ts` → `cell()`: replace `.replace(/\\/g, '&#92;')` with: each backslash whose next character is ASCII punctuation, another backslash included, to `&#92;` (`/\\(?=[!-\/:-@[-`{-~])/g`, as a named constant beside `CHARACTER_REFERENCE_START`). Same place in the chain: after `<`/`>`, before `|`, so `&lt;` and `\|` count as the punctuation that follows. Update the TASK-019 sentence of the comment: why only before punctuation (that is where Markdown reads `\` as an escape; elsewhere it is literal, and an entity would show inside a reviewer's backticks), and that a raw `\` left can never meet the pipe escape.
3. `npm test`, `npm run typecheck`, `npm run build`.

**Acceptance Criteria:**
- [x] *Before punctuation* is in `cell()`, with the step-1 tests seen red, then green; the TASK-010, TASK-028 and TASK-019 tests unchanged.
- [x] Re-checked on the real page (TASK-006's PR or its successor). — passed 2026-11-27 (TASK-006 step 5c, check_run_id 140687860399). **Held by TASK-006** (its plan line): it needs the owner's push and re-pin, so it waits there rather than parking this card.

**Build (2026-11-27):** step-1 rows red on `use \`a\d+\` here`, `` `C:\Users\x` `` and `a\\b` (the rest already passed), green after step 2. **Spec correction from the review:** *before punctuation* alone dropped a backslash that **ends** a cell when the caller appends punctuation (the overview row's `tier high\` → `high\)`, an escape). The regex also matches a `\` at the end of the value (`|$`); test *keeps a backslash that ends a cell* seen red (`high\)`), then green. A cut cell ends in `…`, not punctuation, so it needs nothing. Left: a `\` before punctuation inside backticks (`` `a\.b` ``, `` `C:\Users\` ``) shows `&#92;` — the trade-off the owner accepted above (*drop*, intended); only one caller-punctuation site is tested (*drop*, same regex at every site).

**References:** TASK-019 review; TASK-029 cross-task review; TASK-010.

---
### TASK-029: Batch E — the check page shows `&` and `\` as written
**Status:** COMPLETED  
**Completed:** 2026-11-27  
**Priority:** High  
**Duration:** 2–3 hours  
**Category:** Backend  
**Depends On:** None  
**Summary:** Builds TASK-028 then TASK-019 in one BUILD session, with one review stop: record text with `&` in a URL or a backslash before a pipe shows on the check page as written.  
**Batch:** TASK-028, TASK-019  
**Questions:** none  
**Review:** members carry their own reviews (TASK-028, TASK-019: self-review high); cross-task review of `cell()` — 0 material / 1 advisory (dropped), 1 round

**Description:** Both fixes from TASK-006's real run (step 3, 2026-11-27), in the order they must land: TASK-019's backslash escape goes into the `cell()` TASK-028 rewrites.
- **Readiness (2026-11-27 @ 5eef360):** open cards 3, ready 2 (TASK-028 stamped now; TASK-019 re-stamped, its `Depends On` corrected). Left out: TASK-006 — `Actor: agent+human` and user-run steps; it is `IN_PROGRESS` but holds no source, so the batch's files are disjoint from it.
- **One list:** both members edit `src/core/to-check-run.ts`, `test/to-check-run.test.ts` and `dist/`, so they cannot run side by side. 2 cards, inside the cap.
- **Review tier:** high for both (`cell()` keeps record text from becoming markup; `CUSTOM.md` → Backend).
- **Approved by the owner 2026-11-27**, cap unchanged. Run with `ARCHITECT.md build TASK-029`.
- **After *approve*:** the owner pushes `main` and re-pins the test repo's workflow to the new commit; TASK-006 re-checks the `&` link and the backslash on the real page.

- **Outcome (approved 2026-11-27):** TASK-028 approved, committed c4208f0; TASK-019 approved, committed with this card. No user checks at the stop; both real-page checks stay on TASK-006. Verdicts: TASK-019's *card (d)* (a `\` in a reviewer's backticks shows `&#92;`) stood, as recommended, and is filed as TASK-030.
---

### TASK-028: A ref URL with `&` must link to the right address on the check page
**Status:** COMPLETED  
**Completed:** 2026-11-27  
**Priority:** High  
**Duration:** 1–2 hours  
**Category:** Backend  
**Depends On:** None  
**Summary:** A carded finding's issue URL containing `&` shows and links as written on the check page; today it shows `&amp;` and points at the wrong address.  
**Ready:** 2026-11-27 @ 5eef360 — SPEC checked the card against that commit  
**Source:** TASK-006 (real run, 2026-11-27, PR aiglos-tech/review-record-test#1)  
**Questions:** none  
**Review:** self-review (high) — 0 material / 3 advisory, 1 round

**Description:** Hit on the real run. The record's `ref` `https://github.com/aiglos-tech/review-record-test/issues?q=is%3Aopen&label=bug` displays on the check page as `…?q=is%3Aopen&amp;label=bug`. `cell()` in `src/core/to-check-run.ts` escapes every `&` to `&amp;` (TASK-010, so a reviewer's `<img>` shows as text). GitHub decodes the entity in plain text, which is why the reason "text with < > & must show as written" displays correctly, but **not inside an autolinked URL**: there the entity stays literal, so the text is wrong and the link carries `amp;label=bug`. A card or issue URL with a query string is a normal `ref` (BRIEF §2.1's example form), and BRIEF §2.2 shows it for every unfixed finding.

**Technical Constraints:** no new dependency. Keep TASK-010's guarantee: `<` and `>` are still escaped, so no record text becomes markup. The `&`-first order still holds, so the entities `cell()` makes are not escaped twice. The fenced JSON in `output.text` stays unescaped. Clip still comes before escaping.

**Files and ordered work steps:**
1. `test/to-check-run.test.ts`, next to the escaping test (the one asserting `| material | carded | &lt;b&gt;VOVO-1 | …`, around line 213): a carded finding with `ref` `https://example.com/issues?q=a&label=bug` → the summary row contains `https://example.com/issues?q=a&label=bug` (raw `&`). And a summary written as `&lt;b&gt;` literally → shows as written, so the row contains `&amp;lt;b&amp;gt;`. Seen red first (the first assertion fails today).
2. `src/core/to-check-run.ts` → `cell()`: escape `&` only where it would start a character reference — followed by `#digits;`, `#x hex;` or `name;` — instead of every `&`. A bare `&` is not markup and GitHub shows it as written, in text and in URLs. Update the comment above `cell()` (why: an entity is not decoded inside an autolink).
3. `npm test`, `npm run typecheck`, `npm run build` (refreshes `dist/`).

**Acceptance Criteria:**
- [x] The new test is seen red, then green.
- [x] A `ref` URL with `&` appears in the summary with a raw `&`; record text that spells an entity (`&lt;`) still shows as written; `<` and `>` are still escaped.
- [x] `dist/` rebuilt; the existing escaping tests pass, the one at `test/to-check-run.test.ts:230` updated as above (bare `&` raw) and no other.
- [x] Re-checked on the real page by TASK-006 after the owner pushes and re-pins. — passed 2026-11-27 (TASK-006 step 4, check_run_id 140658638449); held by TASK-006 (no check at this review stop; approved in batch TASK-029, 2026-11-27).

**Readiness (SPEC, 2026-11-27 @ 5eef360):**
- checked: `cell()` is `src/core/to-check-run.ts:21`, escaping `&`, `<`, `>`, then `|`; every summary text goes through it (call sites at lines 71, 80, 83, 105, 110, 116, 130, 136, and `destinationOf`'s callers) — read.
- checked: suite green at HEAD — `npx vitest run`, 9 files, 235 tests passed.
- **corrected:** "existing escaping tests still pass unchanged" was wrong. `test/to-check-run.test.ts:228–230` feeds `Use &amp; not & | x` and expects `Use &amp;amp; not &amp; \| x`; with this fix the bare `&` stays raw, so that one assertion becomes `Use &amp;amp; not & \| x` (the entity the reviewer typed still shows as written). The `<`/`>` test at 213–221 is unchanged.
- checked: the rule `&(?=#[0-9]+;|#[xX][0-9a-fA-F]+;|[A-Za-z][A-Za-z0-9]*;)` on a scratch input (`node -e`): the ref URL stays raw; `Use &amp; not & | x` → `Use &amp;amp; not & \| x`; `<img src=x>` → `&lt;img src=x&gt;`; `AT&T;` → `AT&amp;T;`; `&#60;b&#x3e;` → `&amp;#60;b&amp;#x3e;`.
- untested: that GitHub autolinks a raw `&` URL whole in a table cell. Only the real page shows it (`gh api markdown` is User-run); TASK-006 re-checks after the owner re-pins.

**Build (batch TASK-029, member 1, 2026-11-27):** `Ready:` read `ready` in the listing — no re-check needed; no `after TASK-x` premises. Red: the new test and the updated `:230` assertion failed on the old `cell()` (2 failed / 27 passed); green after the fix: `npm test` 9 files, 236 passed; `npm run typecheck` clean; `npm run build` refreshed `dist/action` and `dist/cli`. Map check clean; no edge moved, so the structure gate does not open. Review advisories, all dropped: no test for a typed numeric entity (`&#65;`, `&#x41;`) — the regex covers it, checked at readiness; a ref whose query holds an entity-shaped `&name;` still shows `&amp;` — hypothetical, and unchanged from before; `a\&b` drops its backslash on GitHub — TASK-019's `&#92;` escape (next in this batch) covers every backslash.

**Review tier:** high — `cell()` is the guard that keeps record text from becoming markup on the check page (TASK-010).

**References:** TASK-006 checkpoint 2026-11-27; TASK-010; BRIEF §2.1, §2.2.

---

### TASK-019: A backslash before a pipe must not split a check-page table cell
**Status:** COMPLETED  
**Completed:** 2026-11-27  
**Priority:** Low  
**Duration:** 1–2 hours  
**Category:** Backend  
**Depends On:** TASK-028  
**Summary:** A backslash before a pipe in record text (`a\|b`) shows on the check page as written, in one table cell; today GitHub drops the backslash.  
**Ready:** 2026-11-27 @ 5eef360 — re-checked for batch TASK-029 (below). Earlier, 2026-11-25 @ 8f4b622 — re-checked after batch C: `cell()` unchanged (`&`, `<`, `>`, then `|`); TASK-022 added one more `cell()` call site. Earlier: code sites hold; the reproduction is TASK-006's (`after TASK-006` below)  
**Source:** TASK-010 review (card — breaks the promise in `cell()`'s comment; owner accepted at the TASK-016 review stop)  
**Questions:** none  
**Review:** self-review (high) — 0 material / 3 advisory, 2 rounds

**Readiness (SPEC, 2026-11-25 @ 450a254):**
- checked: the agent cannot reproduce this. `gh api markdown` is not in `STACK.md` → Read-only ops (only `gh pr checks`, `gh run view`, and a GET of `…/check-runs` are listed), so it is User-run. `gh` is not logged in on this machine either.
- checked: TASK-006 already carries the exact reproduction, as its TASK-002 fold: a finding whose summary contains `\|`, checked on the real check page. So step 1 is TASK-006's observation, not a separate run. **Depends On TASK-006, decided here (cheap to undo):** no extra step for the owner, and the card is Low.
- Untested: whether GitHub's table parser treats `\\|` as a delimiter. The GFM spec text and cmark-gfm's row splitter can be read either way, which is why the card asks for the real renderer.
- after TASK-006: if the cell stays whole there, close this card as *not reproduced*, citing TASK-006's check URL. Otherwise steps 2–4 stand as written.
- **TASK-006 result, 2026-11-27 (PR aiglos-tech/review-record-test#1):** the split is **not reproduced** — the row keeps four cells. But the summary `a \| b` displays as `a | b`: the backslash the reviewer wrote is dropped, which breaks the same promise ("shows it as written"). Step 3's `&#92;` escape fixes that too (`&#92;\|` renders `\|`). So the card stays, retargeted: step 1 is done (above); step 2's test asserts the backslash survives as `&#92;` and the row keeps four cells. After TASK-028, which edits the same `cell()`.
- **Re-checked 2026-11-27 @ 5eef360 (batch TASK-029):** `Depends On` drops TASK-006 — it was there for the reproduction, which TASK-006's step 3 supplied; TASK-006 itself stays open for live re-checks, and would otherwise hold this card past the batch. checked: existing pipe tests `test/to-check-run.test.ts:176–177, 202–203, 230` hold no backslash in their input, so they are unchanged by step 3 — read. checked: with TASK-028's rule plus step 3, `a \| b` → `a &#92;\| b` (`node -e`, scratch). after TASK-028: step 3's `&#92;` is inserted after the `&` step, so TASK-028's rule never re-escapes it. untested: GitHub showing `&#92;\|` as `\|` in one cell — TASK-006 re-checks on the real page.
- **Build (batch TASK-029, member 2, 2026-11-27):** `Ready:` read `stale (earlier members only)` in the listing: re-checked against `git diff refs/batch/TASK-029/base refs/batch/TASK-029/TASK-028 -- src/core/to-check-run.ts test/to-check-run.test.ts`. TASK-028 changed only the `&` step of `cell()` (now `CHARACTER_REFERENCE_START`, an `&` that starts a character reference) and the `:230` assertion; step 3's order (after `&`, before `|`) still holds: the `&#92;` it inserts comes after the `&` step, so it is never escaped twice. after TASK-028 premise run in the working tree: `cell()` at `src/core/to-check-run.ts:26`, working tree equal to the TASK-028 snapshot (`diff`, no output).
- **Build result (2026-11-27):** red: the new test failed on the TASK-028 `cell()` (`a\\|b`, 1 failed / 29 passed); green after step 3: `npm test` 9 files, 237 passed; `npm run typecheck` clean; `npm run build` refreshed `dist/action` and `dist/cli` (only the `&#92;` line and its comment). Map check clean; no edge moved, so the structure gate does not open. Review: round 1, five lanes; round 2 on the fix (test only), none. Fixed (advisory): the test's cell count used a lookbehind that read the unfixed `a\\|b` as one cell, so only the `toBe` carried coverage; it now drops backslash pairs before counting, checked to give 7 parts on the old output and 6 on the new. Left, for the owner at the review stop: (1) **card (d), design change, owner decides** — a backslash inside a reviewer's own backtick code span now shows as `&#92;` (GFM does not decode entities in code spans); before it showed as written. Same class as the TASK-010 trade-off for `<`, `>`, `&`, but backslashes are more common in code (regexes, paths). Option: escape only backslash runs before a pipe (`/\\+(?=\|)/`), which keeps the fix and leaves other backslashes raw. Not done here: it changes the behaviour step 3 specifies. Scorers 75 / 40. (2) **drop** — a ref URL containing a raw `\` would carry `&#92;` in its autolink; real URLs percent-encode it.

**Description:** `cell()` in `src/core/to-check-run.ts` escapes `|` as `\|`. Text that already has a backslash before the pipe (`a\|b`) becomes `a\\|b`; per the reviewer, GFM reads `\\` as an escaped backslash and the `|` as a cell delimiter, so the row gains a column. **Premise not yet run:** reproduce it first, on GitHub's real renderer (TASK-006's PR, or `gh api markdown` with `mode: gfm` — a read, under Read-only ops only if listed there; otherwise ask the owner to run it).

**Technical Constraints:** no new dependency. The fenced JSON in `output.text` stays unescaped. Clip still comes before escaping (TASK-010).

**Files and ordered work steps:**
1. Reproduce (above); record the result here. If GitHub keeps the cell whole, close this card as *not reproduced*.
2. `test/to-check-run.test.ts`: a finding summary `a\|b` → the summary row still has four cells. Seen red first.
3. `src/core/to-check-run.ts` → `cell()`: escape a backslash as an entity (`&#92;`) before the `|` escape, after the `&` escape, so it cannot pair with the pipe's escape. Update the comment.
4. `npm test`, `npm run typecheck`, `npm run build`.

**Acceptance Criteria:**
- [x] The split is reproduced (or the card is closed as not reproduced). — not reproduced as a split; reproduced as a dropped backslash (TASK-006, 2026-11-27), which the card was retargeted to.
- [x] `a\|b` in a finding stays in one cell and displays as written. — in the output (`a&#92;\|b`, four cells); on the real page, TASK-006 re-checks after the owner re-pins.

**References:** TASK-010 `Review:` line; `src/core/to-check-run.ts` `cell()`.

---



## IN_PROGRESS

_None._

---

## BLOCKED

_None._

---

## COMPLETED

### TASK-031: Say which tokens can run the CLI's `publish`
**Status:** COMPLETED  
**Completed:** 2026-11-30  
**Priority:** Normal  
**Duration:** 1 hour  
**Category:** Backend  
**Depends On:** None  
**Summary:** The README and the CLI's help say `publish` needs a GitHub App installation token or an Actions `GITHUB_TOKEN`, because GitHub refuses check-run writes from personal tokens.  
**Ready:** 2026-11-30 @ 9b163cc — SPEC checked the card against that commit  
**Source:** TASK-006 (SPEC, 2026-11-30: the owner asked how a reviewer publishes a fork PR's record by hand)  
**Questions:** none  
**Review:** code-review (medium) — 0 material / 5 advisory, 1 round; all 5 dropped at the review stop (owner approved)  

**Description:** README → Command-line tool says `publish` is "for teams not using GitHub Actions, or reviewers that run elsewhere" and that its token "needs `checks: write` on the repository"; the CLI's `--help` says the same. That reads as "a personal token with `checks: write` will do". GitHub only lets GitHub Apps create check runs: classic personal tokens are refused by the endpoint's docs, and fine-grained ones offer no Checks permission in practice (403 "Resource not accessible by personal access token"; GitHub support, community #129512 and #179545), though one docs page lists them. So a reviewer with a personal token cannot publish; `publish` works with a GitHub App installation token, or inside an Actions run with its `GITHUB_TOKEN`. Never tested live: BRIEF §5.6 asks only for a mocked API. Docs and help text only; no behaviour change. The brief's §2.3 wording ("posts the same check with a token") stays true.

**Technical Constraints:** no behaviour, flag or contract change; no new dependency. The token is still never printed. Tier **medium**: wording only (the token guard, `redact` and the client are untouched).

**Readiness (SPEC, 2026-11-30 @ 9b163cc):**
- checked: the wording sites — `README.md:209` (`## Command-line tool`, intro sentence on the next lines), `README.md:226` (token bullet), `README.md:231` (example `GITHUB_TOKEN=<your token>`); `src/cli.ts:34–35` in `USAGE_TEXT` ("It needs checks: write."). `src/action.ts:19` (the Action's 403 warning) is about the Actions token and stays. — `grep -n`, read.
- checked: no test pins the "checks: write" sentence of `USAGE_TEXT` (`grep -rn "checks: write" test/` → only `test/action.test.ts:124,142`, the Action's warning). `test/cli.test.ts:506` (`runCli usage`, `--help prints usage and exits 0`) is where a wording assertion goes.
- checked: GitHub's position — docs.github.com "REST API endpoints for check runs" and "Managing your personal access tokens" (Checks API listed as a fine-grained limitation); community #129512, #179545; rest-api-description #7299 (web search, 2026-11-30).
- untested: a live `publish` with a fine-grained token. Optional, User-run (the owner would mint a token); not a criterion — the docs and support answer are enough to stop promising it.

**Files and ordered work steps:**
1. `test/cli.test.ts` → `runCli usage`: assert the `--help` output names a GitHub App installation token and GitHub Actions' `GITHUB_TOKEN`, and says a personal access token cannot create checks. Seen red first.
2. `src/cli.ts` → `USAGE_TEXT`: replace "It needs checks: write." with that, in two short lines (keep the shell-history advice). _Built as three lines: the two token kinds, then the refusal._
3. `README.md` → Command-line tool: the intro says `publish` needs a token that may create check runs; the token bullet says which (a GitHub App installation token with Checks write, or `GITHUB_TOKEN` inside a GitHub Actions job), that GitHub refuses personal access tokens for this, and that `validate` needs no token; the example's `<your token>` becomes `<GitHub App installation token>`. One sentence pointing a fork-PR team without an App to README → Forks, which needs none.
4. `npm test`, `npm run typecheck`, `npm run build` (the help string is bundled into `dist/cli`).

**Acceptance Criteria:**
- [x] `review-record --help` names the token kinds that work and says personal tokens do not; the step-1 test seen red, then green.
- [x] README → Command-line tool says the same, and points to Forks for teams without an App; no other section changes.
- [x] `dist/cli` rebuilt; `dist/action` unchanged.

**User's check:** `--help` and README → Command-line tool read and approved by the owner, 2026-11-30.

**References:** TASK-006; BRIEF §2.3, §5.6; README → Forks.

---

### TASK-006: Real run on a private test pull request
**Status:** COMPLETED  
**Completed:** 2026-11-30  
**Priority:** High  
**Duration:** 1–2 hours  
**Category:** Integration  
**Depends On:** TASK-003, TASK-005  
**Summary:** Proof the Action works for real: success, neutral and stale checks on a private PR in vovo-spaces or agada-tech-platform, with the check URLs recorded here.  
**Source:** BRIEF §5.9  
**Actor:** `agent+human` — the agent prints each step and reads results with `gh pr checks` / `gh api …/check-runs` (Read-only ops); the owner runs every push, repo setting and PR action (User-run)  
**Questions:** none  
**Review:** human approval of the recorded results (no application source)

**Description:** The only check that touches a live GitHub. Done one step at a time: the agent gives a step, the owner runs it, the agent verifies with a read and records a checkpoint here before giving the next (WORKFLOW → live-apply gate, runbook rule). Nothing in this repo's source changes. The test repo's workflow file is the owner's to add, since it is outside this side's scope.

**Files and ordered work steps (owner runs, agent verifies):**
1. Owner: create a **private** GitHub repo `review-record` in the **aiglos-tech** organisation and push this repo to it (User-run). `<owner>` is `aiglos-tech` (master TASK-284, 2026-11-25); it stays private until the release check passes.
2. Owner: in review-record → Settings → Actions → General → Access, allow access from repositories owned by the account, so a private action can be used by the private test repo. **Open (2026-11-25):** GitHub shares a private action only with repos owned by the same user or organisation. With review-record in aiglos-tech, the test PR must be in an aiglos-tech repo too (a private copy or fork of vovo-spaces or agada-tech-platform there), unless those repos already live in aiglos-tech. Settle it with the owner at step 1.
3. Owner: in the test repo, add `.github/workflows/review-record.yml` (the agent prints it: the README's five lines, `uses: <owner>/review-record@<full commit sha>`). Open a PR that includes a valid `review-record.json` whose `pr.head_sha` is the PR head. Agent: `gh pr checks <n> --repo <o/r>` → expect `review-record` = success, and the table rendered.
4. Owner: push one more commit without changing the record → agent verifies the stale warning on the new head.
5. Owner: break the record (e.g. `"kind": "bot"`) → neutral with the error listed. Delete it → neutral `No review recorded`.
6. Record each check's URL (from `gh api repos/<o/r>/commits/<sha>/check-runs`) and the owner's screenshots on this card.

**Fold (TASK-002 review):** include one finding whose `summary` contains `\|`, and check on the real check page that its table cell renders whole. Record what GitHub does.

**Fold (TASK-022, 2026-11-25):** after step 3, the owner pushes a commit that changes only `review-record.json` (the README block's flow: `head_sha` is the reviewed commit, the record is committed on its own). Agent verifies the new head's check shows no stale warning and shows the "only later change is the record file" line. Step 4 then still shows the warning for a code change.

**Fold (TASK-010 readiness, 2026-11-25):** include one finding whose summary is `Missing alt on <img>` and check the page shows the text literally, with every row after it visible.

**Readiness (SPEC, 2026-11-25):** not checked. Every step is the owner's (repo creation, settings, pushes), and the account name is still open. after TASK-013: the valid record in step 3 must use `fixed | carded | dropped` with `ref` and `reason`. Print it from `test/fixtures/brief-example.json` with `head_sha` set to the PR head. Run this card last, on the finished code (Plan).

**Runbook checkpoints (SPEC, 2026-11-26):**
- Started 2026-11-26 @ 3dfa83f. Pre-checks: no git remote; `gh` not logged in on this machine, so the owner's `gh auth login` comes first (credentials are the owner's). Verification reads are only those in `STACK.md` → Read-only ops.
- 2026-11-26: read route decided by the owner: a plain `gh auth login` (as `STACK.md` → Read-only ops says), for speed. Rejected for now: the workstation's `ops` switch + `ops-read` (no check-runs query exists). Filed `~/workspace/workstation/infra/inbox/review-record-20261126-01.md`: a `gh checks <sha>` read, analysed for security first, and the owner's goal that the workstation also carry secure writes (e.g. creating a repo). Answer comes in that repo's `infra/outbox/` under the same name. It does not block this card.
- 2026-11-26: the owner stopped `gh auth login` partway (a broad token any agent running as them could use); nothing was stored (`gh auth status`: not logged in, `~/.config/gh/` empty). Found: global `credential.helper store` with a plain-text `~/.git-credentials` (contents not read). Owner decisions: GitHub steps go through the workstation's `ops` switch with a project-scoped token; **agents never `git push`** — the owner pushes. Filed `~/workspace/workstation/infra/inbox/review-record-20261126-02.md` (follows `-01`): an `aiglos-tech` ops project, a non-plain-text credential path for the owner's push, the check-runs read. **BLOCKED on its answer** in `infra/outbox/review-record-20261126-02.md`, or on the owner saying items 1–2 are in place; until the check-runs read exists, the owner pastes `gh pr checks` output. Resume at step 1.
- 2026-11-27: this side now keeps `backend/inbox/`. Filed `~/workspace/workstation/infra/inbox/review-record-20261127-01.md` asking the workstation to answer `-01` and `-02` there; until it has write access to that directory, look for the answers in its `infra/outbox/`.
- 2026-11-27: consumed the workstation's answers (`infra/outbox/review-record-20261126-01.md`, `-02.md`, both `NEEDS OWNER` for the check-runs read only). **Unblocked.** Steps 1–2 done by the owner in the browser, no token minted: `aiglos-tech/review-record` is private, Actions → Access = "Accessible from repositories in the 'aiglos-tech' organization", `main` pushed over SSH (`origin` = `git@github.com:aiglos-tech/review-record.git`; `origin/main` at 1bfa973). Not verified by a read: this machine has no `gh` login, by the owner's choice. **Verification route changed:** the owner pastes `gh pr checks` output or the check page's text and URL, and sends screenshots; the agent reads nothing from GitHub until the workstation's check-runs read (its TASK-046) exists. The test repo and its PR are the owner's to create in the browser. Next: step 3, once the owner names the test repo.
- 2026-11-27: test repo decided by the owner: a new private `aiglos-tech/review-record-test` (the brief names vovo-spaces or agada-tech-platform, but a private action is shared only inside its organisation; a fresh repo copies no product code). Added `.claude/settings.json` denying `git push` (bare, with arguments, and `git -C <dir> push`), from the workstation's harness binding. The Action is pinned to `1bfa973b06ab1bcea98ca58599889b573d64bf5a` (`origin/main`). Step 3 runs as the TASK-022 flow, since a record cannot name the commit that contains it: a code commit, then the record alone with `head_sha` = that commit. One record carries the folds (`\|`, `Missing alt on <img>`, `&` in a `ref` URL). Step 3a given: create the repo, add the workflow on `main`.
- 2026-11-27: step 3a done. `aiglos-tech/review-record-test` created (private, README), cloned to `~/workspace/review-record-test`; `main` = 8d1922c "Add the review-record check", pushed. Verified by reading the committed file (`git show HEAD:.github/workflows/review-record.yml`): `on: pull_request`, `checks: write` + `contents: read`, checkout then `aiglos-tech/review-record@1bfa973b…`. Step 3b given: a code commit on branch `test-run`.
- 2026-11-27: step 3b done. `test-run` = b6c5b053a6b1b77e795435c0124bc8cca59b1768 "Add hello.txt" (only `hello.txt`), pushed (`origin/test-run` matches). checked: the step-3c record (`head_sha` = b6c5b05, PR #1, `$schema` set, folds `\|`, `Missing alt on <img>`, `&` in a `ref` URL) — `node dist/cli/index.js validate`, `valid`. Step 3c given: commit the record alone, push, open the PR. Expect success, no stale warning, the "only later change is the record file" line.
- 2026-11-27: step 3c, first read (owner's screenshot of https://github.com/aiglos-tech/review-record-test/pull/1). PR #1 open, `test-run` → `main`, 2 commits: b6c5b05 "Add hello.txt", 5bc9892 "Add the review record" (head, green tick). "All checks have passed — 2 successful checks": the workflow job "review-record / review-record (pull_request)" successful in 7s, and the check run shown under the same suite with title "2 rounds · 1 material (1 fixed) · 3 advisory · 1/1 que…" — success, never failed. Not yet seen: the summary table (stale line, the folds). Asked for the check run's details page.
- 2026-11-27: step 3 result (owner pasted the check run page's text, PR #1, check "GitHub Actions / review-record", succeeded). **Pass:** conclusion success; title "2 rounds · 1 material (1 fixed) · 3 advisory · 1/1 questions answered"; **no stale warning**, and the line "Reviewed commit b6c5b05…; the only later change is the record file." (TASK-022 fold: pass); table rows as recorded; `Missing alt on <img>` and the reason "text with < > & must show as written." display as written (TASK-010 fold: pass); the row after them is visible; the `\|` row keeps four cells (TASK-002 fold: no split); `output.text` holds the record unchanged. **Fail:** the carded finding's `ref` shows `…issues?q=is%3Aopen&amp;label=bug`: `cell()` escapes `&` to `&amp;`, which GitHub decodes in text but not inside an autolinked URL. Filed TASK-028. **Also seen:** the summary `a \| b` displays as `a | b`, its backslash dropped (TASK-019 updated). Steps 4–5 go on at the same pin; after TASK-028 lands and is pushed, the owner re-pins and pushes once more, and the `&` criterion is re-checked here.
- 2026-11-27: TASK-028, TASK-019 and TASK-030 committed (c4208f0, b3615ad, 9d766dd; each rebuilt `dist/`). Step 4 and the re-check merged into one push: the owner pushes review-record `main` (9d766dd), then re-pins the test repo's workflow on `test-run` to `9d766dd0dec191b0e79bad0b3b7ddb0225a2d473`. That commit changes the workflow file, not the record, so the check must show the stale warning (step 4) while running the fixed code (`&` link whole, `a \| b` with its backslash). TASK-030's code-span case is checked at step 5's end, with a restored valid record holding a backslash in backticks.
- 2026-11-27: **step 4 + re-check, pass** (owner's screenshots, https://github.com/aiglos-tech/review-record-test/pull/1/checks?check_run_id=140658638449). Head 89a9a0b "Re-pin review-record to 9d766dd", 3 commits on PR #1; "GitHub Actions / review-record" succeeded; job green. **Stale warning shown:** "Stale review: the record reviewed commit b6c5b053…, but this pull request's head is 89a9a0b2faca63b6c17ea6b6dc257cc473d16e2b. Changes after the reviewed commit were not covered." **TASK-028 re-check, pass:** the carded ref renders as a blue link, text `…issues?q=is%3Aopen&label=bug` with a raw `&` (owner's click not yet reported). **TASK-019 re-check, pass:** summary shows `Split on a \| b in the parser`, backslash kept, one cell. `Missing alt on <img>` and `< > &` still as written; `output.text` unchanged. Running the fixed code is shown by the changed rendering. Step 5a given: break the record.
- 2026-11-27: step 5a, first read (owner's screenshot of PR #1). Head 3145214 "Break the record: kind bot", 4 commits. "All checks have passed — 1 neutral, 1 successful": the check run is **neutral**, "Review record is invalid"; the workflow job successful in 6s, so the job did not fail. Not yet seen: the error list on the check run's page — asked for it. Also seen: commit 5eef360 in review-record, whose message names `aiglos-tech/review-record-test#1`, shows on the PR as a cross-reference (harmless, both repos private).
- 2026-11-27: **step 5a, pass** (https://github.com/aiglos-tech/review-record-test/pull/1/checks?check_run_id=140663730975, head 3145214). Check run neutral, "Review record is invalid": "The review record at review-record.json does not match schema review-record/v1:" with the one error "/reviewer/kind must be one of: human, ai", then "This check never blocks: it is neutral until the record is fixed." Commit header shows a green tick; the job succeeded. Step 5b given: delete the record.
- 2026-11-27: **step 5b, pass** (https://github.com/aiglos-tech/review-record-test/pull/1/checks?check_run_id=140684876182, head 936d2d0 "Delete the record"). Check run neutral, "No review recorded": "No review record was found at review-record.json." then "This check never blocks: it is neutral until a reviewer writes the record." Commit green; the job succeeded. Step 5c given: a valid record again (`head_sha` 936d2d094f34f3426aa99aaa92e7521ef896a9f2, committed alone), with backslashes in backticks (TASK-030), `a\*b` in prose, and the `\|` / `&` rows — checked `valid` with `node dist/cli/index.js validate` (dist at 9d766dd). Next after it: step 6, the fork setup (README → Forks), for the TASK-025 fold.
- 2026-11-27: **step 5c, pass** (https://github.com/aiglos-tech/review-record-test/pull/1/checks?check_run_id=140687860399, head 840996b "Add the review record again", 6 commits). Success; no stale warning, and "Reviewed commit 936d2d09…; the only later change is the record file." **TASK-030 re-check, pass:** `a\d+` and `C:\Users\x` render as code with their backslashes, no `&#92;`. `Prose a\*b keeps its backslash` as written. The `\|` row and the `&label=bug` link still right; `output.text` unchanged. Steps 3–5 done; the job never failed in any run. Left: step 6, the fork setup (TASK-025 fold), which needs the owner's access decision first.
- 2026-11-28: step 6 route (owner: continue, the recommended one): for the test only, `aiglos-tech` allows forking private repos and running workflows from fork PRs (write tokens and secrets to fork PRs stay **off**); the owner forks `review-record-test` to their personal account. The base repo's `main` gets the README's two Forks workflows, the publish one pinned to `aiglos-tech/review-record@9d766dd0dec191b0e79bad0b3b7ddb0225a2d473` (`workflow_run` runs only from the default branch). The existing `review-record.yml` stays: on the fork PR it gets a read-only token, so it should log a warning and stay green — the README's first Forks sentence, seen live. Step 6a given: settings + the two workflows on `main`. Both settings go back off after step 6.
- 2026-11-30: **step 6a done.** Owner set the org's private-fork and fork-PR-workflow settings (write tokens and secrets to fork PRs off) and the repo's Allow forking. `review-record-test` `main` = 84e46a5 "Add the fork-safe review-record workflows", pushed. Verified by reading the committed files: upload on `pull_request`, `contents: read`, checkout + `upload-artifact` of `review-record.json`; publish on `workflow_run` of "review-record upload", `checks: write` / `contents: read` / `actions: read`, no checkout, `download-artifact` to the workspace root, `aiglos-tech/review-record@9d766dd…` with `sha` = the run's head SHA. Step 6b given: fork to the owner's account, a code commit then the record alone (`task_ref` set, since the Action cannot see the PR title here), PR to `aiglos-tech/review-record-test` `main`.
- 2026-11-30: step 6b, first read (owner's screenshot of https://github.com/aiglos-tech/review-record-test/pull/2, "Fork run", `theagester12345:fork-run` → `aiglos-tech:main`). Commits 75e10d1 "Add fork.txt", aeff057 "Add the review record" (head; record-only, `head_sha` = 75e10d1, read in the local fork clone). "All checks have passed — 2 successful checks": `review-record / review-record (pull_request)` 9s and `review-record upload / upload (pull_request)` 13s. **Not yet seen:** the `review-record` check run from the publish workflow; asked for the Actions tab's "review-record publish" run and the read-only job's warning.
- 2026-11-30: step 6b, second read (owner's screenshot, PR #2 after reload). "All checks have passed — 3 successful checks"; head aeff057 green. The third is the published check run, titled "1 round · 0 material (0 fixed) · 1 advisory · …" (the fork record's counts), listed as `review-record upload / review-record (pull_request)`: GitHub files the API-created run under the suite on that SHA, as at step 3. So the publish workflow ran from the base repo and wrote the check on the fork's head. **Not yet seen:** the check page body (no stale warning, the record-only line, task `TASK-006`) and the read-only job's warning; asked for both.
- 2026-11-30: **step 6b, pass** (https://github.com/aiglos-tech/review-record-test/pull/2/checks?check_run_id=142030685636, head aeff057). "GitHub Actions / review-record" succeeded. Title "1 round · 0 material (0 fixed) · 1 advisory · 0/0 questions answered". **No stale warning**; the line "Reviewed commit 75e10d11158d720662d0482be6d7dac57176958a; the only later change is the record file." So the artifact landed at the workspace root, and compare in the base repo resolved the fork's SHAs (TASK-025 fold: pass). Task row shows `TASK-006`, from `task_ref` (the PR title is not visible to this pattern, as the README says). "Attested by this repository, not proven." `output.text` holds the record unchanged. All three jobs green; the read-only `review-record (pull_request)` job carries 2 annotations, not read (not a criterion). Left: the owner's approval, then the owner turns the step-6 settings back off (org: private forking, fork-PR workflows; repo: Allow forking).

**Acceptance Criteria:**
- [x] Success, stale-warning and both neutral outcomes seen on a real private PR. URLs recorded here (§5.9).
- [x] The job never shows as failed in any run. — steps 3–5c, six runs, 2026-11-27; re-checked at step 6.
- [x] On the real check page, record text with `<`, `>` or `&` displays as written (TASK-010), and an issue URL with `&` in a finding's `ref` still links whole (fold from TASK-010's review).
- [x] A head whose only change since `head_sha` is the record shows no stale warning (fold from TASK-022).
- [x] In the fork setup (README → Forks), a fork PR whose last commit adds only the record shows no stale warning: the artifact lands at the workspace root and compare resolves the fork's SHA (fold from TASK-025). — passed 2026-11-30, PR #2, check_run_id 142030685636.
- [x] The owner approves the recorded results. — approved 2026-11-30. Teardown of the step-6 settings (close PR #2, delete the fork, untick repo Allow forking and fork-PR workflows, then the org's fork-PR workflows and private forking) was given the same day; not reported done at approval. **Done, owner's word 2026-11-30.** Verified by the agent: the fork is gone (`git ls-remote git@github.com:theagester12345/review-record-test.git` → "Repository not found") and the local fork clone is removed. The settings themselves are not readable from here (no `gh` login), so they rest on the owner's word.

**References:** BRIEF §5.9; `STACK.md` → User-run, Read-only ops.

---

### TASK-027: Batch D — no runtime dependencies, fork setup record-only exception (TASK-026, TASK-025)
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** Normal  
**Duration:** 2 hours (human pace; does not size the batch)  
**Category:** Backend  
**Depends On:** None  
**Summary:** One unattended BUILD of the last pre-v1 build work: runtime dependencies moved to dev, and the fork setup's record-only stale exception, reviewed and approved once at the end.  
**Batch:** TASK-026, TASK-025  
**Questions:** none  
**Review:** members carry their own reviews (TASK-026, TASK-025 self-review medium, none material); no cross-task review: no file shared but `backend/TASK.md`

**Outcome (2026-11-25):** both members approved at one review stop and committed in batch order: TASK-026 (c453896), TASK-025 (the commit carrying this card). Carded nothing. The owner accepted the recommended fold: TASK-025's live proof on a real fork PR goes onto TASK-006.

**Description:** Goal: *v1 ready for the owner's release check (BRIEF §5)*, the last build work before the real run.

**Readiness (SPEC, 2026-11-25 @ 8f4b622):** open cards 4, ready 3. Both members ready, premises run (each card's readiness block).

**Left out:** TASK-006, `Actor: agent+human` (every step is the owner's, and it is the testing step). TASK-019 depends on TASK-006.

**One list of two:** the members are disjoint (TASK-026: `package.json`, `package-lock.json`, `test/package.test.ts`, `dist/` checked unchanged; TASK-025: `README.md` only). A batch needs at least two cards, so they run as one list, TASK-026 first (it must leave `dist/` byte-identical; a changed bundle is its stop). No cross-task review is expected: no shared file.

**For the coordinator:** both members are tier **medium**. TASK-025 is docs only; its review gate still runs over the README diff.

**Acceptance Criteria:**
- [x] Each member is built, reviewed and snapshotted, or stopped with its reason on its card.
- [x] The batch report is written, then one review stop and *approve*, giving one commit per member in batch order.

**References:** `skills/batch-build/SKILL.md`; the members' cards.

---

### TASK-025: The record-only stale exception works in the fork setup
**Status:** COMPLETED
**Completed:** 2026-11-25
**Priority:** Normal
**Duration:** 1 hour
**Category:** Integration
**Depends On:** None
**Summary:** In the two-workflow fork setup, a record committed on its own after the review is not shown as stale, as it already is in the same-repo setup.
**Ready:** 2026-11-25 @ 8f4b622 — README and `run.ts` read at HEAD; open choice settled by SPEC (below)
**Source:** TASK-024 cross-task review (card (d), accepted by the owner at its review stop)
**Questions:** none
**Review:** self-review skill (medium) — none, 1 round (lanes A, B, E; 2 advisory dropped: a non-root record could also match by downloading to its folder, and a hostile artifact's extra files land in the empty workspace — the Action reads one path, as it did in the old subfolder)

**User's checks (2026-11-25):** the `## Forks` hunk read and approved at the batch TASK-027 review stop. The live proof on a real fork PR is folded onto TASK-006.

**Description:** TASK-022 clears the stale warning when GitHub's compare lists only the record file. It matches `files[0] === repoRelative(result.path)` in `src/core/run.ts` (`recordOnlySince`, `repoRelative` at l.44). In the fork pattern (README → Forks) the publish workflow downloads the artifact into `review-record-artifact/` and passes `path: review-record-artifact/review-record.json`, but compare lists `review-record.json`, so it never matches and every record committed last shows **Stale review**. The README says so today (end of `## Forks`). That publish workflow's `permissions:` also lacks `contents: read`, which the compare read needs on a private repo.

**Decision (SPEC, 2026-11-25): option (c), docs only.** The publish job has no checkout, so its workspace is empty. Download the artifact into the workspace root (`download-artifact` without `path:`, which defaults to `$GITHUB_WORKSPACE`), and the Action reads `review-record.json` at its default path. That is the same repo-relative path compare lists, so the existing match works with no code or contract change. Rejected: (a) a new optional Action input for the repo path (a contract addition for a case the docs can solve); (b) matching on the file name alone (looser: a same-named file elsewhere would clear a real stale warning). Owner may overrule at BUILD; (a) stays possible later, since an optional input grows v1 compatibly.

**Readiness (SPEC, 2026-11-25 @ 8f4b622):**
- checked: `recordOnlySince` (`src/core/run.ts`) returns true only for `status === 'ahead'`, one file, equal to `repoRelative(result.path)`; `repoRelative('review-record.json')` is `review-record.json`.
- checked: README → Forks: the upload job uploads `path: review-record.json`; the publish job sets `path: review-record-artifact` on download, and `path: review-record-artifact/review-record.json` on the Action; permissions are `checks: write`, `actions: read`; the "always shown as a **Stale review**" paragraph follows the safety note.
- checked: a single uploaded file is stored at the artifact's root, so downloading it to the workspace gives `./review-record.json`.
- untested: the fork workflows on GitHub, and that compare in the base repo resolves a fork's commit SHAs. Neither can run here; a real fork run is not in TASK-006. If it fails in use, the warning stays (the safe side), and a report reopens this.
- BUILD (2026-11-25): stamp `ready` per the listing; no earlier member touched `README.md` (TASK-026: `package.json`, `package-lock.json`, `test/package.test.ts`). Premises re-read in the working tree: unchanged.
- limit: a record kept at a non-root path (`reviews/r.json`) is uploaded as `r.json` and still never matches. State it in one sentence; not worth an input until someone hits it.

**Technical Constraints:** docs only; no source, no `action.yml` change. The publish job must still never check out the pull request's code: the workspace holds only the artifact. Tier **medium**.

**Files and ordered work steps:**
1. `README.md` → Forks, publish workflow: remove `path: review-record-artifact` from the `download-artifact` step; remove the Action's `path:` line (the default `review-record.json` is right); add `contents: read` to `permissions:`, with a comment that the compare read needs it.
2. Same section: replace the "always shown as a **Stale review**" paragraph with one saying the record-only exception applies when the record is at the repository root, and why the download goes to the workspace root (the job has no checkout, so nothing else is there).
3. Keep the "Why this is safe" paragraph true: the job still never checks out or runs the pull request's code.
4. Lint the two YAML blocks (`npx --yes yaml-lint` or `node -e` with a YAML parser already in `node_modules`, if any; else read them by eye) and say which was used.

**Acceptance Criteria:**
- [x] In the fork setup as the README shows it, the Action reads `review-record.json`, the path compare lists, so a record committed on its own is not shown as stale.
- [x] The publish workflow grants `contents: read` and still has no checkout.
- [x] The non-root limit is stated.

**Built (2026-11-25):** step 4's YAML lint was by eye: no YAML parser in `node_modules` or Python, and fetching `yaml-lint` with `npx` was refused by the session's permissions. The change removes two `path:` keys and adds one key at the indentation of its siblings; lane B also read both blocks as valid.

**References:** TASK-022; `src/core/run.ts`; README → Forks; batch report `backend/batches/TASK-024.md`.

---

### TASK-026: `npx review-record` installs no runtime dependencies it never uses
**Status:** COMPLETED
**Completed:** 2026-11-25
**Priority:** Normal
**Duration:** 1 hour
**Category:** Infrastructure
**Depends On:** None
**Summary:** `@actions/core`, `@actions/github`, `ajv` and `ajv-formats` move to `devDependencies`, so `npx review-record` installs only the self-contained bundle and starts faster.
**Ready:** 2026-11-25 @ 8f4b622 — packed CLI run with no `node_modules` (below)
**Source:** TASK-021 review (card (d), accepted by the owner at the TASK-024 review stop)
**Questions:** none
**Review:** self-review skill (medium) — none, 1 round (lanes A, B, E; advisory dropped: a `null` `dependencies` would make the new test throw, which still fails it, and npm rejects such a manifest)

**User's checks (2026-11-25):** none beyond the diff; approved at the batch TASK-027 review stop.

**Readiness (SPEC, 2026-11-25 @ 8f4b622):**
- checked: `package.json` l.28–33 lists exactly the four packages under `dependencies`.
- checked: `npm pack --pack-destination <scratch>`, extracted, then `node <scratch>/package/dist/cli/index.js validate test/fixtures/brief-example.json` run from `/tmp` (no `node_modules` above it) → `valid`, exit 0. The tarball holds only `LICENSE`, `README.md`, `package.json`, `dist/` and `schema/`. So the bundle needs none of the four at run time.
- untested: that `npm run build` leaves `dist/` byte-identical after the move (ncc resolves from `node_modules`, which `devDependencies` still fill). Step 3 checks it; a changed bundle is a stop.
- BUILD 2026-11-25 (batch TASK-027, first member): listing reads `ready`; no earlier member, no `after TASK-x` premise. Plane sync pending (no repo-root `.env`).
- BUILD: the lockfile change is only the root entry moving the four to `devDependencies` and `"dev": true` on their transitive entries; no version changed. `npm test` 235 passed, `npm run typecheck` clean. Structure gate: not structural (no component or edge moved).

**Description:** `package.json` (l.28–33) lists the four packages under `dependencies`, so `npx` installs them. Both entry points are bundled by ncc into `dist/` and need none of them at run time (TASK-021's reviewer ran the CLI from the packed tarball with no `node_modules`). Best done before the first `npm publish`.

**Technical Constraints:** dependency change, no source change. The Action runs `dist/action/index.js` with no install, so it is unaffected. Lockfile changes with it.

**Files and ordered work steps:**
1. `package.json`: move the four packages from `dependencies` to `devDependencies`; `npm install` to refresh `package-lock.json`.
2. `test/package.test.ts`: assert `dependencies` is absent or empty. Seen red first.
3. `npm run build`; confirm `dist/` is byte-identical (the bundle must not change).
4. `npm pack`, extract to a scratch folder, run `node <extracted>/package/dist/cli/index.js validate test/fixtures/brief-example.json` → `valid`.
5. `npm test`, `npm run typecheck`.

**Acceptance Criteria:**
- [x] `package.json` has no runtime `dependencies`; a test asserts it (`test/package.test.ts` → *has no runtime dependencies*, seen red first: 1 failed, then green).
- [x] `dist/` unchanged by the rebuild (sha256 of all 4 files identical before and after `npm run build`); the packed CLI prints `valid` (extracted tarball, run from the scratchpad with no `node_modules` above it, exit 0; packed `package.json` has no `dependencies`).

**References:** TASK-021; `package.json`.

---

### TASK-024: Batch C — 403 wording, schema URL, npm package, record-only commit not stale, agent README block (TASK-018, TASK-020, TASK-021, TASK-022, TASK-023)
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** High  
**Duration:** 1–1.5 days (human pace; does not size the batch)  
**Category:** Backend  
**Depends On:** None  
**Summary:** One unattended BUILD of the remaining pre-v1 work: the 403 wording, the schema's public URL, the npm-publishable package, the record-only commit that is not stale, and the README block for agents, reviewed and approved once at the end.  
**Batch:** TASK-018, TASK-020, TASK-021, TASK-022, TASK-023  
**Questions:** none  
**Review:** members carry their own reviews (TASK-020, TASK-022 self-review high; TASK-018, TASK-021, TASK-023 self-review medium); cross-task review of the shared files (independent reviewer; `dist/` rebuilt byte-identical) — 2 material / 4 advisory, 1 round (fixed in TASK-023's README: the fork setup never gets the record-only exception, now said in Forks, and filed as TASK-025; `npx` failing until publish and the unclaimed npm name: drop for the code, a release-order note in the plan; 4 advisories dropped)

**Outcome (2026-11-25):** all five members approved at one review stop and committed in batch order: TASK-018 (57c296a), TASK-020 (b24b634), TASK-021 (246c106), TASK-022 (3e22ad9), TASK-023 (the commit carrying this card). The owner accepted the recommended verdicts: the fork exception filed as TASK-025, the unused runtime dependencies as TASK-026.

**Description:** Goal: *v1 ready for the owner's release check (BRIEF §5)*, everything an agent can build before the real run.

**Readiness (SPEC, 2026-11-25):** open cards 7, ready 5 of the 5 members (TASK-021 reads `stale (uncommitted edits)` only because this session's `BRIEF.md`/`TASK.md` edits are uncommitted; its readiness was run at 450a254). TASK-023's `after TASK-020/021/022` premises are met earlier in this list.

**Left out:** TASK-006, `Actor: agent+human` (every step is the owner's). TASK-019 depends on TASK-006.

**One list, run serially:** every member except TASK-021 rebuilds `dist/`, and TASK-018, TASK-020, TASK-022 and TASK-023 all edit `README.md`. So the cards cannot split into disjoint lists. Five is within the day cap. Dependency chain: TASK-023 waits on the three before it; a stop in TASK-020, TASK-021 or TASK-022 skips TASK-023.

**For the coordinator:**
- TASK-022 is structural (a new GitHub endpoint on the client). Its member runs the structure gate's agent pass and renders `SYSTEM_MAP.md`; the human approval of the map is taken at this batch's review stop, so the report shows the rendered map.
- TASK-020 and TASK-022 change the public contract or the check's behaviour: review tier **high**. TASK-018, TASK-021 and TASK-023: **medium**.
- Commit `backend/BRIEF.md` and `backend/TASK.md` before starting, so every member reads `ready` at HEAD.

**Acceptance Criteria:**
- [x] Each member is built, reviewed and snapshotted, or stopped with its reason on its card.
- [x] The batch report is written, then one review stop and *approve*, giving one commit per member in batch order.

**References:** `skills/batch-build/SKILL.md`; the members' cards; master answer `~/workspace/ai-dev-workflow-pro/outbox/review-record-20261125-01.md`.

---

### TASK-023: README agent-instruction block for teams outside the AI Dev Workflow
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** High  
**Duration:** 1 hour  
**Category:** Backend  
**Depends On:** TASK-020, TASK-021, TASK-022  
**Summary:** The README has a block teams paste into `CLAUDE.md`, `AGENTS.md` or Cursor rules, telling any agent to write `review-record.json` to the schema URL, validate it with `npx review-record validate`, and commit it on its own.  
**Ready:** 2026-11-25 @ 450a254 — README read at HEAD; after TASK-020/021/022 (below)  
**Source:** BRIEF §2.4, §5.11 (master TASK-284)  
**Questions:** none  
**Review:** self-review (medium) — 1 material / 3 advisory, 2 rounds

**Build (2026-11-25, batch TASK-024):** `Ready:` read `stale (earlier members only)`: README.md. Re-checked against `git diff refs/batch/TASK-024/base refs/batch/TASK-024/TASK-022 -- README.md`: TASK-020 added the `$id` URL and the `$schema` bullet, TASK-022 the record-only exception in *Stale review*; both are what the block relies on. Premises run in the working tree: `package.json` is not `private`, `name`/`bin` are `review-record`; `npm run cli -- validate test/fixtures/brief-example.json` → `valid`; a record carrying `"$schema"` = the URL → `valid`; a record built only from the block's fields → `valid`. The README's install line still reads `github:<owner>`, so the section says `npx` works once the package is on npm. Review: the material finding was that the block named only `$schema`, `head_sha`, findings and questions, while the schema requires `schema`, `pr.repo`, `pr.number`, `reviewer`, `rounds`, `recorded_at` and each question's `answered`, and the schema URL is served only once the repo is public, so an agent could not look them up. Fixed by listing them in steps 1–3. Left: the `status` key is not named, and empty `findings`/`questions` are not said to be required (drop: step 4's validate names the missing key, and the re-review was on this round's own fix, so no further round); `head_sha` set before later fixes shows stale (drop: intended, the fixes were not reviewed).

**Readiness (SPEC, 2026-11-25 @ 450a254):**
- checked: the README's sections are Two halves (l.7), It never blocks (l.16), Setup (l.26), The record (l.71), What the check shows (l.106), Forks (l.118), Command-line tool (l.180), Trust (l.205). The block goes as a new `## For AI agents` section after `## The record`.
- after TASK-020: the URL is the schema's `$id`. after TASK-021: `npx review-record` is publishable (it works only after the owner's publish; the README says so). after TASK-022: a record committed on its own after the review does not show as stale. That is why the block says "on its own, as the last commit".
- checked: `npm run cli -- validate <file>` prints `valid` on a valid file (TASK-003). Use the printed word exactly in the block.

**Checks (2026-11-25):** the `## For AI agents` block read and approved at the TASK-024 review stop.

**Description:** Option 1 of the master's decision: the README tells agents what to do. The block is plain text, in a fenced block a team copies whole. It says what BRIEF §2.4 says, in that order: write the file at the repo root, with `"$schema"` set to the URL and `head_sha` the reviewed commit; record every finding (severity, and `fixed`, `carded` with `ref`, or `dropped` with `reason`) and every question with its answer; run `npx review-record validate review-record.json` and fix the file until it prints `valid`; commit the file on its own, as the last commit.

**Technical Constraints:** Docs only, no source. Nothing the block says may be untrue of the code at HEAD when this card is built: run the validate command it names and quote its real output.

**Files and ordered work steps:**
1. `README.md`: add `## For AI agents` after `## The record`. One sentence on why (agents write most records), then the fenced block, then one line on where to paste it.
2. Run `npm run cli -- validate test/fixtures/brief-example.json` and check that the block's "prints `valid`" matches.
3. If `## Built with the AI Dev Workflow` (l.211) says how the workflow's own agents write the record, leave it; the workflow side is the master's.

**Acceptance Criteria:**
- [x] The README has the block, naming the schema URL and `npx review-record validate review-record.json` (§5.11).
- [x] The block says to commit the record on its own, as the last commit.
- [x] The validate output quoted in the block matches the CLI.

**References:** BRIEF §2.4, §5.11; `README.md`.

---

### TASK-022: A head whose only change since the reviewed commit is the record file is not stale
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** High  
**Duration:** 3 hours  
**Category:** Integration  
**Depends On:** None  
**Summary:** When the only file changed between `head_sha` and the PR head is the record itself, the check shows no stale warning, so committing the record after the review does not mark every review stale.  
**Ready:** 2026-11-25 @ 450a254 — sites read at HEAD (below)  
**Source:** master answer `outbox/review-record-20261125-01.md` ("One thing to check"); owner decision 2026-11-25 (option: ignore the record's own commit); BRIEF §2.1, §2.2  
**Questions:** none  
**Review:** self-review skill, 5-lane fleet (high) — 1 material / 6 advisory, 2 rounds · structure gate: agent pass clean (`check-map.sh --side backend`), map rendered for the batch review stop

**Readiness (SPEC, 2026-11-25 @ 450a254):**
- checked: staleness is decided only in `src/core/to-check-run.ts` → `isStale(recordSha, headSha)` (l.56), called from `warningsOf` (l.72), which is synchronous and takes `(record, target)`. `toCheckRun(result, target)` is synchronous and called once, from `runReviewRecord` in `src/core/run.ts`.
- checked: `ChecksClient` (`src/github/checks-client.ts`) has one method, `createCheckRun`. Its comment says only the Checks API is called. The compare read below needs `contents: read`, which the Action already asks for (BRIEF §2.2), and no other permission.
- checked: `PublishTarget` (`src/types.ts:62`) is `{owner, repo, headSha, prTitle?}`.
- BUILD notes (2026-11-25):
  - Step 2: a third parameter `toCheckRun(result, target, recordOnlySince = false)`, not a `PublishTarget` field. The entry points build the target and never know this fact, and the default leaves every existing call unchanged.
  - Card corrected by the code: "a CLI path outside the repo never matches" was not true as written. The CLI shows the bare file name for a file outside any repo, so `/tmp/x/review-record.json` would match. `displayPath` now also returns `inRepo`, and the CLI's client refuses the compare for such a file, so it stays stale (test in `test/cli.test.ts`).
  - Not on the card, needed by the new method: both entry points build the client once at first use and reuse it (`src/action.ts`, `src/cli.ts`), so the compare and the write share one client.
  - Review fix: a rename is one compare entry with two paths. `changedFiles` lists `previous_filename` too, so a file moved onto the record path stays stale.
  - `backend/CLAUDE.md` (Domain Model, layer table, structural triggers) names the compare read; `backend/AGENTS.md` re-emitted.
- BUILD re-check (2026-11-25, batch TASK-024): listing read `stale (earlier members only): README.md`. `git diff refs/batch/TASK-024/base refs/batch/TASK-024/TASK-021 -- README.md`: TASK-018 and TASK-020 added one sentence each above `## What the check shows`, which moved to l.107 (its stale paragraph is l.117). The section itself is unchanged; the card holds. The three checks above still hold in the working tree.

**Checks (2026-11-25):** the updated system map (client: Checks write + compare read) approved at the TASK-024 review stop. Structure gate closed. The record committed last with no stale warning on GitHub is TASK-006's to see.

**Description:** An agent following the README block (TASK-023) commits `review-record.json` after reviewing, so the PR head is one commit past `head_sha`. Today that always shows **Stale review**. GitHub's compare endpoint (`GET /repos/{owner}/{repo}/compare/{base}...{head}`) lists the files changed between the two commits. If that list is exactly the record's path, and the compare `status` is `ahead`, the review covered everything else and is not stale. In every other case, including a failed read, keep today's warning: the read can only remove a warning, never hide a real change.

**Technical Constraints:**
- Injection: the read goes through the client seam, as a new method. The core never imports Octokit.
- One write, made last: the read happens before `createCheckRun`; a failed read is caught and means "stale".
- Never block: no new rejection path reaches an entry point. `runReviewRecord` still never rejects.
- **Structural:** a new GitHub endpoint (Repos → compare) on the client, so the structure gate applies. Update `SYSTEM_MAP.md`'s client description and the checks-client comment.
- Only when needed: call compare only for a valid record whose `head_sha` is not already a prefix of the head and is at least 7 characters. No extra call on the common path.
- Path match: compare's `filename` is repo-relative. Normalise the record path by removing a leading `./`. A CLI path outside the repo (absolute, or `..`) never matches, so it stays stale, as today.
- Compare returns at most 300 files. More than one file means stale anyway, so paging is not needed.

**Files and ordered work steps:**
1. `src/github/checks-client.ts`: add `changedFiles(owner, repo, base, head): Promise<{ readonly status: string; readonly files: ReadonlyArray<string> }>` to `ChecksClient`, implemented with `octokit.rest.repos.compareCommitsWithBasehead({ owner, repo, basehead: `${base}...${head}` })`. Update the comment about which APIs are called. Test in `test/github-client.test.ts` with the injected `fetch` (the URL called; files mapped from `filename`).
2. `src/types.ts`: add `readonly recordOnlySince?: boolean` to `PublishTarget`, or a separate parameter to `toCheckRun`. Pick the smaller change and say why on the card.
3. `src/core/run.ts` → `runReviewRecord`: after `loadRecord`, for a `valid` result that `isStale` would flag (export `isStale`, or a `needsCompare` helper, from `to-check-run.ts`), call `deps.client.changedFiles(...)` inside a try. Set the flag when `status === 'ahead'` and `files` is exactly `[normalised path]`. Any error leaves it unset.
4. `src/core/to-check-run.ts` → `warningsOf`: with the flag set, no stale warning; instead one plain line, not a warning: `Reviewed commit <sha>; the only later change is the record file.`, passed through `cell()`.
5. Every fake client in tests (`test/support/fake-action.ts`, `test/run.test.ts`, `test/never-fail.test.ts`, the CLI tests) gains `changedFiles`. Grep for `createCheckRun:` to find them all.
6. Tests, each seen red first, in `test/run.test.ts`: (a) record-only change → no stale warning and the "only later change" line; (b) record plus another file → stale; (c) compare rejects → stale, check still published; (d) status `diverged` or `behind` → stale; (e) `head_sha` equals the head → compare is not called; (f) never-fail: compare rejecting never makes the run reject (`test/never-fail.test.ts`).
7. `README.md` → `## What the check shows` (l.116): add the exception in one sentence.
8. `SYSTEM_MAP.md`: the client's description names the compare read. Render it, for the structure gate.
9. `npm test`, `npm run typecheck`, `npm run build`.

**Acceptance Criteria:**
- [x] `runReviewRecord` with a record-only change since `head_sha` → summary has no **Stale review** and has the "only later change" line.
- [x] Any other compare outcome, or a compare error → the stale warning as today, and the check is still published.
- [x] No compare call when `head_sha` already matches the head.
- [x] The never-fail test covers a rejecting compare.
- [x] README and SYSTEM_MAP updated; structure gate closed. (Agent pass done; the human approval of the map is taken at the batch review stop.)

**References:** BRIEF §2.1 (`head_sha`), §2.2; `src/core/to-check-run.ts`, `src/core/run.ts`, `src/github/checks-client.ts`; GitHub REST "Compare two commits".

---

### TASK-021: Make the package publishable to npm with the schema and the CLI
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** High  
**Duration:** 1 hour  
**Category:** Infrastructure  
**Depends On:** None  
**Summary:** `package.json` is no longer `private` and lists only what users need, so `npm pack --dry-run` shows the schema and the CLI and `npx review-record validate` will work once the owner publishes.  
**Ready:** 2026-11-25 @ 7a72f41 — re-checked: `package.json` and `STACK.md` unchanged since 450a254; the doc home changed only in docs. First stamped 450a254: `npm pack --dry-run` and `npm view` run (below)  
**Source:** BRIEF §2.3, §5.12 (master TASK-284)  
**Questions:** none  
**Review:** self-review skill (medium) — 0 material / 6 advisory, 1 round (lanes A, B, E); 2 advisories fixed in the new test (it said "only" but checked "contains", now exact and seen red against a `files` with `src/` added; one comment's reason corrected), 4 left with verdicts in the batch report  

**Build (BUILD, 2026-11-25, batch TASK-024):**
- `Ready:` stale (earlier members only): README.md, dist/*, schema — re-checked `git diff refs/batch/TASK-024/base refs/batch/TASK-024/TASK-020`: only the schema `$id`, README wording and the rebuilt bundle changed; `dist/cli/index.js` still starts with the shebang. Nothing this card rests on moved.
- `test/package.test.ts` seen red first against the old `package.json` (2 failed), green after.
- `npm pack --dry-run` (8 files, 725.3 kB packed): `LICENSE`, `README.md`, `package.json`, `dist/action/index.js`, `dist/action/package.json`, `dist/cli/index.js`, `dist/cli/package.json`, `schema/review-record.v1.json`. No tests, sources, doc home or workflow docs.
- `node dist/cli/index.js validate test/fixtures/brief-example.json` → `valid`, exit 0. Lane B also ran the CLI from the extracted tarball with no `node_modules`: it works.
- Structure gate: not opened (no edge moved); map check passes.
- Sync pending (no repo-root `.env`).

**Readiness (SPEC, 2026-11-25 @ 450a254):**
- checked: `package.json` has `"private": true`, `"version": "0.0.0"`, `"bin": {"review-record": "dist/cli/index.js"}` and no `files` field. `npm pack --dry-run` packs 141 files, 1.2 MB: the tests, the doc home, the workflow docs and the adapters included.
- checked: `dist/cli/index.js` starts with `#!/usr/bin/env node`, so `bin` works as is.
- checked: `npm view review-record` → E404, so the name is free today (the owner's publish can still lose it; not this card's risk).
- checked: `LICENSE` is at the repo root.

**Checks (2026-11-25):** none beyond the diff; approved at the TASK-024 review stop. `npx review-record` works only after the owner's `npm publish` (User-run).

**Description:** Option 2's second half: an agent anywhere runs `npx review-record validate review-record.json`. Publishing is the owner's command at release (`STACK.md` → User-run); this card only makes the package publishable and keeps it small. Leave `version` at `0.0.0`: the owner sets the release version.

**Technical Constraints:** No dependency change. Never run `npm publish` (User-run). `dist/cli/index.js` is self-contained (ncc), and the schema is bundled into it. `schema/` ships anyway, because BRIEF §2.3 and §5.12 require it for readers and tools.

**Files and ordered work steps:**
1. `package.json`: remove `"private": true`. Add `"files": ["dist/", "schema/"]` (npm always adds `README.md`, `LICENSE` and `package.json`). Add `"repository": {"type": "git", "url": "git+https://github.com/aiglos-tech/review-record.git"}` and `"homepage"` to the repo URL.
2. `test/package.test.ts` (new): read `package.json` and assert `private` is absent or false, and `files` includes `schema/` and `dist/`. Seen red first.
3. Run `npm pack --dry-run` and paste the file list on this card. It must list `schema/review-record.v1.json` and `dist/cli/index.js`, and nothing from the tests, the sources or the doc home.
4. `STACK.md` → User-run: add `npm publish` (owner, at release) if it is not listed.
5. `npm test`, `npm run typecheck`.

**Acceptance Criteria:**
- [x] `package.json` is not private and has a `files` list; a test asserts both.
- [x] `npm pack --dry-run` lists the schema and the CLI and nothing from the tests, the sources or the doc home; output recorded here.
- [x] `npm publish` is listed as User-run.

**References:** BRIEF §2.3, §5.12; `package.json`; `STACK.md` → User-run.

---

### TASK-020: Schema `$id` becomes its public URL; records may name it in `"$schema"`
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** High  
**Duration:** 1 hour  
**Category:** Backend  
**Depends On:** None  
**Summary:** The schema's `$id` is `https://raw.githubusercontent.com/aiglos-tech/review-record/main/schema/review-record.v1.json`, and a record that names it in `"$schema"` validates, so agents and editors can fetch the schema and check a record while writing it.  
**Ready:** 2026-11-25 @ 450a254 — premise run on a scratch copy (below)  
**Source:** BRIEF §2.1, §5.10 (master TASK-284, answer `outbox/review-record-20261125-01.md`)  
**Questions:** none  
**Review:** self-review (high) — 0 material / 4 advisory, 1 round

**Readiness (SPEC, 2026-11-25 @ 450a254):**
- checked: `$id` is `"urn:review-record:v1"` at `schema/review-record.v1.json:3`, and it is the only `urn:` reference in `src/`, `test/`, `schema/` and the README.
- checked: Ajv2020 (`strict`, `allErrors`, ajv-formats) compiles the schema with the URL as `$id`, and `test/fixtures/brief-example.json` validates both as is and with `"$schema"` set to the URL. Scratch probe, no repo file touched. The schema has no top-level `additionalProperties: false`, so no schema change beyond `$id` is needed.
- untested: that the URL resolves. It cannot until the owner makes the repo public in aiglos-tech (User-run, at release).
- re-checked (BUILD, batch TASK-024, 2026-11-25): stale on `README.md` from TASK-018 only. Its change is one sentence at l.69 (the 403 cause), outside `## The record`; step 3's anchors hold (section now l.71, field list l.92–104). No `after TASK-x` premises. Sync pending (no repo-root `.env`).

**Checks (2026-11-25):** approved at the TASK-024 review stop; the URL's org `aiglos-tech` and branch `main` were not corrected there, so they stand. The URL resolves only once the owner makes the repo public (User-run).

**Description:** Option 2 of the master's decision. `$id` is part of the public contract, so it changes freely only before v1 is tagged. The file name carries the major version, so the URL holds for every v1 release. `src/core/validate-record.ts:3` imports the schema as JSON, so the change reaches the bundle only through `npm run build`.

**Technical Constraints:** Contract change (tier **high**: public API contract). Edit v1 in place (no v1 is tagged; SESSION_LOG 2026-11-25). No new required field: `$schema` stays optional and is accepted under "unknown fields allowed". Do not add `"$schema"` to `properties`; strict mode does not need it.

**Files and ordered work steps:**
1. `test/schema.test.ts`: two tests, seen red first. (a) The schema's `$id` equals the URL. (b) The brief example with `"$schema"` set to the URL validates (§5.10). (b) passes today; say so on the card. It guards the "no `additionalProperties: false`" premise. Only (a) can be red first.
2. `schema/review-record.v1.json:3`: `$id` → the URL.
3. `README.md` → `## The record` (l.73): say the schema is served at the URL once the repo is public, and add a `$schema` bullet to the field list (l.92–104), worded as BRIEF §2.1.
4. `npm test`, `npm run typecheck`, `npm run build` (dist/ is committed).

**Acceptance Criteria:**
- [x] `schema/review-record.v1.json` `$id` is the URL; a test asserts it. (Seen red: `expected 'urn:review-record:v1'`.)
- [x] The brief example with `"$schema"` set to the URL validates; a test asserts it. (Passes before the change, as predicted: a guard for the no-`additionalProperties: false` premise, not a red-first test.)
- [x] The README names the URL and the `$schema` field.
- [x] `dist/` rebuilt; suite (212), typecheck green. Both bundles differ from TASK-018's snapshot by the inlined `$id` only.

**Review findings left (all advisory, verdict drop):** `$schema` not declared in `properties` (intended: the card's constraint); URL hard-codes `aiglos-tech` and `main` (decided by BRIEF §2.1; the owner checks it before the v1 tag); test (b) cannot go red (predicted above); URL literal duplicated in test, schema and README (asked for by the card). Scorers not run: no finding was material, each adjudicated against the card directly.

**References:** BRIEF §2.1, §5.10; `schema/review-record.v1.json`; `src/core/validate-record.ts`.

---

### TASK-018: Name both causes of a 403 in the "cannot write the check" warning
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** Normal  
**Duration:** 1 hour  
**Category:** Backend  
**Depends On:** None  
**Summary:** When GitHub refuses the check with a 403, the warning names both causes, a fork's read-only token or a job without `checks: write`, instead of only forks.  
**Ready:** 2026-11-25 @ 450a254 — sites read at HEAD, suite 210 green (below)  
**Source:** TASK-011 review (card d — owner said yes at the TASK-016 review stop)  
**Questions:** none  
**Review:** self-review (medium) — 1 material / 4 advisory, 2 rounds

**Build (2026-11-25, batch TASK-024 member 1):** `Ready:` read `ready` at start; no `after TASK-x` premises. The new `checks: write` assertion was seen red before the source change. Constant renamed `FORK_HINT` → `FORBIDDEN_HINT`. Review: fixed the hint's inline `permissions: checks: write` (not valid YAML as written; now "add `checks: write` under the job's `permissions:`"), and with it the fork/"otherwise" ambiguity and the README naming only a `permissions:` block (a read-only default token gets the same 403). Left: the three no-hint test names still say "fork hint" — drop, cosmetic, assertions still hold; a Dependabot run's read-only token would be sent to the `permissions:` fix — drop, niche and the hint is not wrong in general. Sync pending (no repo-root `.env`).

**Readiness (SPEC, 2026-11-25 @ 450a254):**
- checked: `FORK_HINT` is at `src/action.ts:16`, not l.17 (`FORBIDDEN = 403` is l.17), and is used once, at l.75. Step 2 below is corrected.
- checked: the 403 test is at `test/action.test.ts:121` and asserts `README` and `/fork/i` (l.134–135). Keep both words in the new wording, or that test goes red for the wrong reason.
- checked: the three no-hint tests (l.155–178) assert neither `fork` nor `README` on non-403 failures. They stay valid, since the hint text still appears only on a 403.
- checked: the README's permissions sentence is l.69 ("The Action runs on Node 24 and needs only `checks: write` and `contents: read`."), and `## Forks` starts at l.118. Step 3's sentence goes beside l.69, with the Forks paragraph (l.120) left as is.
- checked: `npx vitest run` → 210 passed at HEAD.

**Checks (2026-11-25):** none beyond the diff; approved at the TASK-024 review stop. The real 403 on a live PR is TASK-006's to see.

**Description:** Since TASK-011, the Action adds `FORK_HINT` only when the write fails with a 403. A same-repo workflow whose `permissions:` block leaves out `checks: write` also gets a 403 ("Resource not accessible by integration"), and is told about forks, which is the wrong fix. The hint should name both causes.

**Technical Constraints:** wording only; the 403-only rule from TASK-011 stays. The token stays redacted. Never-block unchanged.

**Files and ordered work steps:**
1. `test/action.test.ts` → the test "warns with the fork hint when the write is refused with a 403" (l.121): also assert the warning names `checks: write`. Seen red first.
2. `src/action.ts` → `FORK_HINT` (l.16): reword to name both causes, e.g. *"The token cannot write checks: on a pull request from a fork it is read-only (see README → Forks); otherwise give the job `permissions: checks: write`."* Rename the constant if it no longer fits (e.g. `FORBIDDEN_HINT`), and update its comment.
3. `README.md` l.69 (the permissions sentence, under the Action's inputs and outputs): add one sentence saying a job without `checks: write` gets a 403 and the same warning, and the job stays green.
4. `npm test`, `npm run typecheck`, `npm run build` (refreshes `dist/`).

**Acceptance Criteria:**
- [x] A 403 warning names both a fork's read-only token and a missing `checks: write`.
- [x] Every other failure still shows no hint (existing tests stay green).
- [x] README says a missing `checks: write` gives this warning.

**References:** TASK-011 `Review:` line; `src/action.ts`; README → Forks.

---

### TASK-016: Batch B — hex head_sha, size cap, HTML escaping, fork hint (TASK-017, TASK-008, TASK-010, TASK-011)
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** High  
**Duration:** 1–1.5 days (human pace; does not size the batch)  
**Category:** Backend  
**Depends On:** None  
**Summary:** One unattended BUILD of the hex-only `head_sha` rule, the record size cap, HTML escaping on the check page and the 403-only fork hint, reviewed and approved once at the end.  
**Batch:** TASK-017, TASK-008, TASK-010, TASK-011  
**Widened:** 2026-11-25 — TASK-017 joined, first in the list, on the owner's yes. It is a v1 contract narrowing, shares only `dist/` with the other members, and keeps the batch at 4, within the cap of 5. TASK-015 is approved and committed (`ef3ca1c`), so this batch can start. Members re-checked at `ef3ca1c` (each card's `Ready:` line).  
**Questions:** none  
**Review:** members carry their own reviews (TASK-017, TASK-008 `/code-review` high; TASK-010, TASK-011 `/code-review` medium); cross-task review of the shared files (independent reviewer, high) — none material / 1 advisory (dropped: escaping after the clip can grow the CLI summary to ~57k with every field set to `&`; still under the limit), 1 round

**Outcome (2026-11-25):** all four members approved at one review stop and committed in batch order: TASK-017 (47ccb6c), TASK-008 (00f5c94), TASK-010 (e6f8fb6), TASK-011 (the commit carrying this card). The owner accepted the recommended verdicts: the 403 hint wording filed as TASK-018, the backslash-pipe split filed as TASK-019, `&` in issue URLs folded onto TASK-006, escaped schema errors accepted, no upper length on `head_sha`.

**Description:** Goal: *v1 ready for the owner's release check (BRIEF §5)*, the second half. **Starts after TASK-015 is approved**, because it shares `dist/` with every TASK-015 member, and TASK-008 and TASK-010 edit `src/core/to-check-run.ts`, which TASK-013 rewrites. Readiness and the cards left out are as on TASK-015. Before this batch starts, the listing must read `ready` for each member. TASK-013's changes will make some stale, and the members' brief re-checks only what changed.

**Acceptance Criteria:**
- [x] Each member is built, reviewed and snapshotted, or stopped with its reason on its card.
- [x] The batch report is written, then one review stop and *approve*, giving one commit per member in batch order.

**References:** `skills/batch-build/SKILL.md`; the members' cards.

---

### TASK-011: Show the fork hint only when the cause is a fork
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** Low  
**Duration:** 2–4 hours  
**Category:** Integration  
**Depends On:** None  
**Summary:** The "cannot write the check" warning mentions forks only when the token is read-only or the PR comes from a fork, not on a server error, bad `sha` or empty token.  
**Ready:** 2026-11-25 @ ef3ca1c — re-checked after batch A: `run.ts` and `action.ts` untouched; README → Forks now l.118–120, still does not quote the warning; suite 181 green. Earlier: re-checked after TASK-012 (only `dist/cli` rebuilt and two README lines added below the parts named here; suite 132 green); first stamped a747bcb: Octokit error status probed through `runReviewRecord` (below)  
**Ready check (BUILD, 2026-11-25, batch TASK-016):** stale (earlier members only) — `git diff refs/batch/TASK-016/base refs/batch/TASK-016/TASK-010 -- README.md dist/`: README changed only the record-format `head_sha` lines (l.78, l.102–103); → Forks (now l.118–120) still does not quote the warning, so no README change. `dist/` changes are rebuilds of earlier members' source; `src/core/run.ts`, `src/action.ts`, `test/action.test.ts`, `test/run.test.ts` untouched by them. Card holds as written.  
**Source:** TASK-003 review (card d — owner decides)  
**Questions:** none  
**Review:** /code-review (medium) — 1 material / 5 advisory, 2 rounds (fixed: no test checked that the real Octokit client's error keeps a numeric `status`; verdicts: a 403 from a missing `checks: write` still shows the fork hint → card (d); rate-limit 403, `status` read from a pre-write error, outer-catch comment, status-less refusal test → drop)
**Checks at approve:** approved 2026-11-25 at the batch TASK-016 review stop; the 403-without-`checks: write` hint filed as TASK-018; no local check needed (covered by tests); suite 210 green at the end of the batch  

**Description:** `src/action.ts:13` `FORK_HINT` is appended to every not-published warning, as TASK-003's card specified. It misleads on a 5xx, a 422 from a bad `sha` input, or an empty token. Options: add it only on a 403 / "Resource not accessible by integration", or only when the PR's head repo differs from the base repo.

**Owner's decision (2026-11-25):** hint only on a 403. Note for the readiness check: `RunResult` (`src/core/run.ts`) carries only `error?: string`, so the HTTP status must travel from the client's caught error (Octokit's `RequestError.status`) to `src/action.ts:71` — the card must name how.

**Acceptance Criteria:**
- [x] Owner's choice recorded here.
- [x] Tests: 403 → hint; 500 / 422 / empty token → no hint; seen red first (5 new tests red, then 207 green; 210 with the review's client test).

**References:** TASK-003 `Review:` line.

**Readiness (SPEC, 2026-11-25 @ a747bcb):**
- checked: `createChecksClient` with a fetch stub returning 403 `Resource not accessible by integration`, 422 `No commit found for SHA` or 500 throws an Octokit `HttpError` with a numeric `.status` (403/422/500). It reaches `runReviewRecord`'s catch, and today only `error` (the message) survives — `RunResult` keys are `conclusion,published,error`. Scratch probe.
- checked: a client that cannot be built (empty token) throws a plain `Error` with no `status` → no hint, as decided.
- checked: the existing test "warns with the fork hint…" (`test/action.test.ts:121`) throws a plain `Error('Resource not accessible by integration')` with no `status`. Under this card it must throw an error carrying `status: 403`, or it goes red for the wrong reason.

**Files and ordered work steps:**
1. `src/core/run.ts`: `RunResult` gains `readonly status?: number` (the HTTP status of a failed write, when the client gave one). In the catch, read it with a duck-typed guard (`typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number'`) and spread it in only when present. The core keeps no Octokit import (SYSTEM_MAP → github client ↔ core seam).
2. `src/action.ts`:
   - line 71: append `FORK_HINT` only when `result.status === 403`.
   - line 75 (the outer catch, nothing was written): drop the hint. That path is an unexpected error, never a read-only token.
3. Tests first, seen red, in `test/action.test.ts`:
   - A client rejecting with `Object.assign(new Error('Resource not accessible by integration'), { status: 403 })` → the hint is present.
   - `status: 500`, `status: 422` and `createClientThrows` → the warning has no `fork` and no `README`.
   - `test/run.test.ts`: `status` is passed through on 403, and absent for a plain `Error`.
   - `never-fail` stays green.
4. `npm run build`, then commit both `dist/` bundles. The CLI imports `run.ts`, so `dist/cli` changes too.
- `README.md` → Forks (line 114) does not quote the warning, so no README change.
- Not structural: one field added inside the core's result, and the seam is untouched.

**Build notes (2026-11-25):** `RunResult.status` added, read in `runReviewRecord`'s catch by a duck-typed `statusOf()`; `src/action.ts` appends `FORK_HINT` only when `result.status === 403`, and the outer catch drops it. Beyond the card's test list: the outer-catch path got its own no-hint test (`repoThrows`), and — from the review — `test/github-client.test.ts` now asserts the real client rejects with a numeric `status` (403/422/500), seen red by asserting a string status. `dist/` rebuilt.

**Left for *approve* (not filed yet):** *card (d)* — a same-repo workflow whose token lacks `checks: write` also gets a 403 ("Resource not accessible by integration"), and is told about forks. Proposed: word the 403 hint to name both causes (a fork's read-only token, or a missing `checks: write` permission), pointing at a README section that covers both. Owner decides; it changes the warning's wording, which this card did not specify.


---

### TASK-010: Neutralise HTML in record text on the check page
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** Normal  
**Duration:** 2–4 hours  
**Category:** Backend  
**Depends On:** None  
**Summary:** Text from the record (findings, summary) shows as written on the check page, never as live HTML that can hide part of the summary.  
**Ready:** 2026-11-25 @ ef3ca1c — re-checked after batch A: `cell()` l.15; the three bypasses still bypass — `expectedRepo` l.59/65, `target.headSha` in the stale warning l.62, `tooLarge` l.163; TASK-013 added Ref / reason cells through `cell()` and `f.status` (enum, safe); suite 181 green. Earlier: re-checked after TASK-012 (only `dist/cli` rebuilt and two README lines added below the parts named here; suite 132 green); first stamped a747bcb: every summary/text interpolation listed (below); GitHub's rendering left to TASK-006  
**Ready check (BUILD, 2026-11-25, batch TASK-016):** stale (earlier members only) — re-checked `src/core/to-check-run.ts` against `refs/batch/TASK-016/base..TASK-008`: the three bypasses still bypass (`expectedRepo` l.65, `target.headSha` in the stale warning l.62, `tooLarge` l.174); TASK-008's new `truncatedNote` (l.112) routes `path` through `cell()` as premised, but puts `target.headSha` in raw — the same value as the stale warning's, so it is routed through `cell()` too (step 2). `test/to-check-run.test.ts` changes from TASK-017/008 touch fixtures and the truncation note only.  
**Source:** TASK-002 review (card d — owner decides how)  
**Questions:** none  
**Review:** /code-review (medium) — 0 material / 6 advisory, 1 round (verdicts: code-span display drop, owner's trade-off; `&` in URL autolinks fold → TASK-006; `\|` split card; Markdown injection, escaped-length budget, fence-unescaped test drop)
**Checks at approve:** approved 2026-11-25 at the batch TASK-016 review stop; the owner accepted escaped schema errors (`&gt;=`, shown as `>=`); backslash-pipe split filed as a card; `&` in issue URLs folded onto TASK-006; no local check needed (covered by tests)  

**Description:** `src/core/to-check-run.ts` puts record strings into the Markdown summary through `cell()` (line 15), which only escapes `|`. Text like "Missing alt on <img>" or an unclosed `<details>` renders as markup and can swallow the rest of the summary. Escaping to entities shows them literally inside code spans, so the method is a trade-off for the owner: entity-escape `<` `>` `&` outside code spans, wrap values in code spans, or strip tags.

**Owner's decision (2026-11-25):** entity-escape `<` `>` `&` in record text placed in the summary (the table cells are not code spans, so the text shows as written). Not code spans, not stripping.

**Acceptance Criteria:**
- [x] Owner's choice recorded here.
- [x] A record with `<details>` and `<img>` in finding text produces a summary where every row stays visible; test seen red first (5 new tests red, then 201 green).

**References:** TASK-002 `Review:` line.

**Readiness (SPEC, 2026-11-25 @ a747bcb):**
- checked: every reviewer-written string reaches the summary through `cell()` (`src/core/to-check-run.ts:15`): reviewer, tier, task, `recorded_at`, finding summaries, head SHA, repo, the paths in the missing and invalid summaries, and each invalid-record error. Node 24's `JSON.parse` errors quote a snippet of the file, so they carry record text too. So escaping inside `cell()` covers all of them.
- checked: three interpolations bypass `cell()` and hold text that is not GitHub's own:
  - `expectedRepo` in the repo-mismatch warning (line 46). The CLI's `--repo` pattern `[^/\s]+` lets `<` and `>` through.
  - `target.headSha` in the stale warning (line 51). The CLI's `--sha` is free text.
  - `path` and `headSha` in `tooLarge` (line 148), which lands in `output.text`. GitHub renders that as Markdown too.
- Untested here: how GitHub's check page treats `&lt;` inside a table cell. Standard Markdown shows `<`. Folded onto TASK-006, which checks it on the real page.
- after TASK-013: the new `ref` and `reason` cells go through `cell()`, so they are covered. after TASK-008: the new truncation note's path goes through `cell()`.

**Files and ordered work steps:**
1. `src/core/to-check-run.ts` `cell()`: flatten line breaks, clip to `MAX_CELL`, **then** escape `&` → `&amp;` (first), `<` → `&lt;`, `>` → `&gt;`, then `|` → `\|`. The clip goes first so a cut can never fall inside an entity. Update the comment's *why*: HTML in a reviewer's text would render, and could swallow the rest of the summary.
2. Route `expectedRepo`, `target.headSha` (stale warning) and `tooLarge`'s `path` and `headSha` through `cell()`.
3. Tests first, seen red, in `test/to-check-run.test.ts`:
   - A record whose finding summary is `Missing alt on <img src=x onerror=alert(1)>`, whose reviewer name contains `<details>`, and with a second finding after it → the summary holds no raw `<` from the record, `&lt;img` is present, and both finding rows are present.
   - A `target` with repo `<b>x</b>` → escaped in the mismatch warning.
   - A finding with `&amp;` already in it → shown as `&amp;amp;`, so the text displays exactly as written.
   - The existing `|` / newline / backtick test still passes.
4. `npm run build`, then commit both `dist/` bundles.
- Not structural.

**Build notes (2026-11-25):** `cell()` now flattens, clips, then escapes `&` `<` `>` and `|`. Routed through `cell()`: `expectedRepo`, `target.headSha` in the stale warning, `tooLarge`'s path and SHA, and the SHA in TASK-008's `truncatedNote` (same value, same bypass — the card's step 2 in spirit). Consequence the card did not list: invalid-record errors also go through `cell()`, so Ajv's `must be >= 1` is sent as `&gt;=` (displays `>=`); the one assertion on it was updated. `cell()`'s comment names the code-span trade-off.

**Left for *approve* (not filed yet):** *card* — a backslash before a pipe (`a\|b`) still splits a table cell: `cell()` turns it into `a\\|b`, and GFM reads `\\` as an escaped backslash and the `|` as a delimiter (pre-existing, outside this card's escape list; breaks the comment's own promise). *fold → TASK-006* — check on the real page that an issue URL with `&` in `ref` still links whole.

---

### TASK-008: Cap the record file size so a huge file cannot fail the job
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** High  
**Duration:** 2–4 hours  
**Category:** Backend  
**Depends On:** None  
**Summary:** A record file over a fixed size, or with too many schema errors, concludes `neutral` with a plain reason instead of running Node out of memory.  
**Ready:** 2026-11-25 @ ef3ca1c — re-checked after batch A (TASK-013/014/009): `load-record.ts` and `constants.ts` untouched; in `to-check-run.ts` `MAX_ERRORS` l.4, `TRUNCATED_NOTE` l.10, `tooLarge` l.163, `…and N more` l.194 (lines moved, logic unchanged); test l.108; suite 181 green. Earlier: re-checked after TASK-012 (only `dist/cli` rebuilt and two README lines added below the parts named here; suite 132 green); first stamped a747bcb: memory measured, error cap found already built (below)  
**Source:** TASK-001 review (card c — never-block risk, reproduced by the reviewer)  
**Questions:** none  
**Review:** /code-review (high) — 0 material / 7 advisory, 1 round
**Checks at approve:** approved 2026-11-25 at the batch TASK-016 review stop; review drops accepted (the "does not match schema" heading for an over-cap file not carded); optional local validate check not run by the user; suite 210 green at the end of the batch  

**Description:** `src/core/validate-record.ts:13` compiles Ajv with `allErrors: true`, and `src/core/load-record.ts` reads the whole file with no size limit. The TASK-001 reviewer measured 379 MB of heap for a 1.5 MB invalid file; a large enough one exhausts memory and fails the job, breaking the never-block rule (`CLAUDE.md` → Critical Rules 8). **Fold (TASK-002 review):** `toCheckRun`'s truncation note says the full record is in the check's details, but a record big enough to truncate the summary is usually too big to embed, so `text` holds only the "too large" note — fix that wording with the size decisions.

**Owner's decision (2026-11-25):** byte cap **256 KB** (262,144 bytes) — about 5× a very large real record. Error list shown capped at **50** with "…and N more" — already `MAX_ERRORS = 50` in `src/core/to-check-run.ts:4`; the memory risk is Ajv collecting errors on a huge file, which the byte cap bounds.

**Technical Constraints:** check size before parsing (via the injected `ReadFile` or a stat collaborator — injection rule); never `failure`.

**Acceptance Criteria:**
- [x] A file over the cap → `neutral`, summary names the cap; test seen red first.
- [x] Error list capped at N with "and M more"; test.
- [x] Truncation note wording matches what `text` actually holds.

**References:** TASK-001 / TASK-002 `Review:` lines; `backend/batches/TASK-007.md` (local).

**Build notes (BUILD, 2026-11-25, batch TASK-016):**
- Ready check: `stale (earlier members only)` — TASK-017 changed only the fixture's `head_sha` assertion (`test/load-record.test.ts:54`) and a test title (`test/to-check-run.test.ts:119`); nothing this card names. Line refs above still hold.
- Correction to the card: three existing `toCheckRun` tests fed records over 256 KB through the real loader (the 70,000-finding backtick record, the 200,000-character field, `hugeRecord()` at 3,000 findings), which the cap now refuses. The first two now build the `valid` result directly (`validResult`), since the mapper must still bound any valid result; `hugeRecord()` drops to 1,000 findings (166 KB), still too large to embed and to fit the table.
- AC 2: no new code; covered by `test/to-check-run.test.ts` ("…and 20 more").
- Not structural: inside the core box.

**Readiness (SPEC, 2026-11-25 @ a747bcb):**
- checked: `loadRecord` on an invalid record of 480 KB (8,192 bad findings, 24,584 errors) → heap +7 MB, 15 ms; on 1.9 MB (98,312 errors) → +27 MB, 55 ms — `node --expose-gc --import tsx`, scratch probe. The reviewer's 379 MB was **not** reproduced with this shape (the shape it used isn't on record); the 256 KB cap bounds the work either way.
- checked: the error-list cap already exists — `MAX_ERRORS = 50` (`src/core/to-check-run.ts:4`), `- …and N more` (line 178), tested (`test/to-check-run.test.ts:106`). AC 2 needs no new code; confirm the test and tick it.
- checked: `TRUNCATED_NOTE` (`to-check-run.ts:10`) always says "the full record is in the check's details", but `validText` replaces the embed with the too-large note whenever the body is over 60,000 characters, so the note is wrong exactly when the table is long enough to truncate.
- Decided here (cheap to undo): the size check lives in the **core** (`loadRecord`, after the read and before `JSON.parse`), so both entry points get it with no new collaborator, and a file over the cap is `invalid` with a plain error, not a new `LoadResult` kind (no type ripple). Accepted residual: a file over the cap is still read whole before it is refused; one over Node's string limit (~512 MB) makes `readFile` throw, which `loadRecord` already turns into `invalid` — untested (a 512 MB fixture is not worth it).

**Files and ordered work steps:**
1. `src/core/constants.ts`: `export const MAX_RECORD_BYTES = 262_144;` with a *why* comment: about 5× a very large real record, and it bounds Ajv's `allErrors` work.
2. `src/core/load-record.ts` (after line 22): `Buffer.byteLength(raw, 'utf8') > MAX_RECORD_BYTES` → `{ kind: 'invalid', path, errors: [`file is ${kb} KB, over the 256 KB limit for a review record`] }`.
3. `src/core/to-check-run.ts`: in the `valid` branch, compute `text` before the summary and pass `embedded: boolean` (whether `text` holds the fenced record) into `validSummary`. The truncation note then reads either the current wording, or `Table truncated — the record is too large to embed; read <path> at <headSha>.` through `cell()`.
4. Tests first, seen red:
   - `test/load-record.test.ts`: a file of 256 KB + 1 byte → `invalid` with `256 KB` in the error; exactly 256 KB → parsed normally.
   - `test/to-check-run.test.ts`: a record that truncates the table and is too large to embed → the note names the path, not "details"; one that truncates but still embeds → the current wording.
   - `test/never-fail.test.ts`: add the over-cap case.
5. `npm run build`, then commit `dist/action/index.js` and `dist/cli/index.js`.
- Not structural: the work stays inside the core box.

---

### TASK-017: `head_sha` must be a hex commit SHA
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** High  
**Duration:** 1–2 hours  
**Category:** Backend  
**Depends On:** None  
**Summary:** A record whose `pr.head_sha` is not hexadecimal (`main`, or a SHA with a trailing newline) is invalid, with a plain error, instead of passing and always showing as stale.  
**Ready:** 2026-11-25 @ ef3ca1c — hex pattern probed on a schema copy; brief example conflict found and settled by the owner (below)  
**Source:** fixes TASK-009 (review finding, verdict *card (d)*, owner said yes at TASK-015's review stop, 2026-11-25)  
**Questions:** none  
**Review:** /code-review (high) — 0 material / 3 advisory, 1 round. Left: no length cap on `head_sha` (drop — the card narrows the character set only, and a doubled SHA is a hypothetical edge; the owner can still ask for `{1,64}` before v1 is tagged); the hex pattern repeated as a constant in `validate-record.ts` (drop — matches `NOT_BLANK_PATTERN`, and the exact-message tests catch drift); CLI `publish --sha` is free text (pre-existing, out of scope; drop — GitHub's API refuses a non-SHA `head_sha`, so no misleading check is posted)
**Checks at approve:** approved 2026-11-25 at the batch TASK-016 review stop; the owner accepted no upper length on `head_sha` (drop); optional local validate check not run by the user; suite 210 green at the end of the batch  

**Description:** Since TASK-009, `pr.head_sha` only has to be non-blank (`pattern: "\\S"`). A branch name or a SHA with stray whitespace validates, and `isStale` in `src/core/to-check-run.ts` (~l.61) then compares it with the PR's head and always reports the review as stale. That is a misleading check, not a useful one. Tightening the pattern is a narrowing of v1, so it must land before v1 is tagged (ARCHITECT → Contract stability); after that it would be a v2.

**Technical Constraints:** v1 is edited in place (same reasoning as TASK-013's SESSION_LOG entry: nothing is tagged yet). Keep the existing rule that a shorter-than-7 prefix still validates but shows as stale — only the character set narrows. One error per bad value, as TASK-013/TASK-009 established (no second keyword beside the pattern).

**Build check (BUILD, 2026-11-25):** listing read `ready`, first member, nothing earlier to re-check; no `after TASK-x` premises.

**Readiness (SPEC, 2026-11-25 @ ef3ca1c):**
- **Premise failure found and settled.** The brief's §2.1 example has `"head_sha": "abc123…"`, ellipsis included, and §5.1 requires it to validate. TASK-001 had left out a hex pattern for exactly that reason, so a hex rule alone would turn §5.1 red. **Owner's decision (2026-11-25):** the example gets a real 40-character SHA, `9f2c4e1a7b3d5f60812c3e4d5a6b7c8d9e0f1a2b`. BRIEF §2.1 is updated, and its `head_sha` rule now says hex only, with a revision note at the top. The steps below carry the change into the fixture and the README.
- checked: on a copy of the current schema with `pattern: "^[0-9a-fA-F]+$"`, under Ajv2020 strict + `allErrors` (scratch probe):
  - Valid: the new example SHA, `ABC1234`, `abc`.
  - Invalid, with exactly one error each (`/pr/head_sha … must match pattern`): `main`, `abc1234\n`, ` abc1234`, `""`, `abc123…`.
- checked, the uses of `abc123…`:
  - `test/fixtures/brief-example.json:3` (must stay the brief example verbatim).
  - `test/load-record.test.ts:54`, which expects `'abc123…'`.
  - `test/to-check-run.test.ts:119`, whose test name mentions it. It still holds, because the new SHA differs from the test `HEAD` (`abc1234def5678…`), so the example still shows as stale.
  - `README.md:78`.
  - `abc123` (no ellipsis) in `test/support/build-record.ts:8` and three invalid fixtures is already hex, so no change.
- checked: README lines 102–103 describe `head_sha`. Line 103 lists it among the "must not be blank" fields, which stays true but becomes redundant.
- checked: the board did not read this card's paths, because the header said `Work steps`. Renamed to `Files and ordered work steps`, so the listing can tell when the card goes stale.

**Files and ordered work steps:**
1. `schema/review-record.v1.json` → `properties.pr.properties.head_sha`: replace `"pattern": "\\S"` with `"pattern": "^[0-9a-fA-F]+$"`; update its `description` (hex characters only; full SHA or a prefix of at least 7; shorter shows stale). This also rejects `""` and whitespace, so blank is still covered. Keep the words `at least 7 characters`: `test/schema.test.ts:186` checks for them.
2. `src/core/validate-record.ts` → `describeMessage`: add a case so a failed pattern equal to that hex pattern reads `must be a hexadecimal commit SHA` (follow the `NOT_BLANK_PATTERN` constant's shape).
3. `test/fixtures/brief-example.json:3`: `head_sha` → `9f2c4e1a7b3d5f60812c3e4d5a6b7c8d9e0f1a2b` (the BRIEF §2.1 example verbatim). `test/load-record.test.ts:54`: expect the new SHA. `test/to-check-run.test.ts:119`: rename the test, dropping `(abc123…)`.
4. `test/schema.test.ts`:
   - The `/pr/head_sha` row in the blank-field table (l.137) now expects the hex message, not `must not be blank`.
   - Add cases: `main`, `abc1234\n` and ` abc1234` rejected with one error each; `ABC1234` and a 40-char SHA accepted; `abc` still accepted (stale is handled elsewhere).
   - The `empty head_sha` row (l.83) still rejects.
   - Seen red first.
5. `README.md:78`: the example's `head_sha` → the new SHA. Line 102: say hex characters only. Line 103: drop `head_sha` from the not-blank list, since the hex rule covers it.
6. `npm run build` (both bundles embed the schema).

**Acceptance Criteria:**
- [x] `head_sha: "main"` → neutral check, one error `/pr/head_sha must be a hexadecimal commit SHA`.
- [x] A full or 7+ character hex SHA, either case, validates; a shorter hex prefix still validates and shows stale.
- [x] Tests seen red before the schema change; `npm test` and `npm run typecheck` green; `dist/` rebuilt.

**References:** TASK-009 card (its `Review:` line); `schema/review-record.v1.json`; `src/core/validate-record.ts`; BRIEF §2.1.

---

### TASK-015: Batch A — contract and CLI before v1 (TASK-013, TASK-014, TASK-009)
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** Critical  
**Duration:** 1.5–2 days (human pace; does not size the batch)  
**Category:** Backend  
**Depends On:** None  
**Summary:** One unattended BUILD of the finding-status schema change, the CLI missing-file refusal and the schema strictness fix, reviewed and approved once at the end.  
**Batch:** TASK-013, TASK-014, TASK-009  
**Questions:** none  
**Review:** members carry their own reviews (each Claude Code `/code-review`, high); cross-task review of the shared files (independent reviewer, high) — none material / none advisory, 1 round
**Checks at approve:** batch approved 2026-11-25; members committed in order  

**Outcome (2026-11-25):** all three members approved at one review stop and committed in batch order — TASK-013 (fe1ea5b), TASK-014 (fdf0078), TASK-009 (the commit carrying this card). The owner accepted TASK-014's review widening of "missing file" beyond ENOENT, and said yes to the `head_sha` hex card from TASK-009's review (filed as TASK-017). Each member ran in its own sub-agent; the machine was held awake throughout.

**Description:** Goal: *v1 ready for the owner's release check (BRIEF §5)*, the first half. Each member is built in a fresh context with its own review gate (high tier: schema contract, token handling), with one review stop after the last ([`skills/batch-build`](../skills/batch-build/SKILL.md)).

Readiness (2026-11-25 @ 5ee496f): 7 open cards, 6 ready, 0 not ready. All six BUILD cards have had their premises run (scratch probes recorded on each card). TASK-009's `after TASK-013` premise is met earlier in this list.

Left out: **TASK-006**, which is `Actor: agent+human` with user-run steps (repo, settings, pushes) and runs last, on the finished code.

Why two batches, one after the other: every card rebuilds `dist/` (both bundles embed the schema or the CLI), and TASK-013 and TASK-014 both edit `README.md`. So no two cards are disjoint, and they can't run in parallel sessions. Six cards is over the daytime cap of 5, so they're split 3 + 3, in plan order. This batch holds the contract changes, which must land before v1 is tagged. **TASK-016 runs after it.** A stop early here skips every later member, since all of them share `dist/`. No `IN_PROGRESS` card to start after.

**Acceptance Criteria:**
- [x] Each member is built, reviewed and snapshotted, or stopped with its reason on its card.
- [x] The batch report is written, then one review stop and *approve*, giving one commit per member in batch order.

**References:** `skills/batch-build/SKILL.md`; the members' cards.

---

### TASK-009: Schema strictness before v1 ships
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** High  
**Duration:** 2–4 hours  
**Category:** Backend  
**Depends On:** TASK-013  
**Summary:** Decide and apply, before release, whether required text fields reject whitespace only, and make enum/const errors name the allowed values.  
**Ready:** 2026-11-25 @ 5ee496f — re-checked after TASK-012 (only `dist/cli` rebuilt and two README lines added below the parts named here; suite 132 green); first stamped a747bcb: Ajv error params probed; rests on TASK-013 (`after TASK-013` below)  
**Source:** TASK-001 review (card d — owner decides; one-way door after release), TASK-005 review (fold)  
**Questions:** none  
**Review:** Claude Code `/code-review` skill (high) — 0 material / 5 advisory, 1 round. Structure gate: not structural.
**Checks at approve:** approved 2026-11-25 at the batch review stop; the review's head_sha finding filed as TASK-017; optional local validate check not run by the user; suite 181 green  

**Description:** In `schema/review-record.v1.json`, `reviewer.name`, `summary`, `question` and `pr.head_sha` accept whitespace-only strings (`minLength: 1`). After v1 ships the schema may only gain optional fields, so tightening is possible only now. Also: Ajv enum/const errors say "must be equal to one of the allowed values" without naming them (`src/core/validate-record.ts`). **Fold (TASK-005 review):** the `head_sha` description in the schema does not state the 7-character stale-match rule the code uses.

**Owner's decision (2026-11-25):** reject whitespace-only values on the required text fields (`reviewer.name`, `findings[].summary`, `questions[].question`, `pr.head_sha` — the four `minLength: 1` sites in the schema), e.g. `pattern: "\\S"` beside `minLength: 1`. Depends on TASK-013 (added 2026-11-25): same schema block and fixtures; TASK-013 already applies this rule to its new `ref` and `reason` fields, so this card covers the four existing fields only.

**Technical Constraints:** schema change stays v1-compatible only if done before release.

**Acceptance Criteria:**
- [x] Owner's decision recorded on this card.
- [x] Schema, types and fixtures updated; tests for each tightened field seen red first. (Types unchanged: the four fields stay `string`. No fixture needed a change: none has a blank field; the new tests build records with `buildRecord`. 8 new tests seen red before the schema and validator edits.)
- [x] Enum/const errors list the allowed values; `head_sha` description states the stale rule.

**References:** TASK-001, TASK-005 `Review:` lines; ARCHITECT.md → Contract stability.

**Readiness (SPEC, 2026-11-25 @ a747bcb):**
- checked: today `validateRecord` accepts `reviewer.name: " "`, and reports `/schema must be equal to constant` and `/reviewer/kind must be equal to one of the allowed values`, naming neither value — scratch probe.
- checked: Ajv 8 puts the values on the error. `enum` → `params.allowedValues` (array); `const` → `params.allowedValue`; `pattern: "\\S"` → message `must match pattern "\S"`, `params.pattern: "\\S"`. Strict mode accepts `pattern` next to `minLength` — scratch probe.
- checked: the four `minLength: 1` sites are `pr.head_sha` (schema ~line 28), `reviewer.name` (~44), `findings[].summary` (~75) and `questions[].question` (~98).
- after TASK-013: line numbers move, and `findings` gains `ref` and `reason` (already `\S`) and the `allOf` block. `describeError` sits behind TASK-013's `if`-error filter. Re-read the schema and `validate-record.ts` before editing.

**Files and ordered work steps:**
1. `schema/review-record.v1.json`: add `"pattern": "\\S"` to the four fields above. Extend the `pr.head_sha` description with the stale rule the code uses: "The full SHA, or a prefix of at least 7 characters. A shorter prefix, or one that does not match the pull request's head, shows the review as stale" (mirrors `README.md`).
2. `src/core/validate-record.ts` `describeError` (line 18):
   - `enum` → `${path} must be one of: ${allowedValues.join(', ')}`.
   - `const` → `${path} must be "${allowedValue}"`.
   - `pattern` with `params.pattern === '\\S'` → `${path} must not be blank`.
   - Anything else stays as it is. Narrow `params` with type guards, no `any`.
3. Tests first, seen red, in `test/schema.test.ts`:
   - Each of the four fields set to `"   "` → `ok: false`, error `<path> must not be blank`.
   - `kind: "bot"` → `/reviewer/kind must be one of: human, ai`.
   - `schema: "v0"` → `/schema must be "review-record/v1"`.
   - `brief-example.json` still `ok: true`.
4. `npm run build`, then commit both `dist/` bundles (both embed the schema).
- Not structural: the work stays inside the core box.

**Ready re-check (BUILD, 2026-11-25, batch TASK-015, earlier members only):** `git diff refs/batch/TASK-015/base refs/batch/TASK-015/TASK-014` on the six files named stale. The `after TASK-013` premise holds: the four `minLength: 1` sites are unchanged (`head_sha`, `reviewer.name`, `findings[].summary`, `questions[].question`), and `describeError` now sits behind the `if`-error filter, as the card expected. One correction from TASK-013's report: `pattern` *beside* `minLength: 1` gives `""` two errors per field; TASK-013 dropped `minLength` on `ref`/`reason` for that reason, so this card does the same (`"\\S"` already rejects `""`, so what is accepted is unchanged; only the error count is). TASK-014 touched only the README CLI section and `dist/cli`, nothing this card edits. Folds from TASK-013's review taken here: every `\S` error (including `ref`/`reason`) reads `must not be blank`; README says `ref`/`reason` are non-blank and ignored on any other status.

---

### TASK-014: CLI publish: a mistyped secret never reaches the check, whatever its shape
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** High  
**Duration:** 2–3 hours  
**Category:** Backend  
**Depends On:** None  
**Summary:** A token typed anywhere in `review-record publish` (as `<file>`, `--title` or `--sha`, in any format) is never published in the check or echoed, and publish works without a home folder.  
**Ready:** 2026-11-25 @ 5ee496f — leak reproduced through `runCli` with fake deps; owner chose (a) (below)  
**Source:** TASK-012 review (card c — security; loop rule ended the review)  
**Questions:** none  
**Review:** Claude Code `/code-review` skill (high) — 1 material / 11 advisory, 2 rounds. Structure gate: not structural (inside the cli entry box; SYSTEM_MAP seam row refreshed)
**Checks at approve:** approved 2026-11-25 at the batch review stop, including the review's widening of "missing file" beyond ENOENT (ENOTDIR, ENAMETOOLONG, ELOOP, EINVAL); optional local publish check not run by the user; suite 181 green  

**Description:** TASK-012 refuses a `<file>` that looks like a *prefixed* GitHub token. The guard is a pattern list, and round 2 found shapes it misses: a pre-2021 classic token (40 hex characters, no prefix), and a prefixed token inside other text (`token=ghp_…`, `Bearer ghp_…`). Typed as `<file>`, the file is not found, and the core publishes "No review record was found at <value>." in a public check. Adding patterns does not converge. **Owner decision first — options:** (a) **recommended:** `publish` refuses a missing file (exit 1, `file not found: <shown path>`, nothing posted). Then a typed `<file>` reaches the check only when it names a real file, so no token shape matters. Cost: the CLI no longer posts the neutral "no record" check the Action posts — BRIEF §5.6 says the CLI publishes "the same check", so the README and §5.6's wording need the owner's go. (b) Keep the parity and widen the guard: search for a prefixed token anywhere in the value, plus `^[0-9a-f]{40}$`. Cheap, but it stays a blocklist. **Folds (TASK-012 review):** `--title` is published as the task fallback and `--sha` is sent to the API, and neither is checked for a token shape → apply `looksLikeToken` to every string option (refuse, exit 2, not echoed). `homedir()` in `src/bin/cli.ts` throws when there is no HOME and no passwd entry (a container run with an arbitrary `--user`) → catch it and treat it as "no home", which makes `findRepoRoot` find no repo and show the file name only.

**Technical Constraints:** high tier (token handling). The core stays path-agnostic (Critical Rule 4); every check lives in `src/cli.ts`. Rebuild `dist/cli`; `dist/action` must stay byte-identical.

**Owner's decision (2026-11-25): option (a).** `publish` refuses a missing file and posts nothing. BRIEF §2.3 and §5.6 now say so (revision note at the top of the brief).

**Readiness (SPEC, 2026-11-25 @ 5ee496f):**
- checked: with fake deps through `runCli` (scratch probe), these three values typed as `<file>` each exit 0 and post `No review record was found at <value>.` in full: a 40-hex token, `Bearer ghp_<36>`, and a plain `missing.json`. `--title ghp_<36>` and `--sha ghp_<36>` each exit 0 and post.
- checked: how far each fold actually reaches. `--title` reaches the check only through the `TASK_IN_TITLE` match (`/\b[A-Z][A-Z0-9]+-\d+\b/`), which a token can't satisfy, because a token has no hyphen. `--sha` appears in the stale warning only if GitHub accepts it as a commit. So both folds are defence in depth: cheap, and kept as filed.
- checked: two existing tests encode the old behaviour and must change. `test/cli.test.ts:157` ("publishes a neutral check for a missing file, and exits 0") becomes "refuses a missing file: exit 1, nothing posted". The Action-parity test near line 223 uses a missing record to make the path visible; switch it to an **invalid** record, which also shows the path.
- Decided here (cheap to undo):
  - The missing-file message echoes the shown path through `echo()`, so a prefixed token typed as `<file>` still prints as a placeholder. An unrecognised token shape can reach the user's own stderr, but never the check.
  - No home folder → `findRepoRoot` finds no repo, and only the file name is shown (fails closed).

**Build check (BUILD, 2026-11-25, batch TASK-015):** listing read `stale (earlier members only)`: README.md, dist/action, dist/cli. Re-checked `git diff refs/batch/TASK-015/base refs/batch/TASK-015/TASK-013`: TASK-013's README hunks are the record-format section only, not the CLI section; `dist/` is rebuilt here anyway. Card stands. "Byte-identical `dist/action`" read as identical to the tree after TASK-013 — confirmed with `cmp` after each build.

**Correction (the spec met the code):** step 1's "an unreadable file still becomes the neutral invalid check" let a secret through. On a real disk a value over 255 bytes throws `ENAMETOOLONG`, not `ENOENT`, so it took the unreadable path and was published as the path (review round 1, material). Added `missingOnNoSuchFile(read)` in `src/cli.ts`: ENOENT, ENOTDIR, ENAMETOOLONG, ELOOP and EINVAL mean "no such file" → missing → refused. The bin uses it instead of its ENOENT-only `readRecordFile`. A file that exists but can't be read (EACCES, EISDIR) is still the neutral invalid check, as the card says. Also, the `shows … relative to the repo root` tests (three cases) used a missing record, so they now use an invalid one, like test ~223.

**Files and ordered work steps:**
1. `src/cli.ts` `publish` (line 138):
   - After the flag checks and before building the client, read once. `try { raw = await deps.readFile(file) } catch (e) { readError = new Error(scrubPath(…)) }`.
   - `raw === undefined` and no `readError` → `deps.err(`file not found: ${echo(shown)}`)` and return `FAILED`, with no `createClient` call.
   - Otherwise pass `runReviewRecord` a reader that returns `raw`, or throws `readError`. The file is read once, and an unreadable file still becomes the neutral invalid check, as today.
2. `src/cli.ts` `runCli` (after line 196): for each of `values.repo`, `values.sha` and `values.title`, if `looksLikeToken` → `usageError(deps, `--<flag> looks like a GitHub token — pass the token through GITHUB_TOKEN`)`. The value is never echoed.
3. `src/cli.ts` `findRepoRoot`: `fs.home` becomes `string | undefined`; `undefined` → return `undefined`. Export `homeOrUndefined(get: () => string): string | undefined`, which runs `get` and returns `undefined` if it throws.
4. `src/bin/cli.ts:29`: `home: homeOrUndefined(homedir)`, keeping the bin a one-liner.
5. Tests first, seen red, in `test/cli.test.ts`:
   - `publish missing.json …` → exit 1, `file not found: missing.json` in `err`, zero `createClient` calls.
   - `publish 0123…(40 hex) …` and `publish 'Bearer ghp_<36>' …` → exit 1, nothing posted.
   - `--title ghp_<36>` and `--sha ghp_<36>` → exit 2, nothing posted, the token in neither `out` nor `err`.
   - `homeOrUndefined(() => { throw new Error('no home') })` → `undefined`.
   - `findRepoRoot(abs, { exists: () => true, home: undefined })` → `undefined`.
   - Rewrite tests 157 and ~223 as above.
6. `README.md` CLI section (~line 188):
   - Replace "Like the Action, it publishes a missing or invalid record as a `neutral` check, so it exits 0 then too." with: an invalid record is published as `neutral` (exit 0). A missing file is refused (exit 1, `file not found`, nothing posted), unlike the Action, because a value typed as `<file>` may be a secret.
   - `USAGE_TEXT` line 32 ("as the Action does"): add "except that a missing file is refused".
7. `npm run build`, then commit `dist/cli/index.js`. `dist/action` must stay byte-identical, since the core is untouched.
- Not structural: the work stays inside the cli entry box.

**Acceptance Criteria:**
- [x] The owner's option recorded on this card. (a), 2026-11-25.
- [x] `publish missing.json …` → exit 1, zero `createClient` calls. A 40-hex value and `Bearer ghp_<36>` as `<file>` → exit 1, nothing posted. Test seen red first.
- [x] `--title ghp_<36>` and `--sha ghp_<36>` → exit 2, nothing posted, the token in neither `out` nor `err`. Test seen red first.
- [x] `findRepoRoot` wiring survives a throwing `homedir()` → the file name is shown. Test seen red first.
- [x] The README CLI section and `USAGE_TEXT` match.

**References:** TASK-012 `Review:` line; BRIEF §2.3, §5.6 (owner's revision 2026-11-25); `src/cli.ts` `TOKEN_SHAPE`, `looksLikeToken`, `echo`, `publish`, `runCli`, `findRepoRoot`; `src/bin/cli.ts` `repoRootOf` wiring.

### TASK-013: Finding status says what happened — `fixed | carded | dropped`
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** Critical  
**Duration:** 0.5–1 day  
**Category:** Backend  
**Depends On:** None  
**Summary:** A finding's `status` is `fixed`, `carded` (with the `ref` that will fix it) or `dropped` (with the `reason`), replacing `recorded`, in the schema, types, check output, tests and README, before v1 is tagged.  
**Ready:** 2026-11-25 @ 5ee496f — re-checked after TASK-012 (only `dist/cli` rebuilt and two README lines added below the parts named here; suite 132 green); first stamped a0e8ac9: schema technique probed (below); file sites read at HEAD  
**Source:** BRIEF §2.1, §2.2, §5.1 (owner's revision 2026-11-25)  
**Questions:** none  
**Review:** Claude Code `/code-review` skill (high) — 1 material / 6 advisory, 2 rounds. Round 1: the top-level `ref`/`reason` type checks invalidated a `fixed` finding carrying `ref: null` (material, fixed); blank value gave two errors, README title said `1 advisory`, blank test did not count errors (advisory, fixed). Round 2 (fix diff): `must match pattern "\S"` is unreadable → *fold* onto TASK-009 (its step 2 already maps every `\S` pattern error to `must not be blank`); README does not say `ref`/`reason` are non-blank and ignored elsewhere → *fold* onto TASK-009 (same rule, README pass); a zero-width-space `ref` passes `\S` → *drop* (hypothetical, no real record has it). Structure gate: not structural (work inside the core box).
**Checks at approve:** approved 2026-11-25 at the batch review stop; no user check beyond the suite (181 green)  

**Build notes (BUILD, 2026-11-25):** `Ready:` read `ready` in the listing; first member of batch TASK-015, so nothing earlier to re-check. **Spec corrected by the review:** `ref`/`reason` constraints live in the `then` branches (`{ type: string, pattern: "\\S" }`), and the top-level `properties` carry descriptions only — at the top level they also applied to `fixed`, breaking the card's own "allowed and ignored" rule for `ref: null`. `minLength: 1` dropped: `\S` already rejects `""`, and both together report two errors for one blank field. The grep criterion's one hit is `test/fixtures/invalid-status-recorded.json`, which step 5 requires.

**Description:** `recorded` says only that a finding was left. The owner's revision makes every unfixed finding say where it went: `carded` + `ref` (a card id or issue URL), or `dropped` + `reason`. This mirrors the workflow's own verdicts (a *fold* is `carded` with the card it was folded into). It edits v1 in place, which Contract stability allows only because v1 has not been tagged; after tagging it would be a v2. `recorded` becomes invalid, with no compatibility alias: there are no published records to protect.

**Technical Constraints:** high tier (public schema contract, ARCHITECT → high-risk surfaces). Critical Rules 2 (`Finding` stays an input type), 6, 7 (no `any`; the union below makes a carded finding without `ref` unrepresentable), immutability. `ref` and `reason` are any non-blank string (`minLength: 1`, `pattern: "\\S"`, the owner's TASK-009 rule applied to the new fields now); no URL or id pattern, since keys differ per tracker. `ref`/`reason` on another status are allowed and ignored (unknown-field rule).
- checked 2026-11-25: Ajv2020 `strict` + `allErrors` with `allOf: [{ if: {properties:{status:{const:'carded'}}, required:['status']}, then: { required: ['ref'], properties: { ref: true } } }, …dropped/reason]` compiles; carded-with-ref, carded-with-URL, dropped-with-reason valid; carded without `ref`, dropped without `reason`, blank `reason` and `recorded` invalid — scratch probe. **Gotcha:** without `properties: { ref: true }` inside `then`, strict mode throws `strictRequired` at compile time. Each missing field also yields a second error `must match "then" schema` — filter `keyword === 'if'` errors out in `describeError`'s caller.

**Files and ordered work steps:**
1. `schema/review-record.v1.json` (findings `items`, ~line 66–84): `status.enum` → `["fixed", "carded", "dropped"]`, description from BRIEF §2.1. Add `ref` and `reason` properties (string, `minLength: 1`, `pattern: "\\S"`, descriptions). Add the `allOf` if/then pair exactly as probed.
2. `src/types.ts:6,20-24`: replace `FindingStatus` and `Finding` with a union on `status`: `{ …base; status: 'fixed' } | { …base; status: 'carded'; readonly ref: string } | { …base; status: 'dropped'; readonly reason: string }`, base = `severity`, `summary`.
3. `src/core/validate-record.ts:26`: drop errors whose `keyword === 'if'` before `map(describeError)`, so each missing field reports once.
4. `src/core/to-check-run.ts`:
   - `Counts` (line 24) → `{ total, fixed, carded, dropped }`; `countBySeverity` counts each.
   - `overviewTable` `counts` (line 75) → `2 (1 fixed, 1 carded, 0 dropped)`. `digest` stays `N material (k fixed)`.
   - `validSummary` line 98: `unfixed` = material findings with status ≠ `fixed`; each row `- <summary> — carded: <ref>` or `— dropped: <reason>`, all through `cell()`.
   - Detail table (line 100, 103): add a column, `| Severity | Status | Ref / reason | Summary |`; `—` for fixed.
5. Fixtures and tests (tests first, seen red):
   - `test/fixtures/brief-example.json` = BRIEF §2.1 example **verbatim** (now three findings). `test/fixtures/extra-fields.json:7`: `recorded` → `dropped` + `reason`.
   - New `test/fixtures/invalid-carded-no-ref.json`, `invalid-dropped-no-reason.json`, `invalid-status-recorded.json`; `test/schema.test.ts` asserts each invalid with the field path in its error, and exactly one error for each missing field (step 3).
   - `test/support/build-record.ts`, `test/to-check-run.test.ts:42,73-74,146`: update `recorded`; assert the new counts, the unfixed list showing `ref`/`reason`, and the new column.
   - `test/never-fail.test.ts`: still green across the new statuses.
6. `README.md:84` example → the BRIEF §2.1 example; `README.md:95` status rule → BRIEF §2.1's three bullets in README voice.
7. `npm run build` → commit `dist/action/index.js` and `dist/cli/index.js` (both bundle the schema).

**Acceptance Criteria:**
- [x] `validateRecord(brief-example.json)` → `ok: true`; `carded` without `ref`, `dropped` without `reason`, blank `reason`, and `recorded` → `ok: false`, one error each naming the field (§5.1); tests seen red first.
- [x] `toCheckRun` on a record with one of each status → counts `(1 fixed, 1 carded, 1 dropped)`, unfixed material rows show `ref`/`reason`, detail table has the Ref / reason column.
- [x] `grep -rn "'recorded'\|\"recorded\"" src test schema README.md` finds nothing but the `invalid-status-recorded.json` fixture (by design).
- [x] `npm run typecheck`, `npm test` green (154); `npm run build` twice leaves `dist/` byte-identical.

**References:** BRIEF §2.1, §2.2, §5.1 (revision note at the top of the brief); ARCHITECT.md → Contract stability; probe `scratchpad/probe.mts` (local, session-only).

---

### TASK-012: CLI publish: no local path or secret in the public check
**Status:** COMPLETED  
**Completed:** 2026-11-25  
**Priority:** Critical  
**Duration:** 2–4 hours  
**Category:** Backend  
**Depends On:** None  
**Summary:** `review-record publish` never puts a local folder path or a token-like argument into the public check.  
**Ready:** 2026-11-25 @ a747bcb — leaks reproduced, Node's error text read, test suite green at HEAD (below)  
**Source:** TASK-004 review (card c — security; loop rule ended the review), TASK-005 review (fold)  
**Questions:** none  
**Review:** `/code-review` (high) — 7 material / 7 advisory, 2 rounds. Round 1 fixed: a read error scrubbed twice (`backend/backend/…` from a subfolder), a home-folder dotfiles `.git` taken as the repo root, a token with stray whitespace slipping the guard, a token echoed in the unknown-command and `--repo` errors, `let` in the root walk. Round 2 ended by the loop rule (findings on round 1's fixes, or the token-shape finding again at new sites); verdicts at the review stop.

**Description:** Two leaks remain in `src/cli.ts` `publish`: (1) if the file exists but cannot be read, Node's EACCES message names its full local path and the core prints it in the summary; (2) a token typed where `<file>` goes is published as the path ("No review record was found at ghs_…"). Fix the whole shape at once: inject `cwd` and show the path relative to the repo root; scrub read-error messages of local paths; refuse a positional that looks like a token (exit 2, not echoed). **Folds (TASK-004 review):** an empty `<file>` is published as `.`; an absolute path inside the repo shows as the bare file name; a relative path run from outside the repo root still shows local folders; the test "keeps a repo-relative path…" cannot fail because a valid record never shows its path — make it a missing/invalid record. **Fold (TASK-005 review):** README says `publish` posts "the same check the Action would" — for an absolute path the too-large note then names the wrong file; align README once fixed.

**Technical Constraints:** high tier (token handling). The core stays path-agnostic; shaping is the CLI entry's job (`CLAUDE.md` → Critical Rule 4). Rebuild `dist/cli`.

**Acceptance Criteria:**
- [x] EACCES on a file → summary has no absolute path; test seen red first.
- [x] `publish ghs_xxx…` → exit 2, nothing posted, token not echoed; test seen red first.
- [x] Each fold case covered by a test that can fail.
- [x] README `publish` text matches.

**References:** TASK-004, TASK-005 `Review:` lines.

**Readiness (SPEC, 2026-11-25 @ a747bcb):**
- checked: suite green at HEAD — `npx vitest run`, 113 passed.
- checked: Node's read-error text carries the path **as passed**: `EACCES: permission denied, open '/abs/…/locked.json'` for an absolute path, `open 'locked.json'` for a relative one; `EISDIR: illegal operation on a directory, read` carries none — scratch probe on a `chmod 000` file and a directory.
- checked: the leak is real — in `publish` the bound reader (`src/cli.ts:102`) reads the real `file`, so its EACCES message names it even though the core is given `displayPath(file)`; `validate` on the same file prints the absolute path (local stderr, not public — out of scope).
- checked: `validate ghs_<36 chars>` → `file not found: ghs_…` (token echoed), and `validate ''` → `file not found: ` exit 1, because `src/cli.ts:141` tests `file === undefined` only.
- checked: the test "keeps a repo-relative path as typed…" (`test/cli.test.ts:207`) cannot fail — it uses a **valid** record, whose summary never shows the path.
- Decided here (cheap to undo): **display = path relative to the repo root**, where the root is the nearest ancestor of the file holding a .git entry (a directory, or a file in a worktree); no root found → file name only. This replaces `displayPath`'s cwd-relative rule and covers both folds (absolute in-repo path; relative path run from outside the root). A token-shaped `<file>` is refused for **both** commands (validate echoes it to the terminal or a CI log too).

**Files and ordered work steps:**
1. `src/cli.ts`:
   - `CliDeps` (line 7) gains `readonly cwd: string` and `readonly repoRootOf: (absPath: string) => string | undefined`.
   - `displayPath(file)` (lines 73–81) → `displayPath(file, deps)`: `abs = resolve(deps.cwd, file)`; `root = deps.repoRootOf(abs)`; inside `root` → `relative(root, abs)` with forward-slash separators; otherwise `basename(abs)`.
   - The bound reader in `publish` (line 102): catch, and rethrow `new Error(message)` with every occurrence of `file` and of `abs` replaced by the display path, so a read error names only the repo-relative path.
   - `runCli` (line 141): `file === undefined || file === ''` → usage error (exit 2).
   - Before dispatch: `<file>` matching `TOKEN_SHAPE = /^(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})$/` → usage error `the <file> argument looks like a GitHub token — pass it through GITHUB_TOKEN`; not echoed, exit 2, no client built.
2. `src/bin/cli.ts`: pass `cwd: process.cwd()` and `repoRootOf`, which walks up from `dirname(abs)` with `existsSync(join(dir, '.git'))` and returns `undefined` at the filesystem root. Building it here keeps the core free of file access (SYSTEM_MAP → core ↔ file system).
3. Tests first, seen red, in `test/cli.test.ts`. `fakeCli` gains `cwd: '/home/alice/work/app'` and a `repoRootOf` that returns that path for anything under it.
   - A reader that rejects with `EACCES: permission denied, open '/home/alice/work/app/r.json'` → the published summary contains `r.json` and not `/home/alice`.
   - An absolute in-repo path `/home/alice/work/app/reviews/r.json` → shown as `reviews/r.json`.
   - `cwd: '/home/alice'` with `work/app/reviews/r.json` → shown as `reviews/r.json`.
   - A path with no repo root above it → file name only.
   - `''` as `<file>` → exit 2.
   - `validate ghs_<36 chars>` and `publish ghs_<36 chars> …` → exit 2, zero `createClient` calls, the token in neither `out` nor `err`.
   - Rewrite line 207 to use a **missing** record, so the path is actually shown, and keep the equality with `runAction` for `reviews/r.json`.
4. `README.md` (CLI section, ~line 188): say that the check shows the record's path relative to the repository root, and that a token typed as `<file>` is refused.
5. `npm run build`, then commit `dist/cli/index.js`. `dist/action` must stay byte-identical, since the core is untouched.
- Not structural: the work stays inside the cli entry box, with no new edge.
- **Corrected in BUILD (2026-11-25):** the root walk is `findRepoRoot(absPath, { exists, home })`, exported from `src/cli.ts` so it is unit-tested; the bin only wires `existsSync` and `homedir()`. It also stops at the home folder: a dotfiles `.git` there would otherwise publish folder names (review round 1). The read-error scrub is one regex pass, since the shown path can contain the typed one.
- Untested here: the .git walk on a real worktree. Unit tests use the fake; one manual run inside this repo at the review stop covers it.
- **Review-stop check (2026-11-25), passed:** the built code run in this repo — from `backend/`, `../reviews/r.json` shown as `reviews/r.json`; from `/home/ag24`, `workspace/review-record/reviews/r.json` shown as `reviews/r.json`; a `chmod 000` file outside any repo → `open 'x.json'`; `validate ghs_<36>` and `validate ''` → exit 2, token not printed. `dist/action/index.js` byte-identical.
- **Verdicts filed at approve:** card → TASK-014 (with two folds). Dropped: symlinked home plus a dotfiles `.git` (two unusual setups together; folder names are not a secret); a submodule record shown relative to the submodule (hypothetical setup); no test where the inside-repo check is false (advisory); the redundant `dir === home` clause (cosmetic).

---

### TASK-007: Batch — v1 code and README (TASK-001 → TASK-005)
**Status:** COMPLETED  
**Completed:** 2026-11-24  
**Priority:** Critical  
**Duration:** 4–5 days (human pace; does not size the batch)  
**Category:** Backend  
**Depends On:** None  
**Summary:** One unattended BUILD of TASK-001 to TASK-005, reviewed and approved once at the end.  
**Batch:** TASK-001, TASK-002, TASK-003, TASK-004, TASK-005  
**Questions:** none  
**Review:** members carry their own reviews (each `/code-review` high); cross-task review — none material / 2 advisory, 1 round

**Description:** Goal: *v1 ready for the owner's release check (BRIEF §5)*. Each member is built in a fresh context with its own review gate. There is one review stop after the last member ([`skills/batch-build`](../skills/batch-build/SKILL.md)).

Readiness (2026-11-24 @ 88008fa): 6 open cards, 5 ready (TASK-001 to 005), 0 not ready. TASK-001 and TASK-003 had their premises run in a scratch probe (ncc + ESM toolkit, tsx, Vitest JSON import, Ajv strict, Octokit fetch stub). TASK-002, 004 and 005 rest only on earlier members.

Left out: **TASK-006**. It is `Actor: agent+human` with user-run steps (pushes, repo settings, PR actions), so it can't run unattended. It's worked in SPEC after this batch lands.

One list, five cards: the members form a single dependency chain and share files (`src/types.ts`, `src/core/constants.ts`, `package.json`, `SYSTEM_MAP.md`), so there's no disjoint second list. A stop on an early member skips every later one. No `IN_PROGRESS` card to start after. Cap: 5, within the daytime limit.

**Acceptance Criteria:**
- [x] Each member built, reviewed and snapshotted, or stopped with its reason on its card.
- [x] The batch report is written, then one review stop and *approve*, giving one commit per member in batch order.

**References:** `skills/batch-build/SKILL.md`; the members' cards.

**Checks (review stop, 2026-11-24):** outcomes — TASK-001, 002, 003, 004, 005 approved (all five done, none stopped). Cross-task review (independent sub-agent, high): nothing material, 2 advisory dropped.

---

### TASK-005: README and LICENSE
**Status:** COMPLETED  
**Completed:** 2026-11-24  
**Priority:** High  
**Duration:** 0.5 day  
**Category:** Backend  
**Depends On:** TASK-003 (the Action's inputs are final), TASK-004 (the CLI's arguments are final)  
**Summary:** The public README explains the two halves, the never-block rule, five-line setup, the safe fork pattern and the trust statement, and the repo carries an MIT licence.  
**Ready:** 2026-11-24 @ 88008fa — its premises rest on earlier batch members (`after TASK-004`)  
**Source:** BRIEF §1, §3, §5.8  
**Questions:** none  
**Review:** `/code-review` (high) — 4 material / 8 advisory, 2 rounds

**Description:** The root `README.md` is the product's front page and the release check reads it (§5.8). It documents only what TASK-001–004 built. Ordered after them because inputs and flags are copied from `action.yml` and `runCli`'s usage text, not restated from memory.
**Technical Constraints:** No secrets, and no example with a real token. The fork section is security guidance: it must never show `pull_request_target` checking out PR code, and it must say why.

**Files and ordered work steps:**
1. `README.md` (root):
   - **What it is**: the record, the two halves (table from BRIEF §1).
   - **Never blocks**: success/neutral only; teams may still require the check themselves.
   - **Setup in five lines of YAML** (`on: pull_request`, `permissions: checks: write, contents: read`, `uses: <owner>/review-record@v1`). The record format, with the §2.1 example and a link to `schema/review-record.v1.json`. What the check shows (missing/invalid → neutral, stale warning).
   - **Forks**: the default token is read-only. The safe pattern has two workflows. (1) On `pull_request`, upload the record as an artifact, with no write permissions. (2) On `workflow_run: completed`, with `permissions: checks: write, actions: read`, download that artifact with `actions/download-artifact` (`run-id: ${{ github.event.workflow_run.id }}`, `github-token`), and run review-record with `sha: ${{ github.event.workflow_run.head_sha }}`. Never check out or run PR code there. The artifact is untrusted data that the Action only parses. A plain warning that `pull_request_target` is risky and why.
   - **CLI**: install with `npm i -g github:<owner>/review-record`; `validate` and `publish`, with the token via `GITHUB_TOKEN`.
   - **Trust**: attested by the repo, not proven; anyone with write access can write the file.
   - **Built with the AI Dev Workflow**: one line with a link. The URL is the owner's to give. Not given by the owner (2026-11-24): write it as a marked `<link>` placeholder.
2. `LICENSE`: MIT, copyright line `Copyright (c) 2026 Peter Agada` (owner's default, 2026-11-24).
3. `<owner>` stays a literal placeholder until the owner names the GitHub account (TASK-006 step 1). State that on the card when closing.

**Acceptance Criteria:**
- [x] Each §5.8 item is present, and a reviewer can tick them off from the headings: two halves, never-block, five-line YAML, fork caveat + safe pattern, trust statement, AI Dev Workflow line.
- [x] Every input, output and flag in the README exists in `action.yml` / `runCli` usage. Nothing is documented that doesn't exist.
- [x] No `pull_request_target` example that checks out PR code.
- [x] `LICENSE` is MIT.

**References:** BRIEF §1, §3, §5.8.

**Build notes (2026-11-24):** `Ready:` read `stale (earlier members only): schema/review-record.v1.json` — re-checked: the card only links the schema, and its required set matches the §2.1 example in the README. `after TASK-004` premise checked in the tree: the inputs/outputs were copied from `action.yml` and the flags from `runCli`'s `USAGE_TEXT` (`validate <file>`; `publish <file> --repo --sha [--title] [--token]`); `npm run cli -- validate test/fixtures/brief-example.json` → `valid`. `<owner>` stays a literal placeholder in every snippet until the owner names the GitHub account (TASK-006 step 1); the AI Dev Workflow link is the marked `<link>` placeholder. `SYSTEM_MAP.md` lists `LICENSE` under *Not on the map* (the map check flagged it unclaimed).

**Checks (review stop, 2026-11-24):** README read by the owner for the six §5.8 items; approved at *approve*.

---

### TASK-004: The CLI — `review-record validate` and `publish`
**Status:** COMPLETED  
**Completed:** 2026-11-24  
**Priority:** High  
**Duration:** 0.5–1 day  
**Category:** Backend  
**Depends On:** TASK-003  
**Summary:** `review-record validate <file>` checks a record locally, and `review-record publish <file> --repo o/r --sha <sha>` posts the same check the Action would.  
**Ready:** 2026-11-24 @ 88008fa — its premises rest on earlier batch members (`after TASK-003`). Re-checked 2026-11-24 in BUILD against the earlier members' changes (`SYSTEM_MAP.md`, `dist/cli/*`, `src/bin/cli.ts`): `src/bin/cli.ts` is the placeholder step 2 replaces; `runReviewRecord(deps, { path, target })` and `ChecksClient` exist as the card assumes; `runAction` builds its client lazily inside the write, so `publish` does the same to stay identical; the stub's `dist/cli/index.js` already starts with the shebang. Card holds.  
**Source:** BRIEF §2.3, §5.6  
**Questions:** none  
**Review:** `/code-review` (high) — 4 material / 9 advisory, 2 rounds. Fixed (round 1, tests seen red): a local absolute or `../` path was published in the check summary (a username, a home folder) → `displayPath` shows a normalised relative path, else the file name only, and the reader stays bound to the real file; a stray positional (often a token typed without `--token`) was echoed to stderr → the usage message gives a count only. Round 2 found the same two shapes at new sites (an unreadable file's EACCES message names the full local path; a token typed as `<file>` is published as the path) — findings on the previous round's fix end the loop → **card (c)**: one card fixes the shape once (repo-root-relative display via an injected cwd, read errors scrubbed, token-shaped positionals refused); **folds** onto it: `''` as `<file>`, an absolute in-repo path shown as a bare name, the parity test that cannot fail for valid records. TASK-003's fold taken: the never-fail guard now fails on `process.exitCode` anywhere but `src/bin/cli.ts` (seen red on a probe file). Left as **drop**: missing file publishes neutral (intended, same as the Action, §5.6); `--sha` / `--repo` shape not checked beyond the card (GitHub's 422/404 exits 1 honestly); `validate` ignores publish flags; `readRecordFile` duplicated in the two bins (6 lines, each composition root builds its reader); parse-error redaction is a no-op today. Structure gate: edges moved (cli entry → core, → github client); map check ✔ on a scratch index; render + approval due at the review stop.

**Description:** The second entry point over the same core. `publish` calls `runReviewRecord` exactly as the Action does, so the two can't drift.

**Technical Constraints:** Critical Rules 4 (flags parsed in `cli.ts` only), 8 (the CLI may exit non-zero: it is a local tool, not the check). Use `node:util` `parseArgs`, with no parser dependency (decided here, cheap to undo). Token from `--token` or env `GITHUB_TOKEN`. Help text recommends the env var, because a flag lands in shell history. The token is never printed.

**Files and ordered work steps:**
1. `src/cli.ts`: `runCli(argv: ReadonlyArray<string>, deps: { readonly readFile; readonly createClient: (token: string) => ChecksClient; readonly env: Readonly<Record<string, string | undefined>>; readonly out: (s: string) => void; readonly err: (s: string) => void }): Promise<number>` returns the exit code.
   - `validate <file>` → prints `valid` and returns 0. Prints each error (or `file not found`) and returns 1.
   - `publish <file> --repo <owner/name> --sha <sha> [--token <t>] [--title <pr title>]` → a usage error returns 2 with no API call (missing repo/sha/token, or a malformed `--repo`). Otherwise `runReviewRecord`, then print the conclusion and the check URL and return 0. A failed write prints the reason and returns 1.
   - `--help` and no args print usage and return 0 or 2 respectively.
2. `src/bin/cli.ts` (replaces TASK-003's stub): starts with `#!/usr/bin/env node`, builds the real deps, and sets `process.exitCode = await runCli(process.argv.slice(2), deps)`.
3. Tests first, seen red: `test/cli.test.ts` covers validate valid/invalid/missing and publish happy path against a mocked client (asserting the same `CheckRunOutput` the Action produces for the same file and target, §5.6). It also covers each usage error with no client call, and the token absent from `out`/`err`.
4. `npm run build`, and commit `dist/cli/index.js` + `dist/cli/package.json`. Check the first line of `dist/cli/index.js` is the shebang (the SPEC probe saw ncc keep it).
5. `SYSTEM_MAP.md`: `cli entry` (`src/cli.ts`, `src/bin/cli.ts`) → core, → github client.

**Acceptance Criteria:**
- [x] `npm run cli -- validate test/fixtures/brief-example.json` prints `valid`, exit 0; an invalid fixture exits 1 with errors.
- [x] `publish` against the mocked client sends the payload that `runAction` sends for the same file and SHA (§5.6).
- [x] Missing `--repo`/`--sha`/token → exit 2, zero client calls.
- [x] `node dist/cli/index.js validate <fixture>` works from outside the repo (the bundle is self-contained).

**References:** BRIEF §2.3, §5.6.

**Checks (review stop, 2026-11-24):** structure gate approved by the owner at *approve* (map render); publish against a real repo is TASK-006. Owner approved with the two unfixed path/token findings carded.

---

### TASK-003: The GitHub Action — checks client, run orchestration, `action.yml`, `dist/action`
**Status:** COMPLETED  
**Completed:** 2026-11-24  
**Priority:** Critical  
**Duration:** 1–2 days  
**Category:** Integration  
**Depends On:** TASK-002  
**Summary:** `uses: <owner>/review-record@v1` reads the record and publishes the `review-record` check in one write, and nothing it does can fail the job.  
**Ready:** 2026-11-24 @ 88008fa — premises run in a scratch probe  
**Source:** BRIEF §2.2, §3 (forks, never blocks, minimal deps), §5.2–§5.5  
**Questions:** none  
**Review:** `/code-review` (high) — 2 material / 7 advisory, 2 rounds. Fixed: an empty token (or any client that cannot be built) threw before the record was read, so the `conclusion` output was never set → the client is now built at the write, inside `runReviewRecord`'s catch; test seen red. The same unset-output finding for a missing `GITHUB_REPOSITORY` → `action.yml`'s `conclusion` description now states it is empty only then. Map nit fixed with it (`src/bin/cli.ts` is the TASK-004 placeholder, not the action entry). Builder's own, from the bundle smoke run: a failure after the write (writing an output) warned "nothing was published" → now says the check was published; test seen red. Left: the fork hint is added to every not-published warning (the card specifies it), which misleads on a 5xx, a bad `sha` or an empty token → **card (d)**, small: hint only on a 403 / fork PR, owner decides; the never-fail grep misses `process.exitCode` → **fold onto TASK-004** (the CLI sets it legitimately, so the guard must split by path then); `html_url` null fallback, `OUTCOMES.slice(0, 8)` by position, the new test not asserting the token → **drop** (see batch report). Structure gate: edges moved (action entry, github client, three edges, one seam); map check ✔ on a scratch index; render + approval due at the review stop.

**Description:** Adds the one place that talks to GitHub (a Checks client behind an interface), the shared `runReviewRecord` orchestration that TASK-004 reuses, and the Action entry point and metadata. The token is handled here, and the job-level never-fail guarantee is proved here.

**Technical Constraints:** Critical Rules 1 (inject the client, reader and logger), 4 (thin entry), 5 (exactly one write, made last), 8 (never `core.setFailed`, never a non-zero exit). Token: `core.setSecret(token)` first, and never logged. **Only the Checks API is used**, with no Pulls call. That keeps the permissions to `checks: write` + `contents: read` as BRIEF §2.2.4 requires: with explicit permissions a Pulls read would need `pull-requests: read`. The PR title for `task_ref` and the head SHA come from the event payload instead. **Gotcha:** on `pull_request` events, `context.sha` is the merge commit, not the PR head. Use `payload.pull_request.head.sha`.

**Files and ordered work steps:**
1. `src/github/checks-client.ts`: `interface ChecksClient { createCheckRun(owner: string, repo: string, run: CheckRunOutput): Promise<{ readonly htmlUrl: string }> }`. `createChecksClient(token: string, options?: { readonly fetch?: typeof fetch }): ChecksClient` uses `getOctokit(token, { request: { fetch } })` from `@actions/github` and calls `rest.checks.create({ owner, repo, name, head_sha, status: 'completed', conclusion, output })`. This is the only file that imports Octokit. (checked 2026-11-24: `getOctokit('tok', { request: { fetch: stub } })` from `@actions/github@9` sends `POST https://api.github.com/repos/o/r/check-runs` with the JSON body through the stub and returns `data.html_url` — scratch probe.)
2. `src/core/run.ts`: `runReviewRecord(deps: { readonly readFile: (p: string) => Promise<string | undefined>; readonly client: ChecksClient }, input: { readonly path: string; readonly target: PublishTarget }): Promise<RunResult>`, where `RunResult = { readonly conclusion: Conclusion; readonly published: boolean; readonly checkUrl?: string; readonly error?: string }`. It runs `loadRecord` → `toCheckRun` → one `createCheckRun`. A throw from the client is caught and becomes `published: false` with `error`. The function never rejects.
3. `src/action.ts`: `runAction(deps: { core: Pick<typeof import('@actions/core'), 'getInput' | 'setSecret' | 'setOutput' | 'info' | 'warning'>; context: Pick<typeof import('@actions/github').context, 'repo' | 'sha' | 'payload'>; readFile; createClient: (token: string) => ChecksClient }): Promise<void>`.
   - Inputs: `path` (default `DEFAULT_RECORD_PATH`), `token`, `sha`.
   - `headSha` = input `sha` ‖ `payload.pull_request?.head?.sha` ‖ `payload.workflow_run?.head_sha` ‖ `context.sha`.
   - `prTitle` = `payload.pull_request?.title`.
   - Outputs: `conclusion`, `check-url`. If not published, `core.warning` with the reason and the fork hint ("on fork PRs the token is read-only — see README → Forks").
   - The whole body sits in try/catch → `core.warning`. **No `setFailed` import anywhere in `src/`.**
4. `src/bin/action.ts`: build the real deps (`@actions/core`, `context`, `node:fs/promises` `readFile` with ENOENT → `undefined`, `createChecksClient`) and call `runAction`. Nothing else.
5. `action.yml` at the root: `name: review-record`, `description` (never blocks), `author`, `branding` (`icon: check-square`, `color: green`, which the Marketplace needs). Inputs: `path` (default `review-record.json`), `token` (default `${{ github.token }}`), `sha` (optional; "commit to attach the check to; set it in the fork `workflow_run` pattern"). Output: `conclusion`, `check-url`. `runs: { using: node24, main: dist/action/index.js }`.
6. Tests first, seen red:
   - `test/github-client.test.ts`: a fetch stub asserts `POST /repos/o/r/check-runs` and the body.
   - `test/run.test.ts`: a mocked client, and a client that throws → `published: false`, no rejection.
   - `test/action.test.ts`: fake `core`/`context`. Cover `pull_request` (head SHA, not merge SHA), `workflow_run`, the explicit `sha` input, and the secret being masked.
   - `test/never-fail.test.ts`: every outcome, including a client that throws and `readFile` rejecting, asserts no `'failure'` conclusion, `runAction` resolves, and `setFailed` is never referenced (also grep `src/` for `setFailed` in the test).
7. `npm run build`, and commit `dist/action/index.js` + `dist/action/package.json` (ncc emits the latter; Node needs it to load the bundle as ESM). `dist/cli` doesn't exist yet, so temporarily run only the action half of the build script, or create a stub `src/bin/cli.ts` that TASK-004 replaces. Prefer the stub, so `npm run build` stays one command.
8. `SYSTEM_MAP.md`: add `github client` (`src/github/**`), `action entry` (`src/action.ts`, `src/bin/action.ts`, `action.yml`) and `dist/**` under **Not on the map** (generated). Edges: action entry → core, action entry → github client, github client → `GitHub REST API`. Remove `Pulls` from Outside services (Checks only). Seam: "github client ↔ core: the core never imports Octokit, so tests mock one interface". Run the structure gate.

**Acceptance Criteria:**
- [x] With a valid file, one `createCheckRun` call with `name: 'review-record'`, conclusion `success`, and the table + record in output (§5.2, against the mock).
- [x] Missing and invalid files → one call with `neutral` (§5.3).
- [x] A rejecting client → `runAction` resolves, emits a `warning`, and makes no `setFailed` call; the never-fail test covers every path (§5.5).
- [x] `pull_request` payload → `head_sha` is `payload.pull_request.head.sha`, not `context.sha`.
- [x] The token is passed to `setSecret` before any other call and appears in no log or output.
- [x] `action.yml` declares `node24`, and `dist/action/index.js` is rebuilt from this source (`npm run build` leaves `git status` clean on `dist/` after a second run).

**References:** BRIEF §2.2, §3; `CLAUDE.md` → Critical Rules, Environments & Config (forks); GitHub changelog 2026-09-24 (Node 20 removed).

**Readiness re-check (2026-11-24, BUILD, `stale (earlier members only)`):** checked: the names this card builds on exist as assumed after TASK-001/002 — `PublishTarget {owner, repo, headSha, prTitle?}` and `CheckRunOutput {name, headSha, conclusion, output}` in `src/types.ts`, `toCheckRun(result, target)` in `src/core/to-check-run.ts`, `ReadFile` in `src/core/load-record.ts`, `DEFAULT_RECORD_PATH` in `src/core/constants.ts` — read from the working tree; `@actions/github@9.1.1` and `@actions/core@3` installed. No card change needed.

**Checks (review stop, 2026-11-24):** structure gate approved by the owner at *approve* (map render); the real run is TASK-006.

---

### TASK-002: Map a load result to the check-run payload (`toCheckRun`)
**Status:** COMPLETED  
**Completed:** 2026-11-24  
**Priority:** Critical  
**Duration:** 1 day  
**Category:** Backend  
**Depends On:** TASK-001  
**Summary:** `toCheckRun` turns any load result into the exact check GitHub will show: the summary table, stale and repo warnings, size limits, and the record embedded unchanged.  
**Ready:** 2026-11-24 @ 88008fa — its premises rest on earlier batch members (`after TASK-001`); BUILD check 2026-11-24: listing `stale (earlier members only)` on `src/core/constants.ts`, `src/types.ts` — re-checked against `refs/batch/TASK-007/TASK-001`: `LoadResult` (with `raw`), `Conclusion`, `CHECK_NAME`, `buildRecord` and the fixtures exist as the card assumes; premises hold  
**Source:** BRIEF §2.1, §2.2 (step 3), §3 (size, honesty), §5.2–§5.5  
**Questions:** none  
**Review:** `/code-review` (high) — 6 material / 9 advisory, 2 rounds. Fixed: a valid record with ~200k backtick runs threw `RangeError` from `Math.max(...runs)` in `validText` (never-block) → size check first, then a loop; test seen red. Round 1 also fixed a writer's own `\|` splitting a cell (backslash run doubled); round 2 found that fix quadratic on long backslash runs and its renderer premise unverified, so it was **deleted** (loop rule) and both round-2 findings went with it; the round-1 test was renamed to say it guards the size path. Left: `\|` already in a summary may split its cell on GitHub → **fold onto TASK-006** (the real run shows how GitHub's renderer treats it); HTML in record text renders as markup → **card (d)**, owner decides how to neutralise it (entity-escaping shows literally inside code spans); truncation note says "full record in details" when `text` holds the too-large note → **fold onto TASK-001's size-cap card**; limit counted in UTF-16 units not bytes, surrogate cut at 1,000 chars, empty table header when the unfixed list overflows, two warnings in one paragraph, PR-title regex matching `UTF-8`, BOM-less length in the too-large note → **drop** (see batch report). Structure gate: not structural (inside the core box); its description refreshed, map check ✔ on a scratch index.

**Description:** A pure function, with no I/O, that holds all the presentation and the conclusion rule. TASK-003 publishes its output; TASK-004 reuses it unchanged. Since the conclusion is computed here, this is where "never `failure`" is proved for every outcome.

**Technical Constraints:** Critical Rules 2 (`CheckRunOutput` is its own type), 3 (explicit named mapper), 7. Untrusted text (finding summaries, questions, reviewer name) goes into Markdown, so escape it as step 3 says. Keep `summary` and `text` each ≤ `OUTPUT_LIMIT = 60_000` characters (GitHub's limit is 65,535).

**Files and ordered work steps:**
1. `src/types.ts`: add `PublishTarget { readonly owner: string; readonly repo: string; readonly headSha: string; readonly prTitle?: string }`, which names the commit the check is attached to. Add `CheckRunOutput { readonly name: string; readonly headSha: string; readonly conclusion: Conclusion; readonly output: { readonly title: string; readonly summary: string; readonly text?: string } }`. `src/core/constants.ts`: add `OUTPUT_LIMIT = 60_000`.
2. `src/core/to-check-run.ts`: `toCheckRun(result: LoadResult, target: PublishTarget): CheckRunOutput`, always with `name: CHECK_NAME` and `headSha: target.headSha`.
   - `missing` → `neutral`, title `No review recorded`. The summary names the path and says the check never blocks. No `text`.
   - `invalid` → `neutral`, title `Review record is invalid`. The summary lists the errors as bullets, capped at 50, with `…and N more`.
   - `valid` → `success`. The title is a one-line digest, e.g. `2 rounds · 1 material (1 fixed) · 1 advisory · 1/1 questions answered`.
3. The `valid` summary, in this order:
   - (a) A warnings block when either applies. **Stale:** stale unless `recordSha.length >= 7` and `target.headSha.toLowerCase().startsWith(recordSha.toLowerCase())`; the text names both SHAs. **Repo mismatch:** `record.pr.repo` ≠ `owner/repo`, case-insensitive. Both are warnings only; the conclusion stays `success`, per `CLAUDE.md` → Domain Model.
   - (b) A two-column table: Reviewer (`name`, `kind`, `tier` if present), Rounds, Material findings (`n` with fixed/recorded counts), Advisory findings (same), Questions answered (`answered` of total), Task, Recorded at. **Task** is `task_ref` if present. Otherwise use the first match of `/\b[A-Z][A-Z0-9]+-\d+\b/` in `target.prTitle`, marked `(from PR title)`. Otherwise `—`.
   - (c) If any material finding has status `recorded`, a "Material findings not fixed" list (BRIEF §2.1: allowed, but visible).
   - (d) A findings detail table `Severity | Status | Summary`. Truncate rows to keep the summary within the limit, and add `Table truncated — the full record is in the check's details.`
   - (e) A closing line: `Attested by this repository, not proven.`

   Escape user strings: `|` → `\|`, and CR/LF → a space.
4. `text` for `valid`: the `raw` file text in a fenced `json` block whose fence is one backtick longer than the longest backtick run in `raw` (minimum 3), so content can't break out of the fence. If that exceeds `OUTPUT_LIMIT`, `text` becomes a note instead: `Record is N characters, too large to embed. Read <path> at <headSha>.`
5. Tests first, seen red: `test/to-check-run.test.ts`, using TASK-001's fixtures and builder, plus `test/fixtures/huge.json` made by the builder at test time (no file needed).

**Acceptance Criteria:**
- [x] valid → `success`. Extracting the fenced block from `output.text` and running `JSON.parse` gives a value deep-equal to the input file's (§5.2).
- [x] missing → `neutral` with `No review recorded`. invalid → `neutral` with every error listed (§5.3).
- [x] A record whose `head_sha` doesn't prefix `target.headSha`, and the brief example (`abc123…`), each show the stale warning. A matching full or 7+ character SHA shows none (§5.4).
- [x] A test runs `toCheckRun` over missing, invalid, valid, stale, repo-mismatch and huge inputs and asserts no conclusion is `'failure'` (the type makes it unrepresentable; the test guards the runtime path) (§5.5, first half).
- [x] A huge record → `summary.length` and `text.length` ≤ 60,000, with the truncation note present.
- [x] A finding summary containing `|`, a newline and a run of four backticks renders without breaking the table or the fence.
- [x] `task_ref` absent with PR title `VOVO-77 fix login` → Task shows `VOVO-77 (from PR title)`.

**Build notes (2026-11-24):** Red first: with the module absent the file failed to load; against a stub, 16 of 20 failed at assertion level (the 4 a stub satisfies are the negative ones: no stale warning, no unfixed section, one huge field within the limit, never `failure`). TASK-001's BOM fold is taken here: `validText` strips one leading U+FEFF before embedding (the record's content is unchanged; a BOM inside the fence made the block unparseable), test seen red with the strip disabled. Added beyond the steps: a `Field | Value` header row on the two-column table; each record string clipped at 1,000 characters (`MAX_CELL`), so one huge field cannot crowd out the summary (test added); CRLF becomes one space, not two; the invalid list's error strings are flattened like cells. `SYSTEM_MAP.md`: core description now includes mapping. The Write tool turned a `\uFEFF` escape into a literal U+FEFF in source and test; replaced with the escape.

**References:** BRIEF §2.2, §3; `CLAUDE.md` → Domain Model, Code Style (size limits).

**Checks (review stop, 2026-11-24):** none beyond the review stop; approved by the owner at *approve*.

---

### TASK-001: Project scaffold, record schema v1 and validation core
**Status:** COMPLETED  
**Completed:** 2026-11-24  
**Priority:** Critical  
**Duration:** 1 day  
**Category:** Backend  
**Depends On:** None  
**Summary:** The repo builds and tests, and `schema/review-record.v1.json` plus `loadRecord`/`validateRecord` turn a file into a valid record or a list of errors.  
**Ready:** 2026-11-24 @ 88008fa — premises run in a scratch probe; BUILD check 2026-11-24: listing `ready` at HEAD, first batch member (no earlier snapshot), no `after TASK-x` premises  
**Source:** BRIEF §2.1, §3, §5.1, §5.7  
**Questions:** none  
**Review:** `/code-review` (high) — 2 material / 9 advisory, 2 rounds. Fixed: UTF-8 BOM rejected as "not valid JSON" (`src/core/load-record.ts`, test seen red first); round 2: a literal U+FEFF in the source replaced by the `\uFEFF` escape. Left: unbounded file size / `allErrors` can exhaust memory and fail the job → **card** (breaks the never-block promise, reproduced by the reviewer; the size cap is a behaviour the card does not specify); BOM kept in `raw` → **fold** onto TASK-002 (its §5.2 round-trip); enum/const errors omit the allowed values, whitespace-only required strings pass `minLength: 1` → **card (d)**, owner decides before v1 ships (one-way door); strict-compile test uses its own Ajv, hand-written types can drift from the schema, PowerShell UTF-16 output, map check on untracked files → **drop** (see batch report). Structure gate: agent pass clean (map check on a scratch index, since the files are untracked); render + approval at the batch review stop.

**Description:** Creates the TypeScript project and the contract everything else depends on. The schema is the contract review-gate will read, so after release v1 may only gain optional fields (ARCHITECT → Contract stability). This card also loads and validates a record file. No GitHub calls, no Action, no CLI yet.

**Required fields — decided by the owner 2026-11-24 (one-way door: the required set cannot be tightened in v1 later):** required `schema`, `pr.repo`, `pr.number`, `pr.head_sha`, `reviewer.name`, `reviewer.kind`, `rounds` (≥ 1), `findings` (may be empty), `questions` (may be empty), `recorded_at`; in each finding all of `severity`/`summary`/`status`; in each question `question` + `answered`. Optional: `task_ref`, `reviewer.tier`, `questions[].asked_by`, `questions[].answer`. `pr.head_sha` is a non-empty string with **no hex pattern**, because the brief's §2.1 example literally holds `"abc123…"` (with an ellipsis) and §5.1 requires that example to validate.

**Technical Constraints:**
- Critical Rules 2 (separate `ReviewRecord` input type), 6 (parse as `unknown`, validate before touching fields), 7 (strict, no `any`, `Conclusion` excludes `'failure'`), immutability (`readonly`, `ReadonlyArray`).
- **Runtime is Node 24, not 20:** GitHub removed Node 20 from Actions runners (changelog 2026-09-24), so `node20` actions no longer run. Use `@types/node@24`; `action.yml` will say `node24` (TASK-003).
- **ESM.** `@actions/core@3` and `@actions/github@9` are ESM-only. `"type": "module"`, `module`/`moduleResolution` `NodeNext`, relative imports with `.js` extensions.
- **Checked in SPEC (2026-11-24, scratch probe):** `ncc@0.45` bundles an ESM TS entry that imports `@actions/core@3`, `@actions/github@9`, `ajv@8` (`Ajv2020` from `ajv/dist/2020.js`), `ajv-formats@3`, and a schema via `import schema from '../schema/x.json' with { type: 'json' }`. It emits `index.js` (ESM, shebang kept) plus a `package.json` `{"type":"module"}` beside it, and the bundle runs outside `node_modules`. `tsc` 5.9.3 typechecks the same imports. `ajv-formats`' default export needs a cast under NodeNext: `(addFormats as unknown as (a: Ajv2020) => void)(ajv)`.
- checked 2026-11-24: `npx tsx` runs the same ESM entry (the `cli` script works); `vitest@5` imports the schema via `with { type: 'json' }`; `Ajv2020({ strict: true })` + `ajv-formats` compiles a schema shaped like step 3 (`urn:` `$id`, `description`s, `format: date-time`) and accepts `head_sha: "abc123…"` plus an unknown field — scratch probe, all passed.
- Pin TypeScript to **5.x** (`typescript@5`; npm `latest` is now 7.x, a different compiler).
- Validator: **Ajv** (owner-approved 2026-11-24) with `allErrors: true`, compiled once at module load (a compiled validator holds no client or token, so it is not the singleton Rule 1 forbids).

**Files and ordered work steps:**
1. `package.json`: `"name": "review-record"`, `"private": true`, `"type": "module"`, `"license": "MIT"`, `"engines": {"node": ">=24"}`, `"bin": {"review-record": "dist/cli/index.js"}`. Scripts: `"typecheck": "tsc --noEmit"`, `"test": "vitest run"`, `"build": "npm run typecheck && ncc build src/bin/action.ts -o dist/action && ncc build src/bin/cli.ts -o dist/cli"`, `"cli": "tsx src/bin/cli.ts"`. Deps: `@actions/core@^3`, `@actions/github@^9`, `ajv@^8`, `ajv-formats@^3`. Dev deps: `typescript@^5`, `@vercel/ncc`, `vitest`, `tsx`, `@types/node@^24`. Run `npm install` to produce `package-lock.json`. (`build` will fail until TASK-003/004 create `src/bin/*`. That is expected here. This card runs `typecheck` and `test` only.)
2. `tsconfig.json`: `target ES2022`, `module`/`moduleResolution` `NodeNext`, `strict`, `resolveJsonModule`, `esModuleInterop`, `skipLibCheck`, `noEmit`, `include: ["src", "test"]`. `vitest.config.ts`: `test.include: ["test/**/*.test.ts"]`. `.gitignore`: append `node_modules/`. Add `.gitignore` to `STACK.md` → Code paths → Backend.
3. `schema/review-record.v1.json`: draft 2020-12 (`"$schema": "https://json-schema.org/draft/2020-12/schema"`), `"$id": "urn:review-record:v1"` (no hosted URL exists to point at), `title`, a `description` on every property taken from BRIEF §2.1's field rules. `schema` is `const: "review-record/v1"`. `pr.repo` uses pattern `^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$`. `pr.number` is an integer ≥ 1. `reviewer.kind` is the enum `human|ai`. `severity` is `material|advisory`. `status` is `fixed|recorded`. `recorded_at` has `format: date-time`. **No `additionalProperties: false` anywhere**: unknown fields are allowed (BRIEF §2.1). Required set per the owner's answer above.
4. `src/types.ts`: `ReviewRecord`, `Finding`, `Question`, `Reviewer`, all fields `readonly`, matching the schema by hand. `export type Conclusion = 'success' | 'neutral'`. `export type LoadResult = { readonly kind: 'missing'; readonly path: string } | { readonly kind: 'invalid'; readonly path: string; readonly errors: ReadonlyArray<string> } | { readonly kind: 'valid'; readonly path: string; readonly record: ReviewRecord; readonly raw: string }`. `raw` is the file text exactly as read; TASK-002 embeds it unchanged.
5. `src/core/constants.ts`: `CHECK_NAME = 'review-record'`, `SCHEMA_ID = 'review-record/v1'`, `DEFAULT_RECORD_PATH = 'review-record.json'`.
6. `src/core/validate-record.ts`: `validateRecord(data: unknown): { readonly ok: true; readonly record: ReviewRecord } | { readonly ok: false; readonly errors: ReadonlyArray<string> }`. Each error reads `` `${instancePath || '(root)'} ${message}` ``, e.g. `/rounds must be >= 1`.
7. `src/core/load-record.ts`: `loadRecord(path: string, readFile: (path: string) => Promise<string | undefined>): Promise<LoadResult>`. `undefined` → `missing`. `JSON.parse` throws → `invalid` with `not valid JSON: <message>`. Otherwise validate → `invalid` or `valid`. The function never throws: if `readFile` itself rejects, that becomes `invalid` with `could not read file: <message>`. (The entry points build `readFile` so that ENOENT returns `undefined`.)
8. Tests first, seen red (BRIEF §5.7): `test/fixtures/brief-example.json` holds the §2.1 example **verbatim, ellipsis included**. Also add `test/fixtures/invalid-*.json` (bad `kind`, `rounds: 0`, missing `pr`, wrong `schema` const) and `test/fixtures/extra-fields.json`, plus a record builder `test/support/build-record.ts`. Then `test/schema.test.ts` and `test/load-record.test.ts`.
9. `SYSTEM_MAP.md`: add a `core` component (`src/core/**`, `src/types.ts`, `schema/**`), add `test/**` to **Not on the map**, and draw the Mermaid node. Run the map check and the structure gate (its first component).
10. Docs Node 20 → 24: `STACK.md` (Language row), `backend/CLAUDE.md` (Stack, Tech Stack, `action.yml` comment in the tree), `backend/ARCHITECT.md` (Project Context). `backend/BRIEF.md` is the owner's and is not edited.

**Acceptance Criteria:**
- [x] `npm run typecheck` and `npm test` pass. Each test below was seen failing before its code existed.
- [x] `validateRecord(JSON.parse(brief-example.json))` → `ok: true` (§5.1). The schema itself compiles under `Ajv2020` with `strict: true`.
- [x] Each `invalid-*` fixture → `ok: false`, with the offending path in an error string.
- [x] `extra-fields.json` (unknown top-level and nested fields) → `ok: true`.
- [x] `loadRecord` → `missing` when `readFile` returns `undefined`; `invalid` on malformed JSON, on a rejecting `readFile`, and on a schema failure; `valid` with `raw` byte-identical to the file text.
- [x] No `any` in `src/`; `Conclusion` has no `'failure'` member.
- [x] Map check clean for `core`; Node 24 reflected in the three docs.

**Build notes (2026-11-24):** Red first: every test failed with the modules absent; against stubs, 16 of 26 failed at assertion level (the 10 that passed were the schema-compile test, whose schema existed, and rejection/missing tests a stub returning `ok: false`/`missing` satisfies; all had been red before). Added beyond the steps: a BOM test (review fix); a `core ↔ file system` seam row in `SYSTEM_MAP.md`; project config files under **Not on the map**; the validator named in `backend/CLAUDE.md` → Tech Stack; `backend/AGENTS.md` re-emitted. `package.json` also carries `"version": "0.0.0"` and a `description`. Installed: `typescript@5.9.3`, `vitest@5.1.1`, `ajv@8.20.0`, `@actions/core@3.0.1`, `@actions/github@9.1.1`.

**References:** BRIEF §2.1, §5.1; `CLAUDE.md` → Critical Rules, Domain Model; `TEST_GUIDE.md`.

**Checks (review stop, 2026-11-24):** structure gate approved by the owner at *approve* (map render); no other user check. Folds and cards from its review filed after the batch commits.

---

_Last Updated: 2026-11-30_
