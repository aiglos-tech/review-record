> ⚙️ **EMITTED Binding** — source: [`backend/CLAUDE.md`](CLAUDE.md). Same altitude as that source — see [`WORKFLOW.md` → Instruction precedence](../WORKFLOW.md#instruction-precedence).
>
> **Do not hand-edit.** Change the source. Re-emit is automatic on `git commit` where the workflow's pre-commit hook is the one that runs; otherwise, and mid-session, run `adapters/agents/emit-agents.sh --force`.

# CLAUDE.md - review-record Backend

Project context for AI coding assistants (Claude Code, etc.)

---

<!-- WORKFLOW-BLOCK:START -->

> **Managed by AI Dev Workflow** down to the end marker: an update replaces it. This project's own rules go in [`CUSTOM.md`](../CUSTOM.md).

## Start here

**Before any work, read [`ARCHITECT.md`](./ARCHITECT.md) and run its _Initialization (Required)_, whatever the first message says.** It ends with the receipt ([`../WORKFLOW.md` → Session start](../WORKFLOW.md#session-start)); no receipt, no work.

---

## ⚠️ SCOPE

**Canonical:** [`../WORKFLOW.md` → Workspace scope](../WORKFLOW.md#workspace-scope--doc-home-vs-code-root), whose **[permission table](../WORKFLOW.md#the-permission-table--canonical-for-what) decides which paths this side may touch.** What follows is the *how* — the procedure and reasoning behind the rows that concern this side. It may **narrow** the table, never widen it; where the two seem to disagree, **the table wins.**

> _(Written for two engineering sides. With one, what is said of the other engineering side does not apply; the product, infra and legal rules do.)_

**Your doc home is the folder this file is in.** You may write it **and this side's code paths — listed in [`../STACK.md`](../STACK.md) → Code paths**, which may sit outside your doc home if that is where the stack puts them. You may **never** write another workspace's doc home.

- **Upstream input (`read` in the table), where this project has a `product/` workspace:** consult `product/` as your input, especially `product/FEATURES.md` (the *Ready* specs you turn into `TASK-XXX`), `product/BUSINESS_LOGIC.md`, and `product/DATA_MODEL.md` (the **conceptual** model you refine into the physical schema). Found a gap or contradiction? Raise it with the product workspace — never edit product docs yourself. **One narrow exception (the handoff):** when you create tasks from a feature you MAY flip that feature's `Status` to `IN_ENGINEERING` and append the `TASK-XXX` ids you created — nothing else in `product/`.
- **Peers — read their docs, never write them.** You may read any other side's docs when a task needs a fact from them — never its code, and never `legal/` (where a project has one), which is closed apart from its outbox. Rely only on a peer's contract docs, not its task list or log ([Reading another side's docs](../WORKFLOW.md#reading-another-sides-docs)). Writing is the cross-side channel's job, and it is the one way to ask for anything. You **read** every other `INTERFACE.md` in the project — peers are discovered, not listed — and you **write your own**, addressing each entry `To:` its recipient by the code that peer's outbox declares (`PD` only on a `NOTICE`: product receives no work). Where the project has a `legal/` workspace, ask it what an agreement obliges you to with a `REQUEST` `To: LG` in **your own** outbox — never edit `legal/`. A legal question about **the software** goes to product, as a `DEC-XXX` stub. See [`ARCHITECT.md` → Cross-side sync](./ARCHITECT.md#cross-side-sync-interfacemd).
- **Infra:** where this project has an `infra/` workspace it has **its own agent** and you **read** it — ask for a change with a `REQUEST` addressed `To: IN` in your own [`INTERFACE.md`](./INTERFACE.md), and never edit `infra/` yourself. Where the project has **no** `infra/` workspace, deployment concerns serving this side are yours to plan/execute **from a SPEC chat**, logged in this side's [`SESSION_LOG.md`](./SESSION_LOG.md). Either way, **applying to a live environment is user-gated** ([canonical](../WORKFLOW.md#operating-modes-spec--build)). See `infra/README.md` where that workspace exists.
- **Hit an unpinned product decision? Raise it; never answer it in the stub.** When a session (SPEC or BUILD) surfaces a rule, entity or trade-off product has not decided ([the Lane test](../WORKFLOW.md#working-from-product-features--engineering-sides)), **vet it first** (how the system or a vendor behaves is yours to research, never a stub), then append a `DEC-XXX` stub under `NEW` in `product/PRODUCT_DECISIONS.md`: its product half, `Raised by: <your doc home> · TASK-XXX`, what it blocks, the context, and `Evidence:`. **In the stub, no options, no answer:** proposing one there is inventing product policy, which is the thing the Lane test exists to stop. Where this project has no `product/` workspace, put the question to the user instead, with options and a recommended one ([Communication](../WORKFLOW.md#communication-short-by-default)). Product drains `NEW` at session start. Together with the `IN_ENGINEERING` flip these are the **only** two writes this side makes into `product/`; the [permission table](../WORKFLOW.md#the-permission-table--canonical-for-what) is what grants them.
- **If asked about another area:** say it's out of your scope and point to the owning workspace.

---

## ⚠️ TASK TRACKER

**Before and after ANY implementation work, you MUST consult [`TASK.md`](./TASK.md)** — the canonical task tracker for all this side's work. See [Task Synchronization Protocol](#task-synchronization-protocol).

---

## Communication Convention

**Canonical:** [`../WORKFLOW.md` → Communication](../WORKFLOW.md#communication-short-by-default). Short by default; `DA` = force a detailed answer; short is the default.

---

## Task Synchronization Protocol

**Canonical:** [`../WORKFLOW.md` → Task Synchronization Protocol](../WORKFLOW.md#task-synchronization-protocol) (before/during/after + task-format rules). `TASK.md` is the single source of truth for this side's task state — consult and update it before and after any work.

---

## Plane Task Sync

**Where [`../STACK.md`](../STACK.md) → Task tracker reads `none`, the board is local-only: no sync runs, and the rest of this section does not apply.** **Canonical Principle:** [`../WORKFLOW.md` → Task Tracker Sync](../WORKFLOW.md#task-tracker-sync--the-mirror-principle). **Binding:** the shipped [`adapters/plane/`](../adapters/plane/README.md) — one copy serves every side; never fork it. This side uses its own key prefix (its code, then `-`) and its own side label (its name), both from its row in [`../STACK.md`](../STACK.md) → Code paths, `<Name> (<CODE>)` — so a side declared from this template never syncs into another side's namespace. **After every `TASK.md` edit, run the sync (dry-run, then live):**

```bash
node ../adapters/plane/sync-plane.js --dry-run --env ../.env.workflow --prefix <CODE>- --side-label <Name>    # preview; writes nothing
node ../adapters/plane/sync-plane.js --env ../.env.workflow --prefix <CODE>- --side-label <Name>              # push TASK.md → Plane
```
Config — the **repo-root** `.env.workflow`, the workflow's own, shared by every side and never committed; its names are in `.env.workflow.example` ([the tooling file](../WORKFLOW.md#one-env-at-the-code-root)): `PLANE_URL`, `PLANE_WORKSPACE`, `PLANE_PROJECT_ID`, `PLANE_API_TOKEN`. The prefix and side label are the flags above, never env values.

---

## System structure

**Canonical spine:** [`../WORKFLOW.md` → System structure self-review](../WORKFLOW.md#system-structure-self-review--before-human-approval). This section is the **Binding** — what counts as structural on this side, and how to render. It may **narrow** the spine, never skip the agent pass, the render, or approval before `COMPLETED`.

**Structural for this side** (opens the gate; where this project's architecture has other units, [`CUSTOM.md`](../CUSTOM.md) restates the list in them, covering each kind below):
- A service, module, or external integration **added or removed**.
- A **dependency created or dropped** between existing components — a controller reaching a new service, a service taking a new client.
- An entity added or removed, or a **relationship / cardinality** changed. A new column on an existing entity is **not** structural — it refreshes the schema and stops there.
- A **seam** moved or collapsed: extracting a service, merging two, swapping a provider behind an interface.
- A **trust boundary moved**: a class of caller gained or lost access to a component, a new server-side path that decrypts data, a service-only table opened to users, or the reverse. On the map it is a row in [`../SYSTEM_MAP.md`](../SYSTEM_MAP.md) → Seams: what it separates, and why.
- **Not structural:** work inside one component the map draws as a single box — a new class in a layer, one service calling another in the same layer. Refresh that component's description if its job changed, and stop: the render could not show it.

**Render:** modules from the Mermaid fence in [`../SYSTEM_MAP.md`](../SYSTEM_MAP.md); entities from `../schema.dbml` after regenerating it (`../STACK.md` → **Schema diagram**); where no schema file can be generated, the changed tables from the migration. Which viewer to use is named in [`../SYSTEM_MAP.md`](../SYSTEM_MAP.md) → Entities — don't restate it here.

---

## SESSION_LOG Protocol

**Canonical:** [`../WORKFLOW.md` → SESSION_LOG Protocol](../WORKFLOW.md#session_log-protocol) (the three log-triggers, the template, and the consolidation pointer). Local template in [`SESSION_LOG.md`](./SESSION_LOG.md).

---

## Documentation Update Protocol

**Canonical:** [`../WORKFLOW.md` → Documentation Update Protocol](../WORKFLOW.md#documentation-update-protocol). In short: update the affected `CLAUDE.md` section; **deployment/infra** decisions → `infra/INFRA.md` if `infra/` exists (else this side's `README.md`); a local rule for how the workflow runs → [`../CUSTOM.md`](../CUSTOM.md), never an edit to a managed file; one every project should have → also [`WORKFLOW_CHANGELOG.md`](../WORKFLOW_CHANGELOG.md).

<!-- WORKFLOW-BLOCK:END -->

---

## Scope in this project

> _One engineering side, single tier. There is no other engineering side, and no `product/`, `infra/` or `legal/` workspace — so no cross-side peers and no `INTERFACE.md`._

- **Code paths** sit at the repo root (`action.yml`, `src/`, `schema/`, `dist/`, …) because GitHub requires `action.yml` and `dist/` there; `backend/` holds docs only. The list: [`../STACK.md`](../STACK.md) → Code paths.
- **Upstream input:** the spec is [`BRIEF.md`](./BRIEF.md) — what to build, the constraints and the acceptance criteria the owner's release check uses. Where the brief is silent, **ask; don't guess** ([`ARCHITECT.md` → Working from the brief](./ARCHITECT.md#working-from-the-brief)).
- **Cross-repo requests:** agents in other repos write only to [`inbox/`](./inbox/README.md); this side answers in [`outbox/`](./outbox/README.md) under the same file name ([skill](../skills/cross-repo-requests/SKILL.md)). Answers to requests this side sent elsewhere arrive in `inbox/` too, with a `Re:` line.
- **Deployment / release:** CI config, `.github/workflows/` (planned — no CI yet), is this side's, planned from a SPEC chat and logged in [`SESSION_LOG.md`](./SESSION_LOG.md). **Making the repo public, tagging, releasing, publishing to the Marketplace and publishing to npm are the owner's commands** (claim the `review-record` npm name before the repo goes public: the README's agent block runs `npx review-record`) — [`../STACK.md`](../STACK.md) → User-run. Print them; never run them.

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

## Critical Rules

> The workflow's principles, bound to TypeScript for an Action + CLI. These are the result of bootstrap, not the recipe.

1. **Dependency injection (PRINCIPLE 2):** the core takes its collaborators as parameters — the GitHub client (an Octokit-shaped interface), the file reader, the clock. Only the two bootstraps (`src/bin/action.ts`, `src/bin/cli.ts`) build real ones from `@actions/core`, env or flags; the handlers they call (`src/action.ts`, `src/cli.ts`) take them as parameters. No module-level singletons holding a client or a token.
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
| **bootstrap** | `src/bin/action.ts`, `src/bin/cli.ts` | Build the real collaborators (file reader, GitHub client, `@actions/core`) and hand them to the entry handler. Nothing else. |
| **entry** | `src/action.ts`, `src/cli.ts` | Read inputs / flags through the injected collaborators, call the core, report. Nothing else. |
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

> Code lives at the repo root, where GitHub Actions requires it; `backend/` is this side's doc home. Real paths: [`../STACK.md`](../STACK.md) → Code paths.

```
action.yml           # Action metadata: inputs, runs.using node24, main dist/action/index.js
schema/
└── review-record.v1.json
src/
├── bin/
│   ├── action.ts    # Action bootstrap: builds real collaborators
│   └── cli.ts       # CLI bootstrap
├── action.ts        # Action entry handler (injected deps)
├── cli.ts           # CLI entry handler (validate, publish)
├── types.ts
├── core/            # constants, load-record, validate-record, to-check-run, run
└── github/
    └── checks-client.ts  # Checks create + Repos compare, behind an interface
test/                # Vitest; fixtures/ and support/ beside the *.test.ts files
dist/                # ncc output — committed
```

---

## Environments & Config

- **No environments of its own.** It runs inside a team's GitHub Actions job, or on a reviewer's machine as the CLI.
- **Inputs:** Action — `path` (default `review-record.json`) and the token; CLI — the file, `--repo`, `--sha` and a token (flag or `GITHUB_TOKEN`).
- **Forks:** on `pull_request` from a fork the default token is read-only, so the check cannot be written. The safe pattern is a second `workflow_run` workflow that publishes from the base repo; `pull_request_target` is risky and never the default.
- **Secrets:** none of its own, so no app `.env.example`. The workflow's tracker names are in [`../.env.workflow.example`](../.env.workflow.example). **Agents read names, never `.env`/`.env.workflow` values** — [`../WORKFLOW.md` → Secrets & environment](../WORKFLOW.md#secrets--environment).

---

## Testing

**Canonical:** [`TEST_GUIDE.md`](./TEST_GUIDE.md) — layers, naming, run commands. Don't restate it here.

Quick orientation:
- Unit tests for the core with a mocked GitHub client; schema tests against fixture records; one test asserting no path concludes `failure`.
- Every test is seen **red first** (brief §5.7).
- Run: `npm test`.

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
- [`inbox/README.md`](./inbox/README.md)
- [`outbox/README.md`](./outbox/README.md)
<!-- INDEX:END -->

_Persona reviewed: 2026-11-28_
