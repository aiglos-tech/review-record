# SYSTEM MAP — review-record


**What exists, not what was planned.** This file and `schema.dbml` record the system's **current state**. Where this project has a `product/` workspace, `product/DATA_MODEL.md` records **intent** — what was decided. The two are allowed to differ — the difference is information (what the system became versus what was designed), not staleness to paper over.

Every other structural doc in this project is a **list**: a directory tree, a layer table, an endpoint table. This one is about the **edges** — what the pieces are and how they reach each other. Keep it at that altitude: components and their relationships, never a file-by-file mirror of the source tree (code paths are declared in [`STACK.md`](./STACK.md)).

Owned by the engineering side(s) — see the [permission table](./WORKFLOW.md#the-permission-table--canonical-for-what). Updated as part of the work that changes it, not in a separate pass.

---

## Modules

Two thin entries — the Action and the CLI — over one core (TASK-001 to TASK-004). The core loads a record file through an injected reader, validates it, maps it to the check-run payload, and makes the one write through the injected Checks client. For a stale record it first reads, through the same client, whether the record file is the only change since the reviewed commit (TASK-022). Both entries publish through the same `runReviewRecord`, so they cannot drift.

```mermaid
graph LR
  Action["action entry<br/>inputs + event,<br/>build real deps"]
  Cli["cli entry<br/>validate / publish,<br/>flags + env, exit code"]
  Core["core<br/>load + validate record,<br/>map to check run, publish<br/>(schema v1, types)"]
  Client["github client<br/>Checks write +<br/>compare read"]
  GH[("GitHub REST API<br/>Checks, Repos compare")]
  Action --> Core
  Action --> Client
  Cli --> Core
  Cli --> Client
  Core --> Client
  Client --> GH
```

## Components

| Component | Responsibility | Paths | Depends on |
|---|---|---|---|
| action entry | Reads the Action's inputs and the event (head SHA from the PR, not the merge commit), masks the token, builds the real reader and client, calls `runReviewRecord`, reports outputs or a warning; never fails the job | `src/action.ts`, `src/bin/action.ts`, `action.yml` | core, github client |
| cli entry | Parses `validate` / `publish` and their flags (`node:util` `parseArgs`), takes the token from `--token` or `GITHUB_TOKEN`, builds the real reader and client, calls `loadRecord` (validate) or `runReviewRecord` (publish), prints the outcome and returns an exit code — the one place allowed to exit non-zero, as a local tool | `src/cli.ts`, `src/bin/cli.ts` | core, github client |
| core | Loads a record file through an injected reader, validates it against the v1 schema (`missing` / `invalid` / `valid`), asks the client what changed since a stale record's `head_sha` (only then), maps that result to the check-run payload (`toCheckRun`, pure), and publishes it with one write through the injected client (`runReviewRecord`, never rejects); owns the schema and the record and payload types | `src/core/**`, `src/types.ts`, `schema/**` | github client |
| github client | The one place that calls GitHub, behind the `ChecksClient` interface: `createCheckRun` over Octokit's `checks.create` (the one write), and `changedFiles` over `repos.compareCommitsWithBasehead` (a read, so a head whose only change is the record file is not stale). Both fit `checks: write` + `contents: read`; a Pulls read would need `pull-requests: read`, so none is made | `src/github/**` | GitHub REST API |

**Not on the map:** `test/**`, `dist/**` (ncc output, generated from `src/bin/*`), project config (`package.json`, `package-lock.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`), the licence (`LICENSE`), `backend/**`, the workflow's own files (`adapters/**`, `skills/**`, `.claude/**`, `.githooks/**`, root `*.md`)
**Outside services:** `GitHub REST API`

> One row per node above. If a component's responsibility needs two sentences, it is probably two components. **Paths** are what the [map check](./adapters/system-map/README.md) matches against the code: a component no file matches, or a file no component claims, is drift.

## Seams

A **trust boundary** is a seam too, so it gets a row: who may call a component, how far the token reaches, and what only the GitHub client may touch.

| Seam | What it separates | Load-bearing? |
|---|---|---|
| github client ↔ core | The core never imports Octokit: it calls the `ChecksClient` interface, which only `src/github/**` implements. Tests mock one interface, and the token never reaches the core | Yes — the client merged into the core is a collapsed seam (CLAUDE.md → System structure) |
| core ↔ file system | The core never opens files: `loadRecord` takes a `readFile` reader, and each entry point builds the real one, "no such file" → `undefined` (the Action: ENOENT; the CLI: `missingOnNoSuchFile`, which adds ENOTDIR, ENAMETOOLONG, ELOOP, EINVAL, so a long secret typed as `<file>` is missing, not unreadable). Keeps the core testable without disk and the core's handling identical for both; the CLI's `publish` alone refuses a missing file (BRIEF §2.3) | Yes — CLAUDE.md lists the core reading files itself as a collapsed seam |

## Entities

**No data model** (`STACK.md` → Schema diagram: *no data model yet*). The only data is the review record, defined by `schema/review-record.v1.json`.

> **A project with no machine-readable schema to generate from ships no `schema.dbml`.** A missing diagram is honest; a hand-maintained one goes stale silently and is worse than nothing.

---

_Current state. If this disagrees with the code, the code is right — fix this file in the same change._
