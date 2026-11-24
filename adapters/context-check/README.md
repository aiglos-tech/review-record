# Context check — when to advise a fresh session

The rule is the spine's ([`WORKFLOW.md` → Session start](../../WORKFLOW.md#session-start)): **at a task boundary, never mid-task, the agent advises a fresh session once this one has grown costly. It is advice, never a block.** A long session costs more on every call, because every call re-sends the whole context, and compaction loses its early context. The card on disk is the handover, so a fresh session loses nothing at a boundary.

This folder holds how an agent *knows* the session has grown. There are three rungs, chosen by what the host offers. They are recorded per project in [`STACK.md`](../../STACK.md) → Commands → **Context check**.

| Rung | The host offers | What happens | Cost |
|---|---|---|---|
| 1 | a hook that adds text before a prompt | the hook tells the agent once per crossing; the agent advises at the next boundary | ~40 tokens per crossing, none below |
| 2 | session logs a script can read | the agent runs `--print` at a task boundary | ~100 tokens per boundary |
| 3 | nothing readable | the agent counts: BUILD advises after every *approve*; SPEC after a second spec written, or about two hours | none |

Rung 3 is the spine's own rule and works on any host. Rungs 1–2 are **Bindings**, shipped only for a host that has been checked and tested.

## Claude Code (verified 2026-11-12)

`context-check.js` reads the session's log through the cost report's reader ([`adapters/measure/`](../measure/README.md); one parser). It reads the context size from the last main-chain call: input, cache read and cache writes. Subagent calls are left out.

**The limit is relative to the session's start.** The start is the context at the end of the session's first turn: the init and its receipt. A SPEC session's full read starts near 180k here and a BUILD session's narrow read lower, so a fixed limit would fire at once in one and late in the other. Defaults: **advise past start + 100k; strongly past start + 250k**. Below 100k past the start, the next task would cost about what it costs in a fresh session. Past 250k it costs about 1.7× per call. Change the limits with `--advise <tokens>` and `--strong <tokens>`.

**A BUILD session opened with `build TASK-X` holds the whole task in its first turn**, so the hook rarely speaks there. It does not need to: BUILD advises a fresh session after every *approve* anyway (rung 3).

### Rung 1: the hook

Claude Code runs a `UserPromptSubmit` hook before each prompt. Its documentation (checked 2026-11-12) says: *"Claude Code adds plain-text stdout as context that Claude can see and act on."* The hook's input gives `session_id`, `transcript_path` and `cwd`.

- **Below the limit** it prints nothing.
- **The first time a session passes start + 100k** it prints one line, for example: *"Context check: This session's context is ~290k tokens, ~110k past its start (~180k). At the next task boundary or natural pause, advise the user to open a fresh session; continuing the same files may be worth it."*
- **Past start + 250k** it prints one more line, which says *strongly* and drops the "same files" clause.
- **It may speak one prompt late:** it reads the log as it stands when the hook runs, and the session's start needs the second prompt to be in it.
- **Once per crossing:** it remembers the level already announced in `.git/context-check/<session_id>`. That folder is inside the checkout, is never committed, and holds nothing in your home folder. Without a `.git` it remembers nothing, so the line may repeat.
- **It never blocks a prompt.** An unreadable log, bad input or any error prints nothing and exits 0.

**Installing it is your call; no script does it.** A hook runs code on every prompt. Print the snippet:

```bash
node adapters/context-check/context-check.js --print-settings
```

It names this script by absolute path, so put it in a settings file that is not committed: `.claude/settings.local.json` in each folder you open sessions in, or your user settings to cover every project. Then record `on` in `STACK.md` → **Context check**.

### Rung 2: a reading at a boundary

```bash
node adapters/context-check/context-check.js --print --project backend   # from the project root: the newest session opened in backend/
node adapters/context-check/context-check.js --print --transcript <file.jsonl>
```

It always prints one line: the advice, or *below the limit*. `--logs <dir>` sets where the logs are (default `~/.claude/projects`). It exits 1 when it finds no session log.

**`--project` takes the newest log in the folder the session was opened in.** With two sessions open in the same folder, the newest may be the other one; and a session opened in a side folder (`backend/`) logs under that folder, so pass `--project backend`. Where the session's own log path is known, `--transcript` is exact.

## Another host

Add its Binding only when a project actually uses that host and its logs or hooks have been checked. Codex CLI, Gemini CLI, Cursor and Aider are **unverified**. Add the file beside this one (for example `context-check-<host>.js`) with the same three behaviours: nothing below the limit, one line per crossing, and never block. Add its row in `STACK.md` and its rows in [`SAFETY.md`](../../SAFETY.md). Until then that host is on rung 3.

## Tests

```bash
node --test adapters/context-check/context-check.test.js
```

Each case writes a session log in a temporary folder and runs the script as the hook would, with JSON on stdin. The cases: below the limit; the limit relative to the start; one line, then quiet; the second crossing; separate sessions; state only inside `.git`; subagent calls left out; a zero-token `<synthetic>` record; host-injected user records (a task notice, an interruption, a compaction summary, a meta record); the first turn; unreadable input; no `.git`; an unsafe session id; `--print` (named transcript or newest log); no log; the limit flags; `--print-settings`.

**Rejected:** a hook that advises by itself. It runs on every prompt and cannot see where a task ends, so it would advise mid-task. It informs the agent, and the agent advises at the boundary. Also rejected: a fixed limit, which fires at once in a SPEC session; and state in the home folder, which is not needed when `.git` is there.
