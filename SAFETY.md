# SAFETY — what the workflow does on your machine


This page is for an engineer deciding whether to install the workflow. It lists everything the workflow's code does on a computer: the git hooks it installs, the programs its scripts run, the network calls it can make, and what it reads or writes outside the repository. Everything else in the workflow is Markdown, which does nothing on its own.

**The list is checked.** The workflow's master repo has a test that scans this payload's code and fails if the code runs a hook, a program, a network call or a dependency that the table at the end of this page does not list. It also fails if the table lists something the code no longer does. The page and the code change together.

## In short

- **One optional dependency.** The live mock check (`adapters/live-ui-check/`) needs Playwright, which you install yourself, pinned, as a dev dependency of your own project. The workflow never bundles or installs it, and nothing else uses it. Otherwise nothing is installed from a package registry: the scripts need `bash`, `git`, standard Unix tools, and Node 18+ for the JavaScript adapters, and every other Node module they load is built into Node.
- **Three git hooks, which run on every commit** once `git config core.hooksPath .githooks` is set (the scaffold sets it, unless your repo already has hooks of its own). They never push and never contact the network.
- **Two network destinations, and both are opt-in:** your task tracker, when you run the tracker sync; and Anthropic's token-counting API, only with `measure-context.sh --exact`. The live mock check also opens your own running app, at the address its check file gives.
- **A running batch holds the machine awake, and on the performance profile,** until the batch ends or 14 hours pass, whichever comes first (`adapters/batch/hold.sh`). It never holds the lid: a closed laptop still sleeps.
- **A server the agent starts for you is recorded and stopped** (`adapters/procs/procs.sh`): it runs a dev server or watcher in its own process group, records it in `.git/wf-procs/`, and stops only what it recorded. At start-up it lists what earlier sessions left running and stops nothing.
- **Outside the repository:** the tracker sync keeps a small record of synced task ids; client-repo mode keeps its review history in your home directory; the per-task cost report and the context check read your coding host's local logs. Nothing else is written outside the repository.

## The git hooks

They live in `.githooks/` and run only after `core.hooksPath` points there. `git commit --no-verify` skips `pre-commit` and `commit-msg` for one commit; git never skips `prepare-commit-msg`.

**Your own hooks stay yours.** If the folder `core.hooksPath` points at already holds hooks of your own, or, where it is not set, `.githooks/` or `.git/hooks/` does, the scaffold installs none of these three and leaves the setting alone. A hook is an executable file; anything else there does not count. A `core.hooksPath` naming a folder that does not exist yet (your tooling creates it at install) is left alone too, unless it is `.githooks/`. Unless an earlier install left the workflow's `pre-commit` there and git runs that folder, it does not run, so nothing re-emits on commit and the secret guard is off. The workorder prints one command that adds `prepare-commit-msg` and `commit-msg` to your folder; running it is your choice, and nothing runs it for you.

- **`pre-commit`** blocks a commit that stages a real env file (`.env`, `.env.local`, …; `.env.example` is allowed) or a line that looks like a private key or API token. If its rule files are missing or unusable, it refuses the commit rather than skip the check. It also blocks an unanswered reviewer-question marker. It **writes** only generated files: the file index inside each workspace's `CLAUDE.md`, the `AGENTS.md` files compiled from `WORKFLOW.md` and each `CLAUDE.md`, and `.claude/skills/` compiled from `skills/`. What it **adds to the commit** is built from what you staged, and only goes in when you staged that file or its source. A file you left unstaged, or the unstaged part of a staged file, stays out of the commit. An `AGENTS.md` that is your own (no "EMITTED Binding" first line) is never touched.
- **`prepare-commit-msg`** removes trailers that credit a coding agent or AI host (for example `Co-authored-by: <tool>`) from the commit message. Human co-authors are kept.
- **`commit-msg`** rejects the commit if such a trailer is still there.

## The network

- **Your task tracker** (`adapters/plane/sync-plane.js`). The address and token come from the `.env` at the repository root (`PLANE_URL`, `PLANE_API_TOKEN`). It sends each task's title, status, priority and description from `TASK.md`. It runs only when someone runs the sync. `--dry-run` reads the board and writes nothing.
- **Anthropic's token-counting API** (`api.anthropic.com`, `adapters/measure/measure-context.sh`). Only with `--exact` or `--calibrate`, and only with `ANTHROPIC_API_KEY` set. It sends the text of the docs each persona reads at start-up, to count their tokens. Without the flag, the script estimates locally and sends nothing.

- **Your own running app** (`adapters/live-ui-check/live-ui-check.mjs`). The live mock check opens the address in the screen's check file (usually `http://localhost:<port>`) in a headless browser, and loads the mock as a local file. It answers API calls the check file fakes without sending them on. It runs only when the agent runs the check, and never starts your app.

Nothing else in the workflow opens a connection. No telemetry, no update check.

## Outside the repository

- **The tracker sync's record** (`sync-plane.js`). This is the list of task ids this checkout last synced, used to refuse an accidental overwrite. It is kept in `.git/ai-dev-workflow/sync-plane/`; only when the repo has no `.git` is it kept in `~/.ai-dev-workflow/sync-plane/` instead.
- **Client-repo mode's review history** (`adapters/workflow-review/wf-git`). This is a git repository of the workflow's own docs, kept outside the project so the client's repo never carries it. The default is `~/.ai-dev-workflow/history/<project>/`, or whatever `--history-dir` / `WF_HISTORY_DIR` gives. It has no remote and is never pushed. A project that does not use client-repo mode never creates it.
- **The coding host's logs, read only** (`adapters/measure/task-cost-claude-code.js`). This is the per-task cost report. It reads Claude Code's session logs under `~/.claude/projects/` (or `--logs`) and prints a summary. It writes nothing.
- **The context check** (`adapters/context-check/context-check.js`). It reads the current session's Claude Code log (with `--print`, the newest under `~/.claude/projects/`) to tell the agent when the session has grown costly. It writes only `.git/context-check/<session>`, inside the checkout. Run as a prompt hook, it runs on every prompt you send, and only once you add it to your own settings; nothing installs it.
- **The diff opener's base copies** (`adapters/diff-open/diff-open.sh`). These are copies of the old version of each file it opens, kept in `.git/diff-open/` inside the checkout so the diff opens in this project's editor window. Folders older than a day are deleted on the next run. In a linked worktree or a submodule, where `.git` is not a folder, they go under the system temp directory instead, with the same pruning.
- **Paths you name, read only** (`adapters/secret-sweep/secret-sweep.sh --path`). The adoption sweep reads a shell history, a database client's history or an agent's logs only at a path you give it, never a guessed one, and prints locations, never values. It writes nothing. It also reads the repository's whole history, on every branch.
- **Temporary files** under the system temp directory, removed when each script exits.

## Programs the scripts run

These are standard Unix tools plus `git`, `node` and `bash`, listed one per row below. Five adapters run a program that you choose:
- `adapters/diff-open/diff-open.sh` opens diffs in your editor (`--editor-bin`, default `code`) or in `git difftool`.
- `wf-git` and `adapters/batch/batch.sh` run that opener.
- `adapters/live-ui-check/live-ui-check.mjs`, the **live mock check**, starts a headless browser through Playwright from your project: Playwright's own Chromium, or an installed browser you name with `--channel`. It also runs your project's sign-in module, if the check file names one; that module reads the test account's credentials from the environment, so the script never sees them.
- `adapters/system-map/structure-check.mjs`, the optional **Structure check**, runs Floorplan's `scan.mjs` and `build.mjs` from a pinned copy you install and name (`--floorplan`). They spawn only `git`, make no network calls, and write only into a temporary folder that is removed afterwards. Floorplan is never shipped with the workflow.

**A batch holds the machine awake** (`adapters/batch/hold.sh`). While a batch of tasks runs unattended, one background process keeps the machine from sleeping when idle, through `gnome-session-inhibit` in a GNOME session, else `systemd-inhibit`, else `caffeinate` on macOS. It also asks for the performance power profile through `powerprofilesctl launch`, where that daemon runs. Each is used only where it exists. With `gnome-session-inhibit` and with `caffeinate`, the screen still blanks as usual, and locks where screen locking is on: the hold blocks only the sleep. `systemd-inhibit`, used outside GNOME and in a GNOME session without `gnome-session-inhibit`, also holds the idle state, so on a desktop that honours it the screen may stay on and unlocked while the batch runs. The process ends when the batch ends, or after 14 hours (`--hours`) if the session that started it has died, and every hold ends with it. Nothing on the machine is reconfigured: the profile daemon returns to your own profile when the last hold ends, and a profile you pick by hand wins. Its only lasting record is a small file beside the batch's report, inside the repository; two temporary files it uses while starting are removed when it exits.

**Processes the agent starts** (`adapters/procs/procs.sh`). A dev server, watcher or tunnel the agent starts runs through this script: the command it is given, in a process group of its own (through `setsid`; where that is missing, as on macOS, through the shell's job control and `nohup`). It writes one small record and the process's output into `.git/wf-procs/`, inside the checkout. `stop` sends TERM to that group, then KILL after 5 s; it signals nothing without a record, and nothing whose pid has since passed to another process (checked with `ps`). Nothing is ever stopped by port or by name, and `list` only reports.

The test scripts (`*.test.sh`, `*.test.js`) run only when you run them. They work in temporary sandboxes and run the script under test through a variable.

## The allow-list

One row per thing the code does. The test reads the first two columns: **Kind** and **Item**. `(configured) <file>` means that file runs a program, or reaches an address, named by a setting or a variable, explained in the last column.

<!-- SAFETY:ALLOW START -->
| Kind | Item | Where | What it does |
|---|---|---|---|
| hook | `pre-commit` | `.githooks/` | Secret, env-file and question-marker guard; refreshes generated files and commits only what you staged |
| hook | `prepare-commit-msg` | `.githooks/` | Removes agent/host attribution trailers from the message |
| hook | `commit-msg` | `.githooks/` | Rejects a message that still has one |
| network | `(configured) adapters/plane/sync-plane.js` | tracker sync | Your tracker at `PLANE_URL` from `.env`; sends task cards; only when you sync |
| network | `api.anthropic.com` | `measure-context.sh` | Token counting; only with `--exact`/`--calibrate` and `ANTHROPIC_API_KEY`; sends the start-up docs' text |
| network | `(configured) adapters/live-ui-check/live-ui-check.mjs` | live mock check | Your running app at the check file's `url`; checks the port is open, then loads it in the browser |
| network | `(configured) adapters/live-ui-check/live-ui-check.test.sh` | test | A throwaway local server on a free port, in a sandbox |
| import | `@playwright/test` | live mock check | Optional; your project's own pinned dev dependency, resolved from `--project`; never bundled |
| home | `adapters/plane/sync-plane.js` | tracker sync | Fallback location of the synced-ids record (`~/.ai-dev-workflow/sync-plane/`) when there is no `.git` |
| home | `adapters/workflow-review/wf-git` | client-repo mode | Review history at `~/.ai-dev-workflow/history/<project>/` by default |
| home | `adapters/measure/task-cost-claude-code.js` | cost report | Reads `~/.claude/projects/` logs; writes nothing |
| home | `adapters/context-check/context-check.js` | context check | With `--print`, reads `~/.claude/projects/` logs; as a hook, reads the log Claude Code names; writes only `.git/context-check/` |
| program | `(configured) adapters/diff-open/diff-open.sh` | diff opener | Your editor binary (`--editor-bin`, default `code`) or `git difftool` |
| program | `(configured) adapters/workflow-review/wf-git` | client-repo mode | The diff opener (`WF_DIFF_OPEN`, default `adapters/diff-open/diff-open.sh`) |
| program | `(configured) adapters/batch/batch.sh` | batch commits | The diff opener (`--diff-open` or `BATCH_DIFF_OPEN`, default `adapters/diff-open/diff-open.sh`) |
| program | `(configured) adapters/live-ui-check/live-ui-check.test.sh` | test | The script under test, a local test server and, with `PLAYWRIGHT_DIR`, a headless browser, in a sandbox |
| program | `(configured) adapters/batch/batch.test.sh` | test | The script under test, a stand-in opener and a recording hook, in a sandbox |
| program | `(configured) adapters/batch/hold.sh` | batch hold | The holders below that exist, nested, around a `sleep` for the time limit |
| program | `(configured) adapters/batch/hold.test.sh` | test | The script under test and stand-in holders, on a sandboxed `PATH`; with `HOLD_REAL=1`, the real holders for a moment |
| program | `(configured) adapters/procs/procs.sh` | background processes | The command the agent gives it (a dev server, a watcher), in its own process group |
| program | `(configured) adapters/procs/procs.test.sh` | test | The script under test, and `sleep`s it starts and stops, in a sandboxed git repo |
| program | `setsid` | background processes | Gives a started process a group of its own, so a stop reaches its children |
| program | `gnome-session-inhibit` | batch hold | Keeps a GNOME session from suspending when idle while a batch runs |
| program | `systemd-inhibit` | batch hold | Keeps the machine from sleeping when idle while a batch runs, outside GNOME |
| program | `caffeinate` | batch hold | The same on macOS |
| program | `powerprofilesctl` | batch hold | Holds the performance profile while a batch runs; released when it ends |
| program | `nohup` | batch hold, background processes | Lets the process outlive the shell that started it |
| program | `ps` | batch hold, background processes | Checks the recorded process is still the one started before signalling it |
| program | `date` | batch hold, background processes | The time a hold or a process started |
| program | `(configured) adapters/system-map/structure-check.mjs` | Structure check | Floorplan's `scan.mjs` and `build.mjs`, under `node`, from the pinned copy `--floorplan` names; optional |
| program | `(configured) adapters/agents/emit-agents.test.sh` | test | `git` through a variable, in a sandbox |
| program | `(configured) adapters/diff-open/diff-open.test.sh` | test | The script under test, and a stand-in editor, in a sandbox |
| program | `(configured) adapters/questions/scan-questions.test.sh` | test | The script under test, in a sandbox |
| program | `(configured) adapters/workflow-review/wf-git.test.sh` | test | `wf-git` under test, in a sandbox |
| program | `(configured) adapters/secret-sweep/secret-sweep.test.sh` | test | The sweep under test, in a sandbox |
| program | `git` | hooks, most adapters | Reads and updates the repository; never pushes |
| program | `node` | JS adapters, `measure-context.sh` | Runs the JavaScript adapters |
| program | `bash` | hooks, adapters | Runs the shell adapters |
| program | `sh` | a test | Runs a hook under test |
| program | `awk` | hooks, adapters | Text processing |
| program | `sed` | adapters | Text processing |
| program | `grep` | hooks, adapters | Text search |
| program | `tr` | hooks, adapters | Text processing |
| program | `cut` | a test | Text processing |
| program | `sort` | adapters | Sorting |
| program | `uniq` | `check-map.sh` | Counting unclaimed files per folder |
| program | `wc` | adapters | Counting |
| program | `head` | adapters | Reading the start of a file |
| program | `tail` | a test | Reading the end of a file |
| program | `cat` | hooks, adapters | Reading files |
| program | `cmp` | hooks, adapters | Comparing files |
| program | `diff` | `wf-git` | Printing a diff |
| program | `find` | adapters | Listing files |
| program | `ls` | a test | Listing files |
| program | `basename` | adapters | Path handling |
| program | `dirname` | adapters | Path handling |
| program | `realpath` | `measure-context.sh` | Path handling |
| program | `mktemp` | hooks, adapters | Temporary files, removed on exit |
| program | `mkdir` | adapters | Creating folders |
| program | `cp` | adapters, tests | Copying files |
| program | `mv` | adapters | Replacing a generated file |
| program | `rm` | hooks, adapters | Removing temporary files |
| program | `chmod` | tests | Making a sandboxed script executable |
| program | `touch` | a test | Creating an empty file |
| program | `ln` | a test | Making a symbolic link in the batch test's sandbox |
| program | `env` | tests | Running a command with a cleared variable |
| program | `seq` | a test | Generating lines |
| program | `sleep` | a test | Waiting for a test server to start |
| program | `cksum` | a test | Comparing file contents |
| program | `md5sum` | tests | Comparing file contents |
<!-- SAFETY:ALLOW END -->

There are no `import` rows: the payload loads no module that is not built into Node.
