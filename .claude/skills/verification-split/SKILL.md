---
name: verification-split
description: 'Use when a task has acceptance criteria only a person can observe, before its review stop: checks the user can make there stay on the card; only one that must wait (a deploy, an email, a device not at hand) becomes its own verification task.'
---

<!-- Generated from skills/verification-split/SKILL.md by adapters/skills/emit-skills.sh — edit the source, not this file. -->

# Verification only a human can run — split it, don't park the card


Part of the workflow spine, kept here so it loads only when a task needs it. The rule and its trigger stay in [`WORKFLOW.md`](../../../WORKFLOW.md); this is the procedure. Edit it here — `.claude/skills/` holds generated copies.

Some acceptance criteria cannot be met by the session that wrote the code: a person has to look at a screen, click through a flow, hold a handset, read a dashboard, wait for a deploy or an email. **Ask one question of each: can the user make this check at the review stop, where they already are?**

- **Yes — a screen in the running app, a click-through, a local run:** it is checked there, on the same card. A second card and a second sitting for a two-minute check is cost with no gain.
- **No — it must wait for an event the stop cannot provide** (a deploy that happens later, an email over a day, real traffic, a device not at hand): split it into a verification task, below. Left on the card, it would hold it `IN_PROGRESS` for weeks, and a board carrying several stops distinguishing *"still being built"* from *"built, waiting on somebody to look."*

A card can have both: what the user checks at the stop stays; only what must wait moves. A check at the stop does not make the card `agent+human` ([`Actor:`](../../../WORKFLOW.md#canonical-task-format)): every card has the user at its review stop.

## At the review stop — the same card

1. **The finished-BUILD report lists each check** ([Communication](../../../WORKFLOW.md#communication-short-by-default)): what to do, step by step (the command to start the app, the screen, the click), and **what counts as a pass**, observable. Start what the agent may start for it (a local dev server, a seeded test account), so the user only looks. Start a server through [`STACK.md`](../../../STACK.md) → **Background processes**, and stop it at *approve*, once the checks are reported ([rule](../../../WORKFLOW.md#operating-modes-spec--build)).
2. ***Approve* waits for them.** The user may answer in any order with *open diffs* and *collect*; an *approve* that has not reported a check's result is answered with that check, asked once, before anything is committed.
3. **Each result is written on the card** at *approve*, under its criterion, the criterion ticked: `checked by the user: <check> — <result>`. A card with no record of its check cannot be told from one whose check was skipped.
4. **A failed check is a finding.** Fix it in this task the way a *collect* answer that changes behaviour is fixed ([finishing sequence, step 4](../../../WORKFLOW.md#task-synchronization-protocol)), then ask the check again; or the user gives it a *card* verdict, filed at *approve*, and the criterion stays unticked with that card's id beside it.
5. **In a batch,** every member's checks are listed in the batch report and run at its one stop; *approve* waits for them all. A failed check gets a *card* verdict and its member is approved, or the member is held back as a stopped member is — not committed, left `IN_PROGRESS` with the failure as its reason — and so is every later member that depends on it or touches its files, since their snapshots carry the failed change; each then finishes as a single BUILD, with no SPEC fix first ([batch skill § 3](../batch-build/SKILL.md#3-the-review-stop--once-per-batch)).

## A check that must wait — split it

**Split the observation into its own task.** The implementing card keeps every criterion its own session or its review stop can prove and closes normally; a **verification task** carries the criteria that must wait and what counts as a pass. It is the canonical [`Actor: human`](../../../WORKFLOW.md#canonical-task-format) card, and that field is where its steps, method and tool are required — one bar, stated once.

**Why a split and not a new status:** the two halves have **different actors** and different times. An agent builds; a person deploys, watches, and reads a dashboard no agent can reach, later. One card cannot be owned by one actor, so it is never actually anybody's turn. A `VERIFYING` status would leave that unchanged while adding a value every tracker adapter must learn.

**Four conditions, all required** — without them this is a way to mark unfinished work `COMPLETED`:

1. **Criteria move; they never evaporate.** Every unmet criterion is copied onto the verification task **verbatim** before the implementing card closes. Dropping one instead is a scope change and is recorded as one.
2. **Created in the same change that closes the implementing card** — never "filed later." A verification obligation that exists only in someone's memory is the hole a board audit finds months on.
3. **Linked both ways.** The implementing card names its verification task; the verification task carries the implementing card as its `Source:`. Either direction alone can be lost in an edit.
4. **The verification task inherits at least the implementing card's priority.** Splitting must not quietly demote a Critical proof to a Normal chore nobody schedules.

**`COMPLETED` then means built, reviewed and checked at the stop — not proven where it must wait.** That is a real narrowing and it must be visible: the implementing card says which task holds the rest of its proof, so a later reader is never told more than was established.

**Findings belong to the verification task.** What the pass turns up becomes new cards raised from it, in the ordinary way. It closes when the observation has been made and recorded — not when everything it found is fixed, which would inherit the same open-ended parking this rule removes.

## Neither case

**Not the [review gate](../../../WORKFLOW.md#self-review-before-declaring-done-build--mandatory).** A human-only *review* still holds its task open under that section's own rule. The gate asks whether the change is sound before it is trusted; a check asks whether the built thing behaves. Splitting the review would let unreviewed code read as done, which is the exact failure that gate exists to prevent.

**Not where "done" is contractual** — a regulated claim, a client sign-off: a check that must wait there is not split; the card is held open.
