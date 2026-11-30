# review-record

When an AI agent or a person changes code, someone reviews it. That review rarely leaves a trace a team can rely on: what was found, how serious it was, how many rounds it took, whether every question was answered.

**review-record makes the review a record.** The reviewer writes a small JSON file, `review-record.json`. This GitHub Action publishes it on the pull request as a check named `review-record`: a table people can read, plus the same record as data other tools can read.

## Two halves

review-record is the free half of a two-part product.

| Half | What it does | Where | Paid? |
|---|---|---|---|
| **review-record** (this repo) | Records the review on the pull request | GitHub, public, MIT | Free |
| **review-gate** (later, separate) | Blocks the task from moving to Done until a complete record exists | Jira / monday.com apps | Paid |

## It never blocks

The `review-record` check concludes `success` or `neutral`. **It never concludes `failure`.**

- A valid record gives `success`.
- A missing or invalid record gives `neutral`, with the reason in the check.
- The Action does not fail the job because of the record. If GitHub refuses the write, the step logs a warning and the job stays green.

Blocking is what review-gate is for. You can still make the check required in your own branch protection. That is your choice, not the tool's.

## Setup in five lines of YAML

In a workflow job that runs `on: pull_request`, add:

```yaml
    permissions: { checks: write, contents: read }
    steps:
      - uses: actions/checkout@v4
      - uses: aiglos-tech/review-record@v1
        with: { path: review-record.json }   # the default; omit it if your file is there
```

The checkout step is needed: the Action reads the record from the checked-out files. Without it, every check reads "No review recorded".

A complete workflow file, for example `.github/workflows/review-record.yml`:

```yaml
name: review-record
on: pull_request
permissions:
  checks: write
  contents: read
jobs:
  review-record:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: aiglos-tech/review-record@v1
```

### Inputs and outputs

| Input | Default | What it does |
|---|---|---|
| `path` | `review-record.json` | Path to the record file. |
| `token` | `${{ github.token }}` | Token used to create the check run. Needs `checks: write`. |
| `sha` | the pull request's head commit | Commit to attach the check to. Set it in the [fork pattern](#forks). |

| Output | What it holds |
|---|---|
| `conclusion` | `success` or `neutral`: the conclusion the check was published with, or would have had if publishing failed. Empty only when the Action stopped before reading the record (no repository in the environment). |
| `check-url` | URL of the published check run; empty when it could not be published. |

The Action runs on Node 24 and needs only `checks: write` and `contents: read`. A job whose token lacks `checks: write` (a `permissions:` block that leaves it out, or a read-only default token) gets a 403 from GitHub: the Action logs a warning naming that cause, and the job stays green.

## The record

One JSON file, checked against the schema [`schema/review-record.v1.json`](schema/review-record.v1.json) (JSON Schema draft 2020-12). The schema is the contract. Its `$id` is `https://raw.githubusercontent.com/aiglos-tech/review-record/main/schema/review-record.v1.json`, where it is served once the repository is public. The file name carries the major version, so the URL holds for all of v1.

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

- `reviewer.kind`: `human` or `ai`. `reviewer.tier` is free text; `high`, `medium` or `low` is recommended.
- `severity`: `material` (correctness, security, money, data integrity, a contract) or `advisory` (style, naming, minor).
- `status`: what happened to the finding — `fixed`, `carded` or `dropped`. Not fixing is allowed, but the finding must say where it went:
  - `carded` requires `ref`: the card id or issue URL that will fix it, such as `VOVO-131` or `https://github.com/o/r/issues/7`.
  - `dropped` requires `reason`: why it will not be fixed.
  - `ref` and `reason` must not be blank where they are required. On any other status they are ignored, whatever their value.
  - A material finding that is carded or dropped is allowed, and the check lists it with its `ref` or `reason`.
- `task_ref` is optional. Without it, the check takes a key such as `VOVO-123` from the pull request title, when it can see the title.
- `head_sha` is the commit that was reviewed, in hexadecimal characters only: the full SHA, or a prefix of at least 7 characters. A branch name such as `main`, or a SHA with stray spaces or a newline, is invalid. A shorter prefix still validates, but the review is always shown as stale.
- `reviewer.name`, a finding's `summary` and a question's `question` must not be blank: empty or whitespace only is invalid.
- `$schema` is optional: the schema's URL above. Agents and editors use it to validate the record while writing it.
- Unknown extra fields are allowed and ignored.

## For AI agents

Most records are written by an AI agent, and an agent only writes one if its instructions say so. Paste this block into your `CLAUDE.md`, `AGENTS.md` or Cursor rules:

```text
After every code review of a pull request, record it in review-record.json:

1. Write review-record.json at the repository root, following the schema at
   https://raw.githubusercontent.com/aiglos-tech/review-record/main/schema/review-record.v1.json
   Set "$schema" to that URL and "schema" to "review-record/v1".
   Fill pr.repo (owner/name), pr.number, and pr.head_sha: the commit you reviewed.
   Fill reviewer.name, reviewer.kind ("ai" or "human"), rounds (1 or more)
   and recorded_at (an RFC 3339 date-time, such as 2026-10-22T10:00:00Z).
2. Record every finding with its summary, its severity (material or advisory)
   and what happened to it: "fixed", "carded" with "ref" (the card or issue
   that will fix it), or "dropped" with "reason" (why it will not be fixed).
3. Record every question raised in the review, with "answered" (true or false)
   and its answer.
4. Run: npx review-record validate review-record.json
   Fix the file until the command prints: valid
5. Commit review-record.json on its own, as the last commit on the pull request.
```

Committing the record on its own matters: when the only change after the reviewed commit is the record file, the check does not mark the review stale (see [Stale review](#what-the-check-shows)). The `npx` command works once the package is published to npm; until then, use the [command-line tool](#command-line-tool) installed from GitHub.

## What the check shows

| Record | Conclusion | Check |
|---|---|---|
| Missing | `neutral` | "No review recorded" |
| Invalid | `neutral` | "Review record is invalid", with the schema errors listed |
| Valid | `success` | A title such as `2 rounds · 1 material (1 fixed) · 2 advisory · 1/1 questions answered`, the table, any material findings not fixed with their `ref` or `reason`, and every finding |

For a valid record, the check's details carry the record itself in a fenced `json` block, unchanged, so other tools can read it back. A very large record is not embedded; the details then say where to read the file.

**Stale review.** If `head_sha` is not the commit the check is on, the summary starts with a **Stale review** warning: changes made after the reviewed commit were not covered. It is still published. The one exception is the record's own commit: when GitHub's compare shows the head is ahead of `head_sha` and the only file changed is the record itself, the summary says so in a plain line instead of the warning (if that read fails, the warning is shown). A record that names a different repository also gets a warning.

## Forks

On a pull request from a fork, GitHub gives the workflow a read-only token. The check cannot be written: the Action logs a warning, and the job stays green.

The safe pattern uses two workflows.

1. **On `pull_request`**, with no write permissions, upload the record as an artifact.
2. **On `workflow_run`**, which runs in the base repository with its own token, download that artifact and publish it.

```yaml
# .github/workflows/review-record-upload.yml
name: review-record upload
on: pull_request
permissions:
  contents: read
jobs:
  upload:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/upload-artifact@v4
        with:
          name: review-record
          path: review-record.json
          if-no-files-found: warn
```

```yaml
# .github/workflows/review-record-publish.yml
name: review-record publish
on:
  workflow_run:
    workflows: ["review-record upload"]
    types: [completed]
permissions:
  checks: write
  contents: read   # the compare read that spots a record committed on its own
  actions: read
jobs:
  publish:
    if: github.event.workflow_run.event == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      # No checkout: this job never fetches or runs the pull request's code.
      # The workspace is empty, so the record lands at ./review-record.json,
      # the Action's default path.
      - uses: actions/download-artifact@v4
        continue-on-error: true   # no artifact means no record: the check says so, as neutral
        with:
          name: review-record
          run-id: ${{ github.event.workflow_run.id }}
          github-token: ${{ github.token }}
      - uses: aiglos-tech/review-record@v1
        with:
          sha: ${{ github.event.workflow_run.head_sha }}
```

Why this is safe: the publishing workflow never checks out or runs code from the pull request. The artifact comes from the fork, so it is untrusted data. The Action only parses it as JSON and checks it against the schema. The `sha` input puts the check on the pull request's head commit.

The artifact is downloaded into the workspace root on purpose. The job has no checkout, so nothing else is there, and the record sits at `review-record.json`: the same path GitHub's compare lists. So a record committed on its own after the review is not shown as stale, as in the same-repository setup (the [record-only exception](#what-the-check-shows)). This holds for a record at the repository root only. A record kept elsewhere, such as `reviews/record.json`, is uploaded without its folder: set the Action's `path` to its file name (`record.json`), and expect a record committed after the review to be shown as a **Stale review**.

In this pattern the Action cannot see the pull request title, so give the record a `task_ref` if you want the task shown.

**Do not use `pull_request_target` for this.** It runs with a write token and your repository's secrets. If such a workflow checks out the pull request's code, anyone who opens a pull request can run their code with that access. review-record never needs it.

## Command-line tool

For teams not using GitHub Actions, or reviewers that run elsewhere. It uses the same code as the Action. It needs Node 24 or later. `publish` also needs a token that is allowed to create check runs (below).

```bash
npm i -g github:aiglos-tech/review-record
```

```text
review-record validate <file>
review-record publish <file> --repo <owner/name> --sha <sha> [--title <pr title>] [--token <token>]
```

- `validate` checks a record against the schema. It prints `valid` and exits 0, or prints each error and exits 1. A missing file also exits 1, with `file not found`.
- `publish` posts the same `review-record` check the Action would, on the commit you name, and prints `published the <conclusion> check: <url>`. Like the Action, it publishes an invalid record as a `neutral` check, so it exits 0 then too. Unlike the Action, it refuses a missing file: it prints `file not found`, exits 1 and posts nothing, because a value typed as `<file>` may be a secret, and the "no record" check would publish it. It also exits 1 if the check was not published, and 2 for a usage error (for example a missing `--repo`, `--sha` or token).
- The check shows the record's path relative to the root of the repository it sits in, as the Action does, wherever you run the command from. A file outside any repository is shown by its name only, and so is every file when no home folder can be found (no `HOME` and no user entry, as in some containers). Your local folders never reach the check.
- A GitHub token with a known prefix (`ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_`, `github_pat_`) typed where `<file>`, `--repo`, `--sha` or `--title` goes is refused with exit 2, and is not printed. A value of any other shape typed as `<file>` names no file, so it is refused as a missing file and never reaches the check.
- The token is read from `GITHUB_TOKEN`. Prefer it over `--token`, which stays in your shell history. `validate` needs no token.
- GitHub lets only GitHub Apps create check runs. So `publish` needs a GitHub App installation token with the Checks write permission, or the `GITHUB_TOKEN` of a GitHub Actions job (`checks: write`). GitHub refuses a personal access token for this, classic or fine-grained.
- To publish a fork's pull request without an App, use the workflow in [Forks](#forks) instead: it needs no token of your own.
- `--title` gives the pull request title, used to find the task key when the record has no `task_ref`.

```bash
review-record validate review-record.json
GITHUB_TOKEN=<GitHub App installation token> review-record publish review-record.json --repo acme/app --sha <commit sha>
```

## Trust

**The record is attested by the repository, not proven.** Anyone with write access to the repository can write a `review-record.json`, including a false one. The check shows what the file says. It does not verify that the review took place. The check itself says the same: *Attested by this repository, not proven.*

review-record holds no data. It has no server, no database and no telemetry: it runs in your own CI or on your own machine.

## Built with the AI Dev Workflow

Built with the [AI Dev Workflow](https://github.com/theagester12345/ai-dev-workflow).

## Licence

[MIT](LICENSE)
