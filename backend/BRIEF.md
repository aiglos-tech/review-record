# review-record — build brief

> **Who this is for:** the agent that builds `review-record`. You were not in the conversation that produced this. Everything you need is here. Where this brief is silent, ask; don't guess.
> **Source of decisions:** AI Dev Workflow master, TASK-116 (business research), TASK-118 (this design), TASK-120 (hand-off and release). Decided with the owner, Peter Agada, 2026-10-22.
> **Revised by the owner 2026-11-25, before v1 is tagged:** finding `status` is `fixed | carded | dropped` (was `fixed | recorded`); `carded` requires `ref`, `dropped` requires `reason` (§2.1, §2.2, §5.1). Built by TASK-013.
> **Revised by the owner 2026-11-25:** the CLI's `publish` refuses a missing file instead of posting the neutral "no record" check (§2.3, §5.6). Built by TASK-014.
> **Revised by the owner 2026-11-25, before v1 is tagged:** `head_sha` is hexadecimal only, and the §2.1 example's `head_sha` is a real 40-character SHA (was `abc123…`, which a hex rule would reject, breaking §5.1). Built by TASK-017.
> **Revised 2026-11-25, before v1 is tagged (master TASK-284, answering review-record-20261125-01):** the schema's `$id` is a fetchable URL and records may name it in `"$schema"` (§2.1); the package is published to npm (§2.3); the README carries agent instructions (§2.4); new out-of-scope items (§4); criteria 10–12 (§5). Owner decision the same day: a head whose only change since `head_sha` is the record file is not stale (§2.1, §2.2). Built by TASK-020 to TASK-023.
> **Revised by the owner 2026-11-30, recording decisions already built (master's §5 acceptance pass, finding 3):** the Action runs on Node 24 (§2.2; GitHub removed Node 20 from Actions runners); the real run is on a private repo in the Action's own organisation, since a private action is shared only inside it (§5.9; TASK-006 ran it on `aiglos-tech/review-record-test`).

---

## 1. What this is, and why

When an AI agent (or a person) changes code, someone reviews it. Today that review leaves almost no trace a team can rely on:
- what was found;
- how serious it was;
- how many rounds it took;
- whether every question the reviewer raised was answered.

So "was this reviewed properly?" is a matter of trust.

**`review-record` makes the review a record.** A reviewer writes a small JSON file. A GitHub Action publishes it on the pull request as a check: a table people can read, plus the same record as data that other tools can read.

It is the **free half** of a two-part product:

| Half | What it does | Where | Paid? |
|---|---|---|---|
| **review-record (this repo)** | Records the review on the pull request | GitHub, public, MIT | Free |
| **review-gate (later, separate private repo)** | Blocks the task from moving to Done until a complete record exists | Jira / monday.com apps | Paid |

**The one rule that protects the product: review-record never blocks anything.** The check it publishes concludes `success` or `neutral`, **never `failure`**. Blocking is what review-gate sells. Teams may still make the check required in their own branch protection; that's their choice, not ours.

## 2. What to build

### 2.1 The record format, version 1 — the core

One JSON file, `review-record.json`, written by the reviewer. Publish a JSON Schema for it (`schema/review-record.v1.json`) and treat the schema as the contract: review-gate will depend on it. The schema's `$id` is `https://raw.githubusercontent.com/aiglos-tech/review-record/main/schema/review-record.v1.json`, where the file is served once the repo is public. The file name carries the major version, so the URL holds for all of v1; a v2 schema is a new file.

```json
{
  "schema": "review-record/v1",
  "pr": { "repo": "owner/name", "number": 42, "head_sha": "9f2c4e1a7b3d5f60812c3e4d5a6b7c8d9e0f1a2b" },
  "task_ref": "VOVO-123",
  "reviewer": { "name": "Claude Code Review", "kind": "ai", "tier": "high" },
  "rounds": 2,
  "findings": [
    { "severity": "material", "summary": "Discount applied twice on retry", "status": "fixed" },
    { "severity": "advisory", "summary": "Retry helper has no timeout", "status": "carded", "ref": "VOVO-131" },
    { "severity": "advisory", "summary": "Rename helper for clarity", "status": "dropped", "reason": "Naming only, no behaviour change." }
  ],
  "questions": [
    { "asked_by": "peter", "question": "Why a new table instead of a column?", "answer": "History per change is needed for audits.", "answered": true }
  ],
  "recorded_at": "2026-10-22T10:00:00Z"
}
```

Field rules:
- `kind`: `human` or `ai`.
- `tier`: free text; `high` / `medium` / `low` recommended.
- `severity`: `material` (correctness, security, money, data integrity, a contract) or `advisory` (style, naming, minor).
- `status`: what happened to the finding — `fixed`, `carded` or `dropped`. Not fixing is allowed, but it must say where the finding went:
  - `carded` requires `ref`: the card id or issue URL that will fix it (e.g. `VOVO-131`, `https://github.com/o/r/issues/7`).
  - `dropped` requires `reason`: why it will not be fixed.
  - A material finding that is carded or dropped is allowed, but visible, with its `ref` or `reason`.
- `task_ref`: optional; the issue key or item id the PR is for. If absent, read it from the PR title.
- `head_sha`: the commit reviewed, as hexadecimal characters (the full SHA, or a prefix). If it doesn't match the PR's current head, show that clearly (the review is stale), unless the only file changed between it and the head is the record file itself: committing the record is not a change the review missed. A branch name such as `main` is invalid.
- `$schema`: optional; the schema's URL above. Agents and editors use it to validate while writing.
- Unknown extra fields: allowed, and ignored.

### 2.2 The GitHub Action

A **JavaScript Action** (Node 24, no container), `action.yml` at the repo root, usable as:

```yaml
- uses: <owner>/review-record@v1
  with:
    path: review-record.json        # default
```

Behaviour:
1. Read the file. If it's missing, publish a `neutral` check saying "No review recorded". Don't fail.
2. Validate it against the schema. If it's invalid, publish a `neutral` check listing the errors. Don't fail.
3. If valid, publish a **check run** named `review-record`:
   - **`output.summary`**: a readable markdown table: reviewer and tier, rounds, findings by severity with fixed/carded/dropped counts, each unfixed material finding with its `ref` or `reason`, questions answered out of total, stale-review warning if `head_sha` differs (not when the only change since it is the record file; that is read from GitHub with `contents: read`, and if the read fails the warning is shown).
   - **`output.text`**: the full record as a fenced `json` block, unchanged.
   - Conclusion `success` when valid, otherwise `neutral`. **Never `failure`.**
4. Needs only `checks: write` and `contents: read`.

### 2.3 A small command-line tool

For teams not using Actions, or for reviewers that run elsewhere:
- `review-record validate <file>`: checks the file against the schema.
- `review-record publish <file> --repo owner/name --sha <sha>`: posts the same check with a token.

Same code as the Action, two entry points. One difference: `publish` refuses a missing file (exits 1 and posts nothing), because a value typed as `<file>` may be a secret, and the "no record" check would publish it.

The package is published to npm as `review-record` at v1 (not `private`), with `schema/` and the CLI in it, so `npx review-record validate <file>` works without a clone.

### 2.4 Agent instructions

Most records will be written by an AI agent, and an agent outside the AI Dev Workflow has no way to know the file exists. The README carries a block that teams paste into `CLAUDE.md`, `AGENTS.md` or their Cursor rules. It says: after every code review of a pull request, write `review-record.json` at the repo root to the schema at that URL (with `"$schema"` set to it), with `head_sha` the commit reviewed; record every finding with its severity and what happened to it (`fixed`, `carded` with `ref`, or `dropped` with `reason`) and every question with its answer; then run `npx review-record validate review-record.json` and fix the file until it prints `valid`; then commit the file on its own, as the last commit on the pull request. It is plain text the reader can check, and it adds nothing a team's agent cannot see.

## 3. Constraints

- **Public and MIT.** It's the free, open half. No secrets, no customer data, no telemetry.
- **Holds no data.** No server, no database: it runs in each team's own CI.
- **Never blocks.** See §1.
- **Pull requests from forks:** the default token is read-only there, so the check can't be written. Document it. Show the safe pattern: a second `workflow_run` workflow that publishes from the base repo. Warn plainly that `pull_request_target` is risky. Don't ship an unsafe default.
- **Honesty about trust:** the record is *attested by the repo, not proven*. Anyone with write access could write a fake file. Say so in the README.
- **Size:** keep `summary` and `text` well under 65,535 characters. Truncate the table with a "full record in text" note if a review is huge.
- **Dependencies:** minimal. The Action should bundle into `dist/` (e.g. with `@vercel/ncc`), as GitHub Actions expect.

## 4. Out of scope (don't build)

- Any blocking, gating or failing.
- The Jira and monday.com apps (review-gate, separate repo, later).
- Importers that convert other reviewers' output (Claude Code Review, CodeRabbit) into this format. These come later as their own cards; design the schema so they're possible.
- A hosted GitHub App.
- A `schema` or `init` command, importers, and packaging for agent hosts (a skill, plugin or MCP server). Later, as their own cards.

## 5. Acceptance criteria (the release check uses exactly these)

1. The schema file exists, is valid JSON Schema, and the example in §2.1 validates against it. A `carded` finding without `ref`, a `dropped` finding without `reason`, and the old status `recorded` are each invalid.
2. With a valid file, the Action posts a `review-record` check that concludes **success**, shows the table, and carries the record in `text`. The JSON from `text` parses and equals the input.
3. With a **missing** file, and with an **invalid** file (errors listed), it posts a **neutral** check. Never failure.
4. A stale `head_sha` shows a visible warning.
5. **No code path can conclude `failure`.** Asserted by a test.
6. The CLI's `validate` and `publish` work the same way as the Action, except that `publish` refuses a missing file and posts nothing (§2.3); `publish` is tested against a mocked API.
7. Tests are seen **failing before** the code that makes them pass. Each test that guards a fix is shown red first.
8. The README explains the two halves, the never-block rule, setup in five lines of YAML, the fork caveat, and the trust statement. It also mentions it's built with the AI Dev Workflow (one line, with a link).
9. A **real run** on a private test pull request in a repo in the Action's own organisation (a private action is shared only inside it; run on `aiglos-tech/review-record-test`), with screenshots or the check's URL recorded.
10. The schema's `$id` is the URL in §2.1, and the §2.1 example with `"$schema"` set to that URL validates.
11. The README has the §2.4 agent-instruction block, naming the URL and the `npx` command.
12. `package.json` is not `private`, and `npm pack --dry-run` lists `schema/review-record.v1.json` and the CLI.

## 6. How this repo works

- It's set up with the **AI Dev Workflow**: SPEC/BUILD modes, task cards, the review gate, the questions gate, *approve* before every commit. Follow it.
- **First session (SPEC):** read this brief, then file the cards in `TASK.md`, each one buildable without guessing. Suggested order:
  1. schema + validation;
  2. Action;
  3. CLI;
  4. README;
  5. real-run check.
- **The repo stays private** until the owner's release check passes. **Never make it public, tag a release, or publish to the Marketplace yourself.** Those are the owner's commands.
- **When the cards are done,** tell the owner. He takes it to the AI Dev Workflow master for an acceptance pass against §5. Findings come back as a list for you to turn into cards.
