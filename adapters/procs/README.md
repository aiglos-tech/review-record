# procs — what a session starts, it stops


**A dev server an agent starts outlives the command that started it, and often the session too.** When the editor window closes, no agent is left to stop it, so servers and watchers pile up. This script is the Binding to the rule in [`WORKFLOW.md` → Operating Modes](../../WORKFLOW.md#operating-modes-spec--build): it starts the process so it can be found again, stops only what it started, and lists what an earlier session left behind.

```bash
bash adapters/procs/procs.sh start --session <name> <label> -- <command…>   # e.g. --session BE-TASK-123 dev -- npm run dev
bash adapters/procs/procs.sh stop  --mine <name>                             # everything this session started
bash adapters/procs/procs.sh stop  --session <name> <label>                  # one of them
bash adapters/procs/procs.sh stop  <pid>                                     # one record, by pid: a leftover the user chose
bash adapters/procs/procs.sh list  [--session <name>]                        # what still runs; the receipt's count
```

**The session's name** is the side's short id and the card id in BUILD (`BE-TASK-123`), so a batch's *approve* can stop each member's processes by its id. In SPEC it is the side's id and `spec-<HHMMSS>`, the time the session opened (`BE-spec-141205`). Every side keeps its records in one place and numbers its cards on its own, so the side's id is what keeps backend's `TASK-012` from stopping frontend's. With distinct names, no session can stop another's server, which looks the same by port and by name. A label (`dev`, `api`, `watch`) says what the process is for; a session runs one of each at a time.

**The command stays in the foreground.** A command that puts itself in the background (`docker compose up -d`, a server that detaches) leaves a record that soon reads as ended while the real process runs on, unrecorded: drop the `-d`.

## What it guarantees

- **The whole group stops.** The command runs in a process group of its own (`setsid`; where there is none, as on macOS, the shell's job control), so `stop` reaches the children a dev server starts (a bundler, a file watcher). It sends TERM, waits up to 5 s, then sends KILL.
- **Only what it recorded.** Each start writes a record in `<git common dir>/wf-procs/`: pid, group, start time, session, label, folder and command, with the output in `<pid>.log`. It is inside `.git`, so never committed, and shared by every worktree of the repo. `stop` on a pid with no record refuses and signals nothing. Nothing is ever stopped by port or by process name.
- **A reused pid is never signalled.** If the pid's start time no longer matches the record, the system has given that pid to another process. `stop` refuses, and the record is dropped.
- **`list` only reports.** It drops records whose process has ended (their logs stay, for a crash), prints the rest and ends with `procs: <n> running`. At [session start](../../WORKFLOW.md#session-start) those are what earlier sessions left behind. Some may belong to a session still open in another window, so the agent asks and the user decides.

**A host's own background-task feature** (on Claude Code, a background Bash command) keeps no record a later session can find, and it ends with the host or not at all. Run a long-lived process through this script, on any host. **Not shipped:** a host hook that stops the session's processes when the host exits. It would tie the rule to one tool, and it still misses a host that crashed or was killed. The next session's `list` covers every case.

**Tests:** `bash adapters/procs/procs.test.sh`: a throwaway git repo; every process it starts is a `sleep` it stops itself.
