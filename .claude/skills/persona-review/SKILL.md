---
name: persona-review
description: 'Use when the user says "persona review", or asks whether a side''s CLAUDE.md / ARCHITECT.md still fit its work: propose fixes, change nothing until approved.'
---

<!-- Generated from skills/persona-review/SKILL.md by adapters/skills/emit-skills.sh — edit the source, not this file. -->

# Persona review — check a side's persona against its work


Part of the workflow spine, kept here so it loads only when a task needs it. The rule and its trigger stay in [`WORKFLOW.md`](../../../WORKFLOW.md); this is the procedure. Edit it here — `.claude/skills/` holds generated copies.

A side's persona docs are written at bootstrap and read at every start, and the work moves on without them. A stale path, an init step that reads a file that is gone, a rule the work keeps working around: none of it announces itself, and today such drift is found only by chance. **`persona review` is one command, identical on every side,** run when the user asks — never at start-up.

## Two rules that make it safe

1. **Never widen.** No suggestion may grant a write path, skip or soften a gate, or change a mode. A persona's docs carry its scope, and an agent editing its own would grant itself authority ([Instruction precedence](../../../WORKFLOW.md#instruction-precedence): narrow, never widen). Narrowing and clarifying are allowed, and **correcting prose down to the [permission table](../../../WORKFLOW.md#the-permission-table--canonical-for-what) is narrowing**: where prose grants more than the table, the table wins. **A widening finding is refused and reported as refused**, with what it would have granted — it may still be a real need, but that is the user's call through the [permission table](../../../WORKFLOW.md#the-permission-table--canonical-for-what), never this command's.
2. **Route each suggestion by where it belongs:**
   - **project-specific** — the stack, the domain, the user's preferences, a gotcha, a stale path or command → **edit here**: a change on approval to a file this side may write (its persona docs, its own board, its `STACK.md` row where the permission table allows); a fix in a file it may not write is a `REQUEST` to the side that owns it;
   - **a convention** — a rule that is wrong, unclear or contradicts the spine → **`WFC-`**: an entry in `WORKFLOW_CHANGELOG.md`, never a local edit, so the fix reaches the master and every project instead of forking this one ([Documentation Update Protocol](../../../WORKFLOW.md#documentation-update-protocol)).
   - **Both**, when one symptom has a local copy and a spine gap behind it: list it as two items, an `edit here` and a `WFC-`.

**Not a persona generator.** A workspace the project lacks is added with the master's `workspace.sh --add`, never created by this command.

## The procedure

1. **Read the set:** this side's `CLAUDE.md` and `ARCHITECT.md`; the `SESSION_LOG.md` entries of the last 30 days, by date, not by position; `TASK.md` (open cards, and the ten newest closed); this side's Code paths row in [`STACK.md`](../../../STACK.md).
2. **Compare** the persona with what the work shows:
   - rules the work no longer follows, or keeps working around;
   - paths and commands that are stale — run `bash adapters/system-map/check-map.sh --docs --side <side>` first for the paths (a path kept on purpose as history is written `` `path` (removed …) `` and not reported), then check the commands;
   - init steps that read files that are gone, or miss one the work needs every time;
   - spine text restated instead of referenced — a copy is drift waiting to happen. **A Binding is not a copy:** it adds a path, command or checklist the spine lacks; text that only repeats a spine rule is a copy;
   - gotchas in the log that neither the persona nor a doc it points to carries yet.
3. **Output one list.** Each item: the **finding** · its **evidence** (`file:line`, or the log entry's date) · the **proposed change** · its **route** (`edit here` / `WFC-`) · for a `WFC-` item, the drafted entry text. Refused widening items go at the end, marked **refused**. An empty list is a real result: say so.
4. **Wait for approval.** Apply only the approved items. Then write each approved `WFC-` entry (`log wfc`), taking its id by the [read-then-write rule](../../../WORKFLOW.md#documentation-update-protocol).
5. **Rewrite the stamp** — the last line of this side's `CLAUDE.md`, `_Persona reviewed: YYYY-MM-DD_`, to today, replacing a date or `never` — **even when the list was empty or nothing was approved**: a review that found nothing is a real result, and the stamp is how the receipt knows it ran ([Session start](../../../WORKFLOW.md#session-start)). Only a finished review writes a date: an upgrade installs `never`, which the receipt reads as due, so an interrupted review never reads as one that passed.

An edit to a persona doc is a doc change like any other: it follows the side's mode and commit rules, and the `AGENTS.md` Binding is re-emitted as the spine says ([`WORKFLOW.md` → Instruction precedence](../../../WORKFLOW.md#instruction-precedence)).
