# batch — one commit per task, when several tasks are built before any is approved


**In a batch, task A is still uncommitted when task B starts, and B may edit a file A edited.** Approving them later as one commit each needs A's version of that file, which the working tree no longer holds. So each task's end is saved as a **snapshot**, and at *approve* each task's commit is built from its own snapshot, in batch order. The user still reviews and approves every task; this script only does the git.

```bash
bash adapters/batch/batch.sh snapshot <batch> <task> <file>…     # at the end of each task, after its review gate
bash adapters/batch/batch.sh list     <batch>                    # tasks in order: pending or committed
bash adapters/batch/batch.sh diff     <batch> <task>             # that task's own diffs (previous snapshot → this one)
bash adapters/batch/batch.sh diff     <batch> all                # every file the batch changed, against its base
bash adapters/batch/batch.sh commit   <batch> <task> -m "<msg>"  # on the user's approve only
bash adapters/batch/batch.sh clean    <batch> [--force]          # after the last commit
```

`<file>…` is the task's declared file set — the review gate's list, card and shared docs included. Name files, never a directory; paths are literal (`app/[id]/page.tsx` is that file, never a pattern). Batch and task ids are letters, digits, `.`, `_` and `-`; `base` and `tip`, in any case, are the batch's own. A file the task deleted is named the same way; a deleted directory is refused, so name its files. Bash 3.2 (macOS's default) is enough.

## What it guarantees

- **A snapshot survives `git gc`.** Each one is a commit under `refs/batch/<batch>/<task>`: not a branch, not pushed by default (a plain `git push` sends branches and tags only), and removed once its task is committed. A `git stash create` object that no ref holds would be deleted after about two weeks.
- **A task's diff is exactly its own files.** Each snapshot is built on the batch's previous one, so `diff <task>` compares the two. The right side is the real working file, so a comment typed into the diff lands in the code ([`../diff-open/`](../diff-open/README.md)). Where a later task has changed the file again, the working copy is no longer this task's. That file is printed as text instead, and `diff all` opens it.
- **A fix after the review replaces the snapshot:** re-snapshotting the batch's latest task replaces it. An earlier task cannot be re-snapshotted, because a later one was built on it.
- **Shared docs are never taken from a snapshot.** Another session may have added cards since, and restoring an old copy would erase them without a word. They are committed whole from the working tree, as at any *approve*, so a part of one that another session had staged goes in with it. The list is `SHARED_DOCS` at the top of `batch.sh`, the one place it lives (the board, its archive, the session log, the outbox and its archive, the workflow changelog), matched at the project root or one folder down (a doc home). A product's `packages/x/TASK.md` is a task file. `--shared <name>` adds a name: the workflow's master passes `--shared CHANGELOG.md` for its ledger, which in a project would be the product's own changelog.
- **The commit is an ordinary `git commit`,** so the project's hooks run (secret guard, attribution trailers, `AGENTS.md`). It uses a private index built from `HEAD` plus this task's files, so nothing another session staged is taken or unstaged. Afterwards the real index learns the new `HEAD` for every path the commit holds, a file the hook added included (the payload's hook re-emits `AGENTS.md`).
- **It refuses to revert someone else's commit.** If one of this task's files changed in `HEAD` after the batch saw it, its content or its mode, committing the task's version would undo that. It is usually another session's commit, or a hook that rewrote an earlier task's commit. The script stops and names the file, to merge by hand.
- **If the index cannot be updated after a commit** (another git command holds it), the commit stands and the script prints the `git reset` to run, so nothing reads as a staged revert unnoticed.
- **Batch order:** a task can be committed before an earlier one only when the two share no file (shared docs aside); otherwise the script names the task to commit first.
- **It never commits on its own.** `commit` runs when the agent carries out the user's *approve*, one task at a time.
- **Config, not location:** `--project` (default: the git top level of the current directory) and `--diff-open` (default `<project>/adapters/diff-open/diff-open.sh`, or `$BATCH_DIFF_OPEN`). The opener's own settings (`DIFF_OPENER`, `DIFF_EDITOR_BIN`) apply.

**A hook that stashes "unstaged" changes** (some pre-commit frameworks do) sees every other session's work as unstaged, because the private index holds only `HEAD` and this task, and rewrites the shared working tree while it runs. Do not combine such a hook with batches. The payload's own hook does not stash.

**Not covered:** client-repo mode, where the workflow docs are committed through [`../workflow-review/wf-git`](../workflow-review/README.md) instead of the main repo.

**Tests:** `bash adapters/batch/batch.test.sh` — a sandbox with a stand-in opener and a recording hook; never touches a real project.

## `hold.sh` — the machine stays awake while a batch runs

A batch runs unattended, often overnight, and an idle suspend pauses it until someone wakes the machine. `hold.sh` starts one background process for the batch's life that holds the machine awake and on the performance profile, and lets go when the batch ends.

```bash
bash adapters/batch/hold.sh --dir <doc home> start  <batch> [--hours 14] [--no-performance]
bash adapters/batch/hold.sh --dir <doc home> stop   <batch>    # nothing to do if none
bash adapters/batch/hold.sh --dir <doc home> status <batch>    # held or not, what, since when
```

- **What it holds, chosen by what exists:** awake through `gnome-session-inhibit` in a GNOME session (what GNOME's own idle suspend honours; suspend only, so the screen still blanks, and locks where locking is on), else `systemd-inhibit` (in a GNOME session too, where `gnome-session-inhibit` is missing; it holds idle as well), else `caffeinate` (macOS); the performance profile through `powerprofilesctl launch`, where the daemon offers it. With none of them it says the machine may sleep, and the batch runs anyway.
- **Two batches hold independently.** The profile daemon counts holds and returns to the user's own profile only when the last one ends, so no agent ever switches the profile back. A profile the user picks by hand wins over every hold.
- **It never outlives a dead session by more than its limit** (`--hours`, default 14): the innermost process is a `sleep` for that long, and every holder lets go when it ends. `stop` ends it early.
- **The lid is not held.** A closed laptop in a bag must still sleep: leave the lid open.
- **Its record** is `<doc home>/batches/<batch>.hold.md` (the pid, since when, what is held), beside the batch file, so the ignore line batch files already have covers it. A record whose process has ended, or whose pid now belongs to any process but the hold's own `sleep`, reads as not held, and `stop` never signals it.

**Tests:** `bash adapters/batch/hold.test.sh` — stand-in holders on a sandboxed `PATH`; never holds the real machine. `HOLD_REAL=1` adds one case on this machine's own programs: held a moment, then released.
