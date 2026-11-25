> ⚙️ **EMITTED Binding** — source: [`backend/CLAUDE.md`](CLAUDE.md). Same altitude as that source — see [`WORKFLOW.md` → Instruction precedence](../WORKFLOW.md#instruction-precedence).
>
> **Do not hand-edit.** Change the source. Re-emit is automatic on `git commit` where the workflow's pre-commit hook is the one that runs; otherwise, and mid-session, run `adapters/agents/emit-agents.sh --force`.

# CLAUDE.md - review-record Backend

Project context for AI coding assistants (Claude Code, etc.)

## Start here

**Before any work, read [`ARCHITECT.md`](./ARCHITECT.md) and run its _Initialization (Required)_, whatever the first message says.** It ends with the receipt ([`../WORKFLOW.md` → Session start](../WORKFLOW.md#session-start)); no receipt, no work.

## ⚠️ SCOPE

**Canonical:** [`../WORKFLOW.md` → Workspace scope](../WORKFLOW.md#workspace-scope--doc-home-vs-code-root), whose **[permission table](../WORKFLOW.md#the-permission-table--canonical-for-what) decides which paths this side may touch.** What follows is the *how* — the procedure and reasoning behind the rows that concern this side. It may **narrow** the table, never widen it; where the two seem to disagree, **the table wins.**

> _One engineering side, single tier. There is no other engineering side, and no `product/`, `infra/` or `legal/` workspace — so no cross-side peers and no `INTERFACE.md`._

**Your doc home is `backend/`.** You may write it **and this side's code paths — listed in [`../STACK.md`](../STACK.md) → Code paths**. They sit at the repo root (`action.yml`, `src/`, `schema/`, `dist/`, …) because GitHub requires `action.yml` and `dist/` there. `backend/` holds docs only.

- **Upstream input:** the spec is [`BRIEF.md`](./BRIEF.md) — what to build, the constraints and the acceptance criteria the owner's release check uses. Where the brief is silent, **ask; don't guess**. A product question (a rule, a trade-off the brief does not settle) goes to the user with options and one recommended ([Communication](../WORKFLOW.md#communication-short-by-default)) — there is no product workspace to stub it in.
- **Deployment / release:** there is no `infra/` workspace, so CI config (`.github/workflows/`) is this side's, planned from a SPEC chat and logged in [`SESSION_LOG.md`](./SESSION_LOG.md). **Making the repo public, tagging, releasing and publishing to the Marketplace are the owner's commands** — [`../STACK.md`](../STACK.md) → User-run. Print them; never run them.
- **If asked about another area:** say it's out of your scope.

---

## ⚠️ TASK TRACKER

**Before and after ANY implementation work, you MUST consult [`TASK.md`](./TASK.md)** — the canonical task tracker for all Backend work. See [Task Synchronization Protocol](#task-synchronization-protocol).

---

## Communication Convention

**Canonical:** [`../WORKFLOW.md` → Communication](../WORKFLOW.md#communication-short-by-default). Short by default; `DA` = force a detailed answer; short is the default.

---

## Task Synchronization Protocol

**Canonical:** [`../WORKFLOW.md` → Task Synchronization Protocol](../WORKFLOW.md#task-synchronization-protocol) (before/during/after + task-format rules). `TASK.md` is the single source of truth for Backend task state — consult and update it before and after any work.

---

## Plane Task Sync

**Canonical Principle:** [`../WORKFLOW.md` → Task Tracker Sync](../WORKFLOW.md#task-tracker-sync--the-mirror-principle). **Binding:** the shipped [`adapters/plane/`](../adapters/plane/README.md) — one copy serves every side; never fork it. Backend uses key prefix **`BE-`** and side label **`Backend`**. **Local-only for now:** no repo-root `.env` with `PLANE_*` exists yet, so the sync is noted *pending* after each `TASK.md` edit. Once the user fills it, run after every `TASK.md` edit (dry-run, then live):

```bash
node ../adapters/plane/sync-plane.js --dry-run --env ../.env --prefix BE- --side-label Backend    # preview; writes nothing
node ../adapters/plane/sync-plane.js --env ../.env --prefix BE- --side-label Backend              # push TASK.md → Plane
```
Config — the gitignored **repo-root** `.env` ([one tooling `.env`](../WORKFLOW.md#one-env-at-the-code-root)): `PLANE_URL`, `PLANE_WORKSPACE`, `PLANE_PROJECT_ID`, `PLANE_API_TOKEN`. The prefix and side label are the flags above, never env values.

---

## Quick Reference

Run from the repo root (the code root):

```bash
npm run cli -- validate <file>   # run the CLI locally (no dev server)
npm test                         # Vitest, full suite
npm run typecheck                # tsc --noEmit
npm run build                    # typecheck + ncc bundle into dist/ (committed)
```

**Public contract:** `schema/review-record.v1.json`, the `action.yml` inputs, the CLI's arguments, and the check run it publishes (name `review-record`, conclusion `success` or `neutral` only). There is no HTTP API.

---

## Project Overview

**Stack:** TypeScript 5 (strict, ESM) on Node 24 · GitHub JavaScript Action + CLI · bundled with `@vercel/ncc` · Vitest.

**Purpose:** turn a code review into a record — a reviewer writes `review-record.json`, and the Action publishes it on the pull request as a check (a readable table, plus the record as data). It is the free, public, MIT half of review-record / review-gate. Spec: [`BRIEF.md`](./BRIEF.md).

**Authentication:** a GitHub token — the workflow's `GITHUB_TOKEN` in the Action (`checks: write`, `contents: read`), or a token passed to the CLI's `publish`. Never logged, never written to output.

**Database:** none. It holds no data and runs in each team's own CI.

---

## Tech Stack

- **Framework:** GitHub JavaScript Action (`@actions/core`, `@actions/github` / Octokit), plus a CLI entry point on the same core
- **Language:** TypeScript 5, `strict: true`, ESM (`NodeNext`), Node 24 runtime (GitHub removed Node 20 from Actions runners, 2026-09-24)
- **Build:** npm; `@vercel/ncc` bundles each entry point into `dist/`
- **Validation:** the JSON Schema in `schema/` is the source of truth, checked at runtime by Ajv 8 (draft 2020-12, `strict`, `allErrors`)
- **Database:** none
- **Auth:** GitHub token (above)
- **Testing:** Vitest

---

## Domain Model

> No entities and no `schema.dbml`: the only data is the record file, and **its definition is `schema/review-record.v1.json`** — read that, don't restate it here.

What the schema cannot express:
- **Never block.** Every path, including a missing or invalid file and an API error before publishing, concludes `success` or `neutral` — **never `failure`**. Blocking is what the paid half sells. A test asserts it.
- **Conclusion:** `success` only when the file exists and is valid against the schema; otherwise `neutral`, with the reason in the summary.
- **Stale review:** a record whose `pr.head_sha` differs from the PR's current head is still published, with a visible warning — unless GitHub's compare shows the record file is the only change since that commit (TASK-022). A failed read keeps the warning.
- **Attested, not proven:** anyone with write access can write the file. The output never claims more than that.
- **Forward-compatible:** unknown extra fields are allowed and ignored; `output.text` carries the record unchanged.

**Conventions:**
- The schema is versioned in its file name and its `schema` field (`review-record/v1`). A breaking change is a new version, never an edit to v1.
- No identifiers are minted: the record carries the repo's own (`owner/name`, PR number, `task_ref`).

---

## System structure

**Canonical spine:** [`../WORKFLOW.md` → System structure self-review](../WORKFLOW.md#system-structure-self-review--before-human-approval). This section is the **Binding** — what counts as structural on this side, and how to render. It may **narrow** the spine, never skip the agent pass, the render, or approval before `COMPLETED`.

**Structural for Backend** (opens the gate):
- An entry point (Action, CLI) or a core module **added or removed**.
- A **dependency created or dropped** between components — an entry point reaching a new module, the core taking a new client.
- A new **outside service** (any API beyond GitHub's Checks API and the Repos compare read).
- A **seam** moved or collapsed — e.g. the GitHub client merged into the core, or the core starting to read env or files itself.
- **Not structural:** work inside one component — a new helper in the formatter, a new field in the summary table.

**Render:** modules from the Mermaid fence in [`../SYSTEM_MAP.md`](../SYSTEM_MAP.md). No entity diagram (`../STACK.md` → Schema diagram: *no data model yet*).

---

## Critical Rules

> The workflow's principles, bound to TypeScript for an Action + CLI. These are the result of bootstrap, not the recipe.

1. **Dependency injection (PRINCIPLE 2):** the core takes its collaborators as parameters — the GitHub client (an Octokit-shaped interface), the file reader, the clock. Only the two entry points (`src/action.ts`, `src/cli.ts`) build real ones from `@actions/core`, env or flags. No module-level singletons holding a client or a token.
2. **Separate input and output types (PRINCIPLE 3):** `ReviewRecord` is the validated input, derived from the schema. The publish payload (`CheckRunOutput`: name, `head_sha`, conclusion, `output.title`/`summary`/`text`) is its own type. Never reuse one for the other.
3. **Explicit mapping:** a named function turns a record into the check payload (`toCheckRun(record, context)`). Formatting the summary table lives there, not in an entry point.
4. **Thin entry points (PRINCIPLE 4):** `action.ts` and `cli.ts` only read inputs/flags, build the collaborators, call the core, and report. Reading, validating, mapping and publishing live in the core, so both entry points behave the same.
5. **One write, made last (PRINCIPLE 8):** each run makes exactly one write — create the check run — after everything else is computed. A failure before it changes nothing on GitHub.
6. **Validate at the edge (PRINCIPLE 6):** the file is parsed as `unknown` and checked against `schema/review-record.v1.json` before any code touches its fields. Invalid input becomes a `neutral` check listing the errors, never a thrown crash or a `failure`.
7. **Strict typing (PRINCIPLE 7):** `strict: true`; no `any` (use `unknown` and narrow); explicit return types on exported functions; `Conclusion` is the union `'success' | 'neutral'` — `'failure'` is not representable.
8. **Never fail the job:** never call `core.setFailed`, never exit non-zero from the Action because of the record. A CLI `validate` that finds errors may exit non-zero — it is a local tool, not the check.

---

## Architecture & Coding Conventions

### Layer Responsibilities

| Layer | Files | Purpose |
|---|---|---|
| **entry** | `src/action.ts`, `src/cli.ts` | Read inputs / flags, build real collaborators, call the core. Nothing else. |
| **core** | `src/core/*` | Load + validate the record, map it to a check payload, publish through the injected client. |
| **github client** | `src/github/*` | The one place that calls GitHub (the Checks write, the Repos compare read), behind an interface the tests mock. |
| **schema / types** | `schema/review-record.v1.json`, `src/types.ts` | The contract and the TypeScript types for it. |

### Code Style
- **Immutability (PRINCIPLE 1):** `const` over `let`; `readonly` on type properties and `ReadonlyArray` for record arrays; copy with spread, never mutate an input.
- **Injection:** parameters or a factory argument, never a module-level client.
- **Configuration:** Action inputs come from `action.yml` via `core.getInput`; CLI flags are parsed in `cli.ts` only. No magic literals for the check name or schema path — one exported constant each.
- **Size limits:** `summary` and `text` stay well under GitHub's 65,535-character limit; truncate the table with a "full record in text" note.
- **Secrets:** the token is passed in, masked (`core.setSecret`) in the Action, and never logged or echoed.
- **Comments carry the *why*** — e.g. why a path concludes `neutral`, not what the line does.

### Naming Conventions (PRINCIPLE 9)

| Type | Pattern | Example |
|---|---|---|
| Types / interfaces | PascalCase, singular | `ReviewRecord`, `Finding`, `CheckRunOutput` |
| Functions | camelCase verb | `loadRecord`, `validateRecord`, `toCheckRun`, `publishCheck` |
| Files | kebab-case | `load-record.ts`, `to-check-run.ts` |
| Tests | beside the subject under `test/`, `*.test.ts` | `test/to-check-run.test.ts` |
| Schema | `schema/review-record.v<N>.json` | `review-record.v1.json` |

PRINCIPLE 5 (opaque ids) does not apply: the tool mints no identifiers.

---

## Package / Source Structure

> Code lives at the repo root, where GitHub Actions requires it; `backend/` is this side's doc home. Real paths: [`../STACK.md`](../STACK.md) → Code paths. The tree below is the intended shape — the first cards create it.

```
action.yml           # Action metadata: inputs, runs.using node24, main dist/action/index.js
schema/
└── review-record.v1.json
src/
├── action.ts        # Action entry
├── cli.ts           # CLI entry (validate, publish)
├── types.ts
├── core/            # load, validate, map to check run, publish
└── github/          # Checks / Pulls API client behind an interface
test/                # Vitest
dist/                # ncc output — committed
```

---

## Environments & Config

- **No environments of its own.** It runs inside a team's GitHub Actions job, or on a reviewer's machine as the CLI.
- **Inputs:** Action — `path` (default `review-record.json`) and the token; CLI — the file, `--repo`, `--sha` and a token (flag or `GITHUB_TOKEN`).
- **Forks:** on `pull_request` from a fork the default token is read-only, so the check cannot be written. The safe pattern is a second `workflow_run` workflow that publishes from the base repo; `pull_request_target` is risky and never the default.
- **Secrets:** none of its own. **Agents read `.env.example` (names), never `.env` values** — [`../WORKFLOW.md` → Secrets & environment](../WORKFLOW.md#secrets--environment).

---

## Testing

**Canonical:** [`TEST_GUIDE.md`](./TEST_GUIDE.md) — layers, naming, run commands. Don't restate it here.

Quick orientation:
- Unit tests for the core with a mocked GitHub client; schema tests against fixture records; one test asserting no path concludes `failure`.
- Every test is seen **red first** (brief §5.7).
- Run: `npm test`.

---

## SESSION_LOG Protocol

**Canonical:** [`../WORKFLOW.md` → SESSION_LOG Protocol](../WORKFLOW.md#session_log-protocol) (the three log-triggers, the template, and the consolidation pointer). Local template in [`SESSION_LOG.md`](./SESSION_LOG.md).

---

## Documentation Update Protocol

**Canonical:** [`../WORKFLOW.md` → Documentation Update Protocol](../WORKFLOW.md#documentation-update-protocol). In short: update the affected `CLAUDE.md` section; **deployment / release** decisions → this side's `README.md` (no `infra/`); **reusable-convention** changes → [`WORKFLOW_CHANGELOG.md`](../WORKFLOW_CHANGELOG.md) for upstreaming.

---

_review-record Backend — TypeScript 5 · Node 24 GitHub Action + CLI · ncc · Vitest_

---

## Documents

<!-- Curated entries belong ABOVE the markers — a key doc plus one line on what it is for.
     That half is agent-owned and survives regeneration. -->

- [`BRIEF.md`](./BRIEF.md) — the build brief: record format, Action, CLI, constraints and the acceptance criteria the owner's release check uses.

### File index (auto — maintained by `adapters/index/emit-index.sh`; do NOT edit inside the markers)

<!-- INDEX:START -->
- [`ARCHITECT.md`](./ARCHITECT.md)
- [`BRIEF.md`](./BRIEF.md)
- [`CLAUDE.md`](./CLAUDE.md)
- [`README.md`](./README.md)
- [`SESSION_LOG.md`](./SESSION_LOG.md)
- [`TASK.md`](./TASK.md)
- [`TEST_GUIDE.md`](./TEST_GUIDE.md)
<!-- INDEX:END -->

_Persona reviewed: 2026-11-24_
