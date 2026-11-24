---
name: reviewer-questions
description: 'Use when the user says "collect" at the review stop, when a reviewer-question marker sits outside the task''s declared files, or before an edit that would touch a marker''s line: how questions are scoped, answered and deleted.'
---

<!-- Generated from skills/reviewer-questions/SKILL.md by adapters/skills/emit-skills.sh — edit the source, not this file. -->

# The reviewer-questions gate — collecting, scoping, answering


Part of the workflow spine, kept here so it loads only when a task needs it. The rule and its trigger stay in [`WORKFLOW.md` → The reviewer-questions gate](../../../WORKFLOW.md#the-reviewer-questions-gate-build) — the automatic stop, the guard scan and the `Questions:` stamp; this is the procedure. Edit it here — `.claude/skills/` holds generated copies.

## Why the questions must be collected

A human reviewing agent output **live** — as it streams past, not after the task closes — naturally leaves questions where they arise, as comments in the code. Meant as discussion, not a defect report. Left uncollected this has **no completeness property**: a question inside a hunk the agent's own diff-scoped attention already touches gets noticed in passing, while the identical question twenty lines away in untouched code is never seen. *"It found some"* is the expected behaviour of incidental discovery, not a malfunction, and no stricter review tier fixes it — the questions are being **discovered**, not **collected**.

## Scope

**Scope it with the review gate's own rule** — scope the findings, not the reading — applied to a new artifact. What that section does not cover is what happens next: an out-of-scope marker needs a **disposition, not a mention**, because a question in a file no session touched is ordinary rather than an edge case, and a report with no owner is how a backstop gets routed around. The human picks one: file it as its own task; leave it to the session that owns that file, while that session is live; or **widen this task's declared scope** to cover it. Answering in place on a spoken "go ahead" is scope-widening by in-session consent, which [Instruction precedence](../../../WORKFLOW.md#instruction-precedence) forbids at every layer — amend the declared set first, so the review gate actually covers the edit.

## Where an answer lands

**Where an answer lands** follows from what it is: a code change belongs in the code; a decision belongs on the card, or in the log when it carries rejected alternatives; a pure explanation becomes a **`why` comment at the site of the question** — the question is itself evidence that a capable reader could not tell why the code was written that way, which is the definition of a missing *why*.

## Deleting the markers

**Delete markers last, as their own announced step, after discussion closes.** Never collect-and-delete in one move — that destroys the question before it is answered — and never interleave deletion with discussion, since the human may still have the file open. **Destroying a marker incidentally is not a lesser violation:** an edit that rewrites the region a marker sits in removes it as a side effect, and the next scan then reports a clean board, which is worse than an honest omission because it looks like proof there was nothing to collect. Treat any edit touching a marker's line as equivalent to collecting it — surface the question before that edit lands.
