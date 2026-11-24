# SYSTEM MAP — review-record


**What exists, not what was planned.** This file and `schema.dbml` record the system's **current state**. Where this project has a `product/` workspace, `product/DATA_MODEL.md` records **intent** — what was decided. The two are allowed to differ — the difference is information (what the system became versus what was designed), not staleness to paper over.

Every other structural doc in this project is a **list**: a directory tree, a layer table, an endpoint table. This one is about the **edges** — what the pieces are and how they reach each other. Keep it at that altitude: components and their relationships, never a file-by-file mirror of the source tree (code paths are declared in [`STACK.md`](./STACK.md)).

Owned by the engineering side(s) — see the [permission table](./WORKFLOW.md#the-permission-table--canonical-for-what). Updated as part of the work that changes it, not in a separate pass.

---

## Modules

One core so far (TASK-001, TASK-002): it loads a record file through an injected reader, validates it against the schema, and maps the result to the check-run payload. The intended shape, from [`backend/CLAUDE.md`](./backend/CLAUDE.md) → Layer Responsibilities, adds two thin entry points (Action, CLI) over this core, with the GitHub API behind its own client; those components land with their cards.

```mermaid
graph LR
  Core["core<br/>load + validate record,<br/>map to check run<br/>(schema v1, types)"]
```

## Components

| Component | Responsibility | Paths | Depends on |
|---|---|---|---|
| core | Loads a record file through an injected reader, validates it against the v1 schema (`missing` / `invalid` / `valid`), and maps that result to the check-run payload (`toCheckRun`, pure); owns the schema and the record and payload types | `src/core/**`, `src/types.ts`, `schema/**` | — |

**Not on the map:** `test/**`, project config (`package.json`, `package-lock.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`), `backend/**`, the workflow's own files (`adapters/**`, `skills/**`, `.claude/**`, `.githooks/**`, root `*.md`)
**Outside services:** `GitHub REST API` (Checks, Pulls)

> One row per node above. If a component's responsibility needs two sentences, it is probably two components. **Paths** are what the [map check](./adapters/system-map/README.md) matches against the code: a component no file matches, or a file no component claims, is drift.

## Seams

| Seam | What it separates | Load-bearing? |
|---|---|---|
| core ↔ file system | The core never opens files: `loadRecord` takes a `readFile` reader, and each entry point builds the real one (ENOENT → `undefined`). Keeps the core testable without disk and both entry points identical | Yes — CLAUDE.md lists the core reading files itself as a collapsed seam |

## Entities

**No data model** (`STACK.md` → Schema diagram: *no data model yet*). The only data is the review record, defined by `schema/review-record.v1.json`.

> **A project with no machine-readable schema to generate from ships no `schema.dbml`.** A missing diagram is honest; a hand-maintained one goes stale silently and is worse than nothing.

---

_Current state. If this disagrees with the code, the code is right — fix this file in the same change._
