# review-record — Workflow Changelog (for upstreaming to the master)


Records **changes to this project's AI-workflow conventions** — *not* app code, *not* project-specific values — so they can be pulled **UP** into the master ai-workflow. The master's `pull-updates.sh` reads this file and tracks absorbed entry ids, so re-pulling is safe.

**Write every entry conceptually / stack-agnostically.** Describe the *principle*, not the stack wording — that's what lets the master apply it to any stack.
- ✅ "Immutability now also requires response DTOs to be immutable where the language allows."
- ❌ "Changed `final` to allow Java records."

## How to log
When you change a workflow convention (a rule/protocol/section in any `CLAUDE.md`/`ARCHITECT.md`/etc.), append:

```
### WFC-YYYYMMDD-NN — <short title>
**Affects:** <which doc/section, conceptually — e.g. engineering CLAUDE → Critical Rules>
**Change (conceptual):** <principle-level description; no stack-specific wording>
**Rationale:** <why>
```
Give each entry a unique id in the form `WFC-YYYYMMDD-NN` (real date + 2-digit sequence). Keep example ids in prose non-numeric so tooling doesn't mistake them for real entries.

---

## Entries (newest first)

### WFC-20261127-03 — Ship a harness deny for `git push`, so the push gate is enforced, not only stated
**Affects:** spine → Operating Modes (version control is user-gated) and Secrets → Enforcement (per-tool permission bindings); scaffold and apply-updates (what lands in a project's host config).
**Change (conceptual):** The push gate is a hard boundary, but today it rests on the agent obeying prose, and a user's global harness config may allow `git push` in every project. The workflow should ship, for each host it supports, a project-level permission Binding that denies an agent's push in every form: bare, with arguments, and with a working-directory flag before the verb (Claude Code: `Bash(git push)`, `Bash(git push *)`, `Bash(git -C * push)`, `Bash(git -C * push *)` in `.claude/settings.json`). A project-level deny wins over a global allow, so this holds whatever the user's global config says. Scaffold adds it; an upgrade merges it into an existing project settings file without removing the project's own rules. It is a guardrail only, never the only stop: a child process (a script, `make`, `xargs`) can still push, so a credential that asks the human on each use stays the real one. The spine's "none ships with this workflow" line becomes "this one ships, because it enforces a hard boundary"; other permission Bindings stay optional.
**Rationale:** Hit: an owner decided agents never push, and found their global harness config allowed `git push` in every project, so the rule held only as long as each agent obeyed the prose. The project added the four denies locally; every child project has the same gap.

### WFC-20261127-02 — A side that sends cross-repo requests keeps an inbox, and start-up drains it
**Affects:** cross-repo requests skill (where an answer goes; the receiver's setup); each persona's managed Initialization steps; scaffold.
**Change (conceptual):** A side's first cross-repo request is preceded by setting up its own `inbox/` + `outbox/`, so every answer arrives where that side reads at start-up, not in the receiver's outbox that nobody polls. Initialization gains a step, for any side that has an `inbox/`: list the files with no namesake in `outbox/`, card each request, record each answer (`Re:` one of ours) on the card that sent it, and mark that answer handled with a one-line namesake (`READ`) so the listing does not show it forever; the receipt names the count. Not scaffolded into every project: a side that never sends or receives cross-repo requests still pays nothing.
**Rationale:** Hit: a side sent two requests with "answers come in your outbox", found its blocked card depended on remembering to look there, and had to add both the inbox and the start-up drain as local rules. The managed Initialization lists peer `INTERFACE.md` outboxes but no cross-repo inbox, and the listing the skill gives never clears an answer received, since answers are not replied to.

### WFC-20261127-01 — The doc path check skips managed-block paths into a workspace the project does not have
**Affects:** the system-map doc path check (`check-map.sh --docs`) as it reads a persona doc's managed block. Adapter change requested; not forked locally.
**Change (conceptual):** The managed block is copied verbatim into every project, so its conditional references to optional workspaces (product, infra, legal) show as stale wherever that workspace is absent. Inside a `WORKFLOW-BLOCK`, a path under a workspace folder the project lacks should be skipped, or reported apart as *not applicable*, never as stale.
**Rationale:** Hit in this project on its first upgrade to managed blocks: a one-side repo with no product or infra workspace got seven false stale paths it cannot fix (the block is replaced on update), burying the one real finding.

### WFC-20261125-01 — Board listing crashes on a card whose work steps quote a bare path separator
**Affects:** the board listing's readiness check (the part that reads the files a card's work steps name, and diffs them since the `Ready:` commit). Adapter change requested; not forked locally.
**Change (conceptual):** When the readiness check turns a card's quoted tokens into file paths, it must drop any token that normalises to an empty path (for example a quoted lone path separator). If the diff command still fails, it should report that card as *unchecked*, naming the failure, rather than abort the whole listing.
**Rationale:** Hit in this project. A card's step said a path is shown "with `/` separators". The quoted slash normalised to an empty pathspec, `git diff` exited 128, and the listing crashed for every card, not just that one. One card's wording should never take the board down. Rewording the card is the workaround, and it is fragile.

---

_Last Updated: 2026-11-27_
