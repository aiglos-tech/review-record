# CUSTOM.md — this project's own rules


How the workflow runs **here**. No update touches this file; every persona reads it at start-up. A rule here overrides the workflow procedure it names (in [`WORKFLOW.md`](./WORKFLOW.md), a skill, or a persona doc's managed block), never a hard boundary ([Instruction precedence](./WORKFLOW.md#instruction-precedence)). One every project should have goes upstream too: `log wfc`.

## All sides

_None yet._

## Backend

Moved here from `backend/CLAUDE.md` and `backend/ARCHITECT.md` when their workflow rules became a managed block (upgrade to master `f9df996`).

- **Initialization — also read the brief.** After the block's step 5, read [`backend/BRIEF.md`](./backend/BRIEF.md): the build spec and acceptance criteria, and the source of new `TASK-XXX` (there is no `product/`). In BUILD, read only the sections the named card cites.
- **Initialization — also drain the request inbox.** After the brief, drain [`backend/inbox/`](./backend/inbox/README.md) per [`skills/cross-repo-requests/SKILL.md`](./skills/cross-repo-requests/SKILL.md), and name the counts in the receipt.
- **Operating mode — narrower SPEC.** In SPEC, do **not** run `npm run build` (it rewrites the committed `dist/`) or `npm install` (it can rewrite the lockfile). In BUILD the named task covers code + deps + build/test end-to-end, including refreshing `dist/`. There are no migrations here.
- **Review tier — this side's high-risk surfaces → `high`:** the record schema (`schema/review-record.v1.json` — review-gate depends on it), the conclusion logic (the never-`failure` rule), token handling and the permissions in `action.yml`, the fork / `workflow_run` pattern, and the GitHub API client. Everything else (summary formatting, CLI argument parsing, docs) → `medium`.
- **System structure — what is structural here** (replaces the block's list):
  - An entry point (Action, CLI) or a core module **added or removed**.
  - A **dependency created or dropped** between components — an entry point reaching a new module, the core taking a new client.
  - A new **outside service** (any API beyond GitHub's Checks API and the Repos compare read).
  - A **seam** moved or collapsed — e.g. the GitHub client merged into the core, or the core starting to read env or files itself.
  - A **trust boundary moved** — the token's reach changed: the permissions in `action.yml`, which event runs with a write token (`pull_request` vs `workflow_run` / `pull_request_target`), or the token reaching code outside `src/github/**`. Drawn as a row in [`SYSTEM_MAP.md`](./SYSTEM_MAP.md) → Seams.
  - **Not structural:** work inside one component — a new helper in the formatter, a new field in the summary table.
  - **Render:** modules only, from the Mermaid fence in [`SYSTEM_MAP.md`](./SYSTEM_MAP.md); no entity diagram (`STACK.md` → Schema diagram: *no data model yet*).
