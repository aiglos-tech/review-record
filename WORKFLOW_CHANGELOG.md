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
