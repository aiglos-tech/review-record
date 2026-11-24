#!/usr/bin/env bash
# procs.sh — start a long-running process so it can be found again, and stop only what was started.
#
# A dev server, a watcher, a container or a tunnel an agent starts outlives the command that
# started it, and often the session too: when the editor window closes, no agent is left to stop
# it. This keeps one record per process, so the session that started it can stop it, and the next
# session can see what an earlier one left behind.
#
# Usage:
#   procs.sh start --session <name> <label> -- <command…>   # runs it in its own process group
#   procs.sh stop  <pid>                                     # one record, by pid
#   procs.sh stop  --session <name> <label>                  # one record, by its session and label
#   procs.sh stop  --mine <name>                             # everything that session started
#   procs.sh list  [--session <name>]                        # what is still running; drops the rest
#
#   <name>  the session's own name: the side's short id, then the card id in BUILD (BE-TASK-123),
#           or spec-<HHMMSS> in SPEC (BE-spec-141205). Sides number cards apart and share these
#           records, so the side's id is what keeps backend's TASK-012 from stopping frontend's.
#   <label> what the process is for (dev, api, watch). A session's labels are unique while running.
#
# RECORDS live in <git common dir>/wf-procs/: one <pid>.rec per process (pid, process group, start
# time, session, label, command, folder) and its output in <pid>.log. Inside .git, so never
# committed, and shared by every worktree of the repo.
#
# WHAT IS NEVER DONE: nothing is stopped by port or by name, and nothing without a record. A pid
# whose start time no longer matches its record has been reused by another process: it is never
# signalled, and the record is dropped. `list` only reports; it stops nothing.
set -euo pipefail
# Bash 3.2 (macOS's default) is enough: no mapfile, no associative arrays.

die() { echo "procs: $*" >&2; exit 2; }
NAME_RE='^[A-Za-z0-9][A-Za-z0-9._:-]*$'
GRACE_TICKS=25   # TERM, then up to 5 s (25 × 0.2 s) before KILL

[[ $# -ge 1 ]] || die "usage: procs.sh <start|stop|list> …  (--help)"
case "$1" in -h|--help) sed -n '2,25p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 0 ;; esac
CMD="$1"; shift

common="$(git rev-parse --git-common-dir 2>/dev/null)" || die "not inside a git repository: the records live in its .git"
DIR="$(cd "$common" && pwd)/wf-procs"

field() { sed -n "s/^$2: //p" "$1" 2>/dev/null | head -n 1; }
# ps prints the start time in the locale's words; C keeps one record comparable on any machine.
lstart() { LC_ALL=C ps -o lstart= -p "$1" 2>/dev/null | sed 's/^ *//; s/ *$//'; }

# The state of one record: running, ended, or reused (the pid now belongs to another process).
# A group whose first process has ended but whose children still run is still running: its id
# cannot be handed to a new process while any member lives.
state() {
  local rec="$1" pid pgid now
  pid="$(field "$rec" pid)"; pgid="$(field "$rec" pgid)"
  [[ "$pid" =~ ^[0-9]+$ && "$pgid" =~ ^[0-9]+$ ]] || { echo ended; return; }
  now="$(lstart "$pid")"
  if [[ -n "$now" ]]; then
    [[ "$now" == "$(field "$rec" started)" ]] && echo running || echo reused
  elif kill -0 -- "-$pgid" 2>/dev/null; then echo running
  else echo ended
  fi
}
drop() { rm -f "$1" "${1%.rec}.log"; }
# An ended process's log is kept: a crashed server's log is wanted most just then.
forget() { rm -f "$1"; }
describe() { echo "pid $(field "$1" pid) · $(field "$1" session) · $(field "$1" label)"; }

stop_one() {
  local rec="$1" pgid
  case "$(state "$rec")" in
    ended) echo "procs: $(describe "$rec") had already ended; record dropped"; drop "$rec"; return 0 ;;
    reused) echo "procs: $(describe "$rec"): that pid is now another process — not signalled; record dropped" >&2
            drop "$rec"; return 1 ;;
  esac
  pgid="$(field "$rec" pgid)"
  # The whole group: a dev server's own children (a bundler, a file watcher) go with it.
  kill -TERM -- "-$pgid" 2>/dev/null || true
  local i=0
  while kill -0 -- "-$pgid" 2>/dev/null && [[ $i -lt $GRACE_TICKS ]]; do sleep 0.2; i=$((i + 1)); done
  if kill -0 -- "-$pgid" 2>/dev/null; then
    kill -KILL -- "-$pgid" 2>/dev/null || true
    echo "procs: stopped $(describe "$rec") (killed: it ignored TERM for 5 s)"
  else
    echo "procs: stopped $(describe "$rec")"
  fi
  drop "$rec"
}

records() { [[ -d "$DIR" ]] || return 0; find "$DIR" -maxdepth 1 -name '*.rec' -type f | sort; }

case "$CMD" in
start)
  SESSION=""
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --session) [[ $# -ge 2 ]] || die "--session needs a name"; SESSION="$2"; shift 2 ;;
      --) die "start needs a label before --" ;;
      -*) die "unknown start option: $1" ;;
      *) break ;;
    esac
  done
  [[ -n "$SESSION" ]] || die "start needs --session <name>: <side id>-<card> in BUILD (BE-TASK-123), <side id>-spec-<HHMMSS> in SPEC"
  [[ "$SESSION" =~ $NAME_RE ]] || die "session must be letters, digits, '.', '_', ':' or '-': $SESSION"
  [[ $# -ge 1 ]] || die "start needs a label"
  LABEL="$1"; shift
  [[ "$LABEL" =~ $NAME_RE ]] || die "label must be letters, digits, '.', '_', ':' or '-': $LABEL"
  [[ $# -ge 2 && "$1" == -- ]] || die "start needs -- and then the command"
  shift
  mkdir -p "$DIR"
  while IFS= read -r rec; do
    [[ "$(field "$rec" session)" == "$SESSION" && "$(field "$rec" label)" == "$LABEL" ]] || continue
    if [[ "$(state "$rec")" == running ]]; then
      die "$SESSION already runs $LABEL ($(describe "$rec")); stop it first"
    fi
    drop "$rec"
  done < <(records)
  # The pid is known only once it runs; the log is renamed to it after (the open file follows).
  tmplog="$(mktemp "$DIR/start.XXXXXX")"
  trap 'rm -f "$tmplog" "$DIR/${pid:-none}.rec.tmp" 2>/dev/null || true' EXIT
  # Its own process group, so a stop reaches its children and never this shell's group. setsid
  # also detaches it from the terminal; macOS has none, so job control gives the group there.
  if command -v setsid >/dev/null 2>&1; then
    setsid "$@" >"$tmplog" 2>&1 </dev/null &
  else
    set -m
    nohup "$@" >"$tmplog" 2>&1 </dev/null &
    set +m
  fi
  pid=$!
  # A tmp file then a rename: another session's list must never read a half-written record.
  # setsid makes the group a moment after the fork: wait until the pid leads its own group.
  pgid=""; started=""
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    pgid="$(ps -o pgid= -p "$pid" 2>/dev/null | tr -d ' ' || true)"
    [[ "$pgid" == "$pid" ]] && { started="$(lstart "$pid" || true)"; break; }
    sleep 0.1
  done
  if [[ -z "$started" ]]; then
    kill -0 "$pid" 2>/dev/null && kill -TERM "$pid" 2>/dev/null || true
    echo "procs: $LABEL ended at once, or did not get a group of its own; its output:" >&2
    tail -n 20 "$tmplog" >&2 || true; rm -f "$tmplog"; exit 1
  fi
  log="$DIR/$pid.log"; mv "$tmplog" "$log"
  { printf 'pid: %s\npgid: %s\nstarted: %s\nsession: %s\nlabel: %s\nsince: %s\ncwd: %s\n' \
      "$pid" "$pgid" "$started" "$SESSION" "$LABEL" "$(date '+%Y-%m-%d %H:%M')" "$PWD"
    printf 'command:'; printf ' %q' "$@"; printf '\n'; } > "$DIR/$pid.rec.tmp"
  mv "$DIR/$pid.rec.tmp" "$DIR/$pid.rec"
  echo "procs: started $LABEL for $SESSION — pid $pid, log $log"
  ;;
stop)
  [[ $# -ge 1 ]] || die "stop needs <pid>, --session <name> <label>, or --mine <name>"
  rc=0; found=false
  case "$1" in
    --mine)
      [[ $# -eq 2 ]] || die "stop --mine takes one session name"
      while IFS= read -r rec; do
        [[ "$(field "$rec" session)" == "$2" ]] || continue
        found=true; stop_one "$rec" || rc=1
      done < <(records)
      $found || echo "procs: nothing recorded for $2"
      ;;
    --session)
      [[ $# -eq 3 ]] || die "stop --session takes a session name and a label"
      while IFS= read -r rec; do
        [[ "$(field "$rec" session)" == "$2" && "$(field "$rec" label)" == "$3" ]] || continue
        found=true; stop_one "$rec" || rc=1
      done < <(records)
      $found || { echo "procs: no record of $3 for $2 — nothing signalled" >&2; rc=1; }
      ;;
    *)
      [[ $# -eq 1 && "$1" =~ ^[0-9]+$ ]] || die "stop takes a pid, --session <name> <label>, or --mine <name>"
      if [[ -f "$DIR/$1.rec" ]]; then stop_one "$DIR/$1.rec" || rc=1
      else echo "procs: no record for pid $1 — not started here, so not signalled" >&2; rc=1
      fi
      ;;
  esac
  exit "$rc"
  ;;
list)
  ONLY=""
  if [[ $# -gt 0 ]]; then
    [[ $# -eq 2 && "$1" == --session ]] || die "list takes only --session <name>"
    ONLY="$2"
  fi
  n=0
  while IFS= read -r rec; do
    if [[ "$(state "$rec")" != running ]]; then forget "$rec"; continue; fi
    [[ -z "$ONLY" || "$(field "$rec" session)" == "$ONLY" ]] || continue
    n=$((n + 1))
    echo "$(describe "$rec") · since $(field "$rec" since) · in $(field "$rec" cwd) · $(field "$rec" command)"
  done < <(records)
  echo "procs: $n running"
  ;;
*) die "unknown command: $CMD (start, stop or list)" ;;
esac
