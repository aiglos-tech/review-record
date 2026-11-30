# STACK — resolved project stack

> This is the **single source of truth** for the concrete stack. The docs reference it; when a value changes, change it here.

| Attribute | Value |
|---|---|
| Project name | `review-record` |
| Shape | `one side, single tier` — a GitHub JavaScript Action plus a CLI from the same code, built and released as one unit; no UI, no server. Doc home `backend/`; no `product/`, `infra/` or `legal/` workspace, so no cross-side peers |
| **Backend** | |
| Language | `TypeScript 5 (strict), on Node 24` — GitHub removed Node 20 from Actions runners (2026-09-24), so `action.yml` uses `node24`; ESM (`"type": "module"`) |
| Framework | `GitHub JavaScript Action (`@actions/core`, `@actions/github`) + a CLI entry point on the same core` |
| Build tool | `npm; `@vercel/ncc` bundles each entry point into the committed `dist/`` |
| Database / persistence | `none — holds no data; runs in each team's own CI` |
| Auth | `a GitHub token: the workflow's `GITHUB_TOKEN` in the Action (permissions `checks: write`, `contents: read`), a token passed to the CLI's `publish`` |
| Test framework | `Vitest` |
| API base path | `n/a — no HTTP API; the public contract is `schema/review-record.v1.json`, the `action.yml` inputs and the CLI's arguments` |
| **Frontend** | |
| Language | `n/a — no frontend side` |
| Framework | `n/a — no frontend side` |
| Build tool | `n/a — no frontend side` |
| Test framework | `n/a — no frontend side` |
| Styling | `n/a — no frontend side` |
| **Shared** | |
| Task tracker | `none` — a local-only board: no side runs a sync. To wire **Plane** later, set this row to Plane (one-way sync from `TASK.md`, key prefix `BE-` backend) with credentials in the repo-root `.env.workflow`, prefix and side label as flags in the side's command |
| Persona — backend | `Ledger` |
| Persona — frontend | `n/a — no frontend side` |
| Persona — product (Product Lead) | `n/a — no product workspace` |
| Persona — infra | `n/a — no infra workspace` |
| **Legal entity** — product's `PRIVACY.md` / `TERMS.md`, and `legal/` where a project has one | |
| Company / legal entity | `n/a — no product or legal workspace; the code is MIT-licensed by its owner` |
| Governing-law jurisdiction | `n/a — no product or legal workspace` |

## Code paths (per side)

A workspace directory is a persona's **doc home**; code lives where the stack puts it. Record each side's writable code paths here — this is what its `SCOPE` wall points at. Canonical rule: [`WORKFLOW.md` → Workspace scope](./WORKFLOW.md#workspace-scope--doc-home-vs-code-root).

> **More than two engineering sides?** Add a row per side. Each also needs a short cross-side code (`BE`, `FE`, `WEB`, `APP`, …) and, where several are client surfaces, one must be marked **primary** — it owns the canonical UX flows the others reference. Canonical rule: [`WORKFLOW.md` → Cross-side sync](./WORKFLOW.md#cross-side-sync-interfacemd).

| Side | Doc home | Code paths (writable) |
|---|---|---|
| Backend (`BE`) | `backend/` | The repo root minus the workflow's files: `action.yml`, `package.json`, `package-lock.json`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`, `src/`, `schema/`, `test/`, `dist/` (ncc output, committed because Actions run it), `.github/workflows/` (none yet), the root `README.md`, `LICENSE`. GitHub requires `action.yml` and `dist/` at the root, so code does not live in `backend/` |
| Frontend | n/a — no frontend side | — |
| Infra (`IN`) | n/a — no infra workspace; CI config under `.github/workflows/` is Backend's | — |

> **One side with no subdirectory of its own?** State it as *the repo minus the other doc homes*, e.g. `everything except product/, infra/, legal/` — and list the platform-owned directories explicitly (they are code, not docs). **Never move source code to fit the doc layout.**

## Commands

> **A side this project does not have** — the Backend or Frontend block above, a column below — is marked `n/a — no <side> side`, not deleted: the row is where a side added later lands. A fused `engineering/` side is no absent side: its table has one column. **A side that runs commands of its own gets a column here** — an infra side's validate, plan or lint (the read-only half of the user-run list) belongs in Commands like any other side's.

> **`none yet` names its card** (`none yet — TASK-XXX`, the card that creates the artifact): a deferral with no card has no owner, and its gate stays off unnoticed.

| Action | Backend | Frontend |
|---|---|---|
| Run dev | `npm run cli -- validate <file>` / `npm run cli -- publish …` (a CLI; no dev server) | `n/a — no frontend side` |
| Build | `npm run build` | `n/a — no frontend side` |
| Test | `npm test` | `n/a — no frontend side` |
| Lint / typecheck | `npm run typecheck` | `n/a — no frontend side` |
| Review (the gate) — Claude Code | `/code-review <tier>` (the built-in reviewer; user-invocation-only, so case 2 when refused), else the `self-review` skill with `<tier>` | n/a — no frontend side |
| Schema diagram | `no data model yet` | — |
| **Map check** — does `SYSTEM_MAP.md` cover the code | `bash adapters/system-map/check-map.sh --side backend` | n/a — no frontend side |
| **Structure check** — do the code's connections match *Depends on* (optional, [needs a pinned Floorplan](./adapters/system-map/README.md#structure-check--the-edges-optional)) | `none` | same |
| Contract check — flags a breaking API change | `none` — a breaking change to `schema/review-record.v1.json` ships as a new version (`v2`), its reason recorded beside the schema | — |
| Review questions | `AI-Question` — the token a reviewer types | same |
| …collect them | `adapters/questions/scan-questions.sh <declared paths>` | same |
| **User-run** — changes a live environment | `gh repo edit --visibility …`, `git tag …`, `git push --tags`, `gh release create …`, publishing to the Marketplace, `npm publish` (the owner, at release, after setting `version`), `npm run cli -- publish …` against a real repository | same |
| **Read-only ops** — reads a live environment | **Today: none for the agent.** This machine has no `gh` login, by the owner's choice (2026-11-27): the owner pastes a check page's text or `gh pr checks` output, or sends screenshots, until a scoped check-runs read exists (asked of the workstation, `review-record-20261126-02`). Once one does, reads only: `gh pr checks <n> --repo <o/r>`, `gh run view <id> --log --repo <o/r>`, `gh api repos/<o/r>/commits/<sha>/check-runs` (GET). Every other `gh` subcommand is User-run | same |
| **Workflow review** — client-repo mode | `n/a — this repo is ours` | same |
| **Diff opener** — *open diffs* | `bash adapters/diff-open/diff-open.sh --opener vscode --editor-bin code` | same |
| **Cross-side delivery** — where peers' outboxes are read, and how a blocking `REQUEST` gets there ([rule](./WORKFLOW.md#cross-side-sync-interfacemd)) | `none — no remote, and no peer workspace` | same |
| **Background processes** — a dev server, watcher or tunnel a session starts ([rule](./WORKFLOW.md#operating-modes-spec--build)) | `bash adapters/procs/procs.sh start --session <side id>-<card> <label> -- <command>`; `stop --mine <side id>-<card>` when done; `list` at init ([README](./adapters/procs/README.md)) | same |
| **Live UI check** — a built screen against its mock | `none — no UI` | same |
| **Dependency alerts** — known-vulnerable dependencies ([rule](./WORKFLOW.md#dependency-vulnerabilities)) | `GitHub Dependabot alerts → the repo's Security tab, read by the owner (Peter Agada); report-only` — the user switches it on once the GitHub repository exists | same |
| **Archive window** — closed work kept in view | `--keep 10` for [`adapters/consolidate/`](./CONSOLIDATION.md#the-board-moves-by-script): closed cards and outbox entries past the 10 newest move to `*_ARCHIVE.md` | same |
| **Start-up cost** — tokens each persona loads at init | `bash adapters/measure/measure-context.sh` — the files that dominate are what to consolidate ([README](./adapters/measure/README.md)) | same |
| **Task cost** — tokens each task used, from this host's logs (approximate) | `node adapters/measure/task-cost-claude-code.js --project .` on Claude Code; `none` on a host without a reader | same |
| **Context check** — when to advise a fresh session ([rule](./WORKFLOW.md#session-start)) | Claude Code: hook `off` — `node adapters/context-check/context-check.js --print --project backend` from the project root, at a boundary; `on` once you add the hook ([README](./adapters/context-check/README.md)); `none` on a host without a reader (count instead) | n/a — no frontend side |

> **Review questions** is the marker for [the reviewer-questions gate](./WORKFLOW.md#the-reviewer-questions-gate-build) — the token a human types inline while reviewing, **without** its comment wrapper (`//`, `#`, `<!-- -->`), since one baked-in wrapper would silently fail in every other file type. Default: `AI-Question` (the trailing `s` is optional and the match is case-insensitive — it is typed live, and a question lost to a one-character slip is the failure the gate removes). Pass a different token with `--marker`, and add `--exempt <path>` for any doc of your own that *defines* the marker and would otherwise report itself. Record the trigger word your team says out loud here too, if it is not the default.
>
> **Review** is how a host's code reviewer is invoked — the input to the [review gate](./WORKFLOW.md#self-review-before-declaring-done-build--mandatory), which owns the rule: record the command to **try**, not a verdict about the host. Write `<tier>` where the gate's tier belongs; if the command takes no such argument write `no tier arg` — the tier then frames what you ask the reviewer for, and is recorded on the task either way. `none` if it has no reviewer.
>
> **One-host default:** fill the row above (or `none`). **More than one host?** Don't reuse one command for all of them. Add a row per host this project is actually used under (host name, command to try, tier); the agent tries the row matching *this* session and drops a rung if that command fails to run. A user-invocation-only reviewer is still recorded as a command to try — that is what tells the agent it is case 2.

> **User-run** lists every command that changes a live environment: an apply, a deploy, a migration against a shared database, a DNS or certificate change, a secret rotation. **These are the user's to run.** The agent writes the change, runs the read-only half (`plan`, `diff`, `validate`, a dry run — those are not listed), and then **prints** the exact command for the user instead of invoking it. That is how [the live-apply gate](./WORKFLOW.md#operating-modes-spec--build) is kept in practice. List each command, or the prefix that identifies it, e.g. `<iac-tool> apply`, `<platform-cli> deploy --prod`, `<migration-tool> migrate` against a shared database. Write `none` if nothing in this project touches a live environment.
>
> **When in doubt, list it.** Listing a safe command costs one round trip. Leaving out a dangerous one costs an unplanned change to production.

> **Read-only ops** is how the agent **reads** a live environment — status, logs, the deployed version — so it neither rediscovers a log command each session nor asks you to paste output. Record the entry point (a credential switcher, a CLI profile, a read-only token, or `none`) and the read commands. **Where one login can also write, name which of its subcommands are reads**; everything else from that login stays **User-run**. Reading is the agent's own work in any mode ([the live-apply gate](./WORKFLOW.md#operating-modes-spec--build)). The credentials are yours to set up, never the agent's.

> **Workflow review** is the wrapper for [client-repo mode](./WORKFLOW.md#operating-modes-spec--build) — `bash adapters/workflow-review/wf-git` where this repo must not carry the workflow, or `n/a — this repo is ours`. Setup and commands: [`adapters/workflow-review/README.md`](./adapters/workflow-review/README.md).

> **Cross-side delivery** is `none` with no remote: peers' outboxes are read from the working tree. With one, it names the shared branch and the blocking `REQUEST`'s route — *commit to it*, *its own pull request*, or *a docs-only commit the pipeline ignores* — and a peer's outbox is read with `git fetch`, then `git show origin/<branch>:<dir>/INTERFACE.md`: never merged into the working branch. A failed fetch reports the copy's age from `git log -1 --format=%cr origin/<branch>`.

> **Diff opener** is how [the finishing sequence](./WORKFLOW.md#task-synchronization-protocol) opens a task's own diffs when the user asks — **one file at a time**, each waiting until it is closed: `bash adapters/diff-open/diff-open.sh --opener difftool` (your configured `git difftool`; the portable default) or `--opener vscode --editor-bin <bin>` (the editor's diff view; VS Code and its forks). **Because it waits, run it in the background** where the host limits how long one command runs, and react when it exits with *collect or approve?*. Set `DIFF_OPENER` / `DIFF_EDITOR_BIN` to the same values so client-repo mode's `wf-git diff --open` agrees. Details: [`adapters/diff-open/README.md`](./adapters/diff-open/README.md).
>
> **Live UI check** — how the agent that built a screen checks it against its mock ([UI mock gate](./skills/ui-mock-gate/SKILL.md), step 5b): by default the shipped [`adapters/live-ui-check/`](./adapters/live-ui-check/README.md), with the test account signed in by the project's module, its password loaded at run time and never read by the agent. Only three values: that command, `none — no UI` without screens, or `none yet — <card>`. A bare `none` on a side with screens switches the check off unseen.
>
> **Dependency alerts** — the tool; where alerts go; **who reads them**, a person (the repository's owner on the host), never a value the agent reads; `report-only` or the severity that fails CI. Or `none yet — <card>`. Examples, not rules: native host alerts (Dependabot on GitHub), an OSV scanner as a scheduled CI job, the ecosystem's audit command as a stand-in.
>
> **This list is not a security boundary.** An agent that ignores it is not stopped by it. Its value is removing the easy path: the command reaches the session as something to print, never as a step to run.

> **Schema diagram** regenerates `schema.dbml` — the current entity model, referenced from [`SYSTEM_MAP.md`](./SYSTEM_MAP.md#entities) — from whatever this stack **already declares**: migration files, ORM models, or entity definitions. Read declarations that live **in git, not a live database**, so the command works offline and in CI. Only the side that owns the data layer fills it; the other is `—`.
>
> **`no data model yet` is a real answer** — fill it when the project has no entities, and `schema.dbml` simply does not exist until it does. **Never fill this with "hand-maintained":** a hand-written copy of the schema drifts the first time someone forgets, and nothing reports it. Where a stack exposes nothing to generate from, the honest outcome is no file at all.

## Notes

- **No code yet.** `package.json` and its scripts (`cli`, `build`, `test`, `typecheck`) are created by the first BUILD card. The commands above are the names those cards must use. `build` runs the typecheck, then `ncc build` for each entry point into `dist/`.
- **`dist/` is committed.** GitHub runs the Action from the repo at the tagged ref, with no install step. A change under `src/` is not finished until `npm run build` has refreshed `dist/`.
- **The spec is [`backend/BRIEF.md`](./backend/BRIEF.md).** Never-block rule: no code path may conclude a check `failure`.
- **Visibility and releases are the owner's.** The repo stays private until the owner's release check passes. The agent never makes it public, tags, releases or publishes to the Marketplace (see **User-run**).
- **Env:** the Action reads only its `with:` inputs and `GITHUB_TOKEN`. The CLI takes its token from a flag or the `GITHUB_TOKEN` env var, never from a file the agent reads.
