#!/usr/bin/env bash
# hold.sh — keep the machine awake, and on the performance profile, while a batch runs.
#
# A batch runs unattended, often overnight. An idle suspend pauses it until someone wakes the
# machine. One background process per batch holds what the machine offers, and lets go when the
# batch ends, or after a time limit if the session that started it died.
#
# Usage:
#   hold.sh [--dir <doc home>] start  <batch> [--hours <n>] [--no-performance]
#   hold.sh [--dir <doc home>] stop   <batch>     # ends the hold; nothing to do if none
#   hold.sh [--dir <doc home>] status <batch>     # held or not, what is held, since when
#
#   --dir   the doc home whose batches/ holds the batch file (default: the current directory).
#           The hold's record is batches/<batch>.hold.md beside the batch file, so the line that
#           already ignores batch files (**/batches/TASK-*.md) ignores it too.
#   --hours the limit (default 14): the hold never outlives a dead session by more than this.
#   --no-performance  hold the machine awake only, not the performance profile.
#
# WHAT IS HELD, chosen by what exists:
#   awake: gnome-session-inhibit in a GNOME session (GNOME's own idle suspend honours it), else
#          systemd-inhibit, else caffeinate (macOS). In GNOME only suspend is held, never idle, so
#          the screen still blanks and locks. The lid is never held: a closed laptop in a bag must
#          still sleep.
#   performance: powerprofilesctl launch, where the daemon answers. Its holds are counted, so two
#          batches hold it independently and the user's own profile returns when the last ends.
#          No agent ever switches the profile back. A profile the user picks by hand wins.
#   Neither → one line saying the machine may sleep; the batch runs anyway (exit 0).
#
# HOW IT LETS GO: the innermost process is a `sleep` for the time limit; each holder wraps it and
# releases when it exits. `stop` ends that sleep, so every wrapper exits cleanly in turn. No
# `timeout` (macOS has none): the sleep is the limit.
set -euo pipefail
# Bash 3.2 (macOS's default) is enough: no mapfile, no ${x,,}, no associative arrays.

die() { echo "hold: $*" >&2; exit 2; }
DIR="."
while [[ $# -gt 0 ]]; do
  case "$1" in
    --dir) [[ $# -ge 2 ]] || die "--dir needs a folder"; DIR="$2"; shift 2 ;;
    -h|--help) sed -n '2,31p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 0 ;;
    -*) die "unknown option: $1" ;;
    *) break ;;
  esac
done
[[ $# -ge 2 ]] || die "usage: hold.sh <start|stop|status> <batch> …  (--help)"
CMD="$1"; BATCH="$2"; shift 2
[[ "$BATCH" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || die "batch id must be letters, digits, '.', '_' or '-': $BATCH"
[[ -d "$DIR" ]] || die "no such folder: $DIR"
FILE="$DIR/batches/$BATCH.hold.md"

field() { sed -n "s/^- $1: //p" "$FILE" 2>/dev/null | head -n 1; }
# The recorded process is ours only while it is still that exact sleep: a pid the system reused
# for something else, another sleep included, is never signalled.
alive() {
  local pid="$1" secs="$2" args
  [[ "$pid" =~ ^[0-9]+$ ]] || return 1
  args="$(ps -p "$pid" -o args= 2>/dev/null)" || return 1
  [[ "$args" == "sleep $secs" ]]
}
held() {
  local h; [[ -f "$FILE" ]] || return 1
  h="$(field limit)"; h="${h% h}"; [[ "$h" =~ ^[0-9]+$ ]] || return 1
  h=$((h * 3600)); alive "$(field pid)" "$h"
}

case "$CMD" in
start)
  HOURS=14; PERF=true
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --hours) [[ $# -ge 2 && "$2" =~ ^[1-9][0-9]*$ ]] || die "--hours needs a whole number of hours"; HOURS="$2"; shift 2 ;;
      --no-performance) PERF=false; shift ;;
      *) die "unknown start option: $1" ;;
    esac
  done
  # A resume starts the hold again: the one already running is kept.
  if held; then echo "hold: $BATCH already held since $(field since) ($(field holds)); kept"; exit 0; fi
  why="batch $BATCH"; chain=(); holds=""; awake=""
  # The profile hold goes outermost: gnome-session-inhibit reads every dash word after it as its
  # own option (`--` included), so nothing inside it may carry one.
  # The daemon must answer and offer the profile: a launch it refuses would take the whole holder,
  # the awake hold included, down with it. Many machines offer only balanced and power-saver.
  # Captured first: `grep -q` stopping early under pipefail could read as no profile.
  profiles=""; ! $PERF || ! command -v powerprofilesctl >/dev/null 2>&1 || profiles="$(powerprofilesctl list 2>/dev/null || true)"
  if grep -Eq '^[* ] +performance:' <<<"$profiles"; then
    chain=( powerprofilesctl launch -p performance -r "$why" --); holds="performance (powerprofilesctl)"
  fi
  case "${XDG_CURRENT_DESKTOP:-}" in *GNOME*) gnome=true ;; *) gnome=false ;; esac
  # Suspend only: GNOME's idle suspend asks logind, which this blocks. Inhibiting idle as well
  # would keep the screen unlocked for the whole batch, up to the limit.
  if $gnome && command -v gnome-session-inhibit >/dev/null 2>&1; then
    chain+=(gnome-session-inhibit --app-id ai-dev-workflow --reason "$why" --inhibit suspend); awake="awake (gnome-session-inhibit)"
  elif command -v systemd-inhibit >/dev/null 2>&1; then
    chain+=(systemd-inhibit --what=sleep:idle --mode=block --who=ai-dev-workflow --why="$why"); awake="awake (systemd-inhibit)"
  elif command -v caffeinate >/dev/null 2>&1; then
    chain+=(caffeinate -i -s); awake="awake (caffeinate)"
  fi
  holds="$awake${awake:+${holds:+, }}$holds"
  if [[ -z "$holds" ]]; then
    echo "hold: nothing here can hold the machine awake — it may sleep during $BATCH; the batch runs anyway"
    exit 0
  fi
  [[ -n "$awake" ]] || echo "hold: nothing here can hold the machine awake — it may sleep; holding the profile only"
  mkdir -p "$DIR/batches"
  pidtmp="$(mktemp "${TMPDIR:-/tmp}/hold-pid.XXXXXX")"; inner="$(mktemp "${TMPDIR:-/tmp}/hold-run.XXXXXX")"
  trap 'rm -f "$pidtmp" "$inner"' EXIT
  # The innermost process writes its own pid, then becomes the sleep that bounds the hold. It is a
  # script file, not `bash -c`, for the same reason as the order above: no dash word inside.
  printf '%s\n' 'printf "%s\n" "$$" > "$1"; exec sleep "$2"' > "$inner"
  # nohup, and output to /dev/null: the holder outlives the shell that started it. `set -m` gives
  # it a process group of its own, so a coordinator killed with its whole group leaves the hold
  # running until stop or the limit. Job control, not setsid: macOS has no setsid.
  secs=$((HOURS * 3600))
  set -m
  nohup "${chain[@]}" bash "$inner" "$pidtmp" "$secs" >/dev/null 2>&1 &
  set +m
  # Up to 5 s: the pid is written just before the exec, so it reads as a sleep a moment later.
  pid=""; up=false
  for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
    pid="$(cat "$pidtmp" 2>/dev/null || true)"
    if [[ -n "$pid" ]] && alive "$pid" "$secs"; then up=true; break; fi
    sleep 0.25
  done
  if ! $up; then
    echo "hold: the holder did not start ($holds) — the machine may sleep during $BATCH" >&2; exit 1
  fi
  printf '# Hold for %s\n\n- pid: %s\n- since: %s\n- limit: %s h\n- holds: %s\n' \
    "$BATCH" "$pid" "$(date '+%Y-%m-%d %H:%M')" "$HOURS" "$holds" > "$FILE"
  echo "hold: $BATCH held — $holds, for at most $HOURS h. Leave the lid open."
  ;;
stop)
  [[ $# -eq 0 ]] || die "stop takes no options"
  if held; then
    kill "$(field pid)" 2>/dev/null || true
    rm -f "$FILE"; echo "hold: $BATCH released"
  else
    rm -f "$FILE"; echo "hold: $BATCH was not held"
  fi
  ;;
status)
  [[ $# -eq 0 ]] || die "status takes no options"
  if held; then echo "held: $(field holds), since $(field since), for at most $(field limit)"
  elif [[ -f "$FILE" ]]; then echo "not held: its holder (pid $(field pid)) has ended"
  else echo "not held"
  fi
  ;;
*) die "unknown command: $CMD (start, stop or status)" ;;
esac
