# review-record Backend — Task Tracker


## Canonical Task Format

**The format and its rules:** [`../WORKFLOW.md` → Canonical Task Format](../WORKFLOW.md#canonical-task-format). Place each task under the matching status section. What Backend adds:

- **`Category`:** Backend | Infrastructure | Integration.
- **Description:** 1-2 paragraphs: what to implement, its role, how it interacts with other components.
- **Technical Constraints** name the [`CLAUDE.md` → Critical Rules](./CLAUDE.md#critical-rules) the card touches: immutability, injection, transactions.
- **Acceptance Criteria** name the method and its expected outcome (`methodSignature(params)` → outcome), and include the tests that confirm the behaviour, or the exception on bad state.

---

**Tracker sync:** local-only for now — no repo-root `.env` with `PLANE_*` yet. Note the sync as *pending* after each edit until the user fills it ([`CLAUDE.md` → Plane Task Sync](./CLAUDE.md#plane-task-sync)).

---

## Plan

_Every open card, in order, under goal sections: [`WORKFLOW.md` → Recommending what to do next](../WORKFLOW.md#task-synchronization-protocol)._

### Now: v1 ready for the owner's release check (BRIEF §5)

6. TASK-006 · SPEC · — (agent+human, no source)

---

## TODO

### TASK-006: Real run on a private test pull request
**Status:** TODO  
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
1. Owner: create a **private** GitHub repo `review-record` and push this repo to it (User-run). Name the account; it replaces `<owner>`.
2. Owner: in review-record → Settings → Actions → General → Access, allow access from repositories owned by the account, so a private action can be used by the private test repo.
3. Owner: in the test repo, add `.github/workflows/review-record.yml` (the agent prints it: the README's five lines, `uses: <owner>/review-record@<full commit sha>`). Open a PR that includes a valid `review-record.json` whose `pr.head_sha` is the PR head. Agent: `gh pr checks <n> --repo <o/r>` → expect `review-record` = success, and the table rendered.
4. Owner: push one more commit without changing the record → agent verifies the stale warning on the new head.
5. Owner: break the record (e.g. `"kind": "bot"`) → neutral with the error listed. Delete it → neutral `No review recorded`.
6. Record each check's URL (from `gh api repos/<o/r>/commits/<sha>/check-runs`) and the owner's screenshots on this card.

**Acceptance Criteria:**
- [ ] Success, stale-warning and both neutral outcomes seen on a real private PR. URLs recorded here (§5.9).
- [ ] The job never shows as failed in any run.
- [ ] The owner approves the recorded results.

**References:** BRIEF §5.9; `STACK.md` → User-run, Read-only ops.

---

## IN_PROGRESS

## BLOCKED

_None._

---

## COMPLETED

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

_Last Updated: 2026-11-24_
