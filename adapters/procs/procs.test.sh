#!/usr/bin/env bash
# Tests for procs.sh, in a throwaway git repo. Every process it starts is a `sleep` it stops itself.
# Run after any change to procs.sh:  bash procs.test.sh
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SBX="$(mktemp -d)"
pass=0; fail=0
ok(){ echo "PASS $1"; pass=$((pass+1)); }; ko(){ echo "FAIL $1 :: $2"; fail=$((fail+1)); }
check(){ if [[ "$2" == "$3" ]]; then ok "$1"; else ko "$1" "expected [$3] got [$2]"; fi; }
has(){ if grep -qF -- "$3" <<<"$2"; then ok "$1"; else ko "$1" "no [$3] in [$2]"; fi; }
hasnt(){ if grep -qF -- "$3" <<<"$2"; then ko "$1" "unexpected [$3] in [$2]"; else ok "$1"; fi; }
alive(){ kill -0 "$1" 2>/dev/null; }
pid_in(){ sed -n 's/.* pid \([0-9][0-9]*\),.*/\1/p' <<<"$1"; }

# The script is copied somewhere unrelated: nothing may be derived from where it sits.
mkdir -p "$SBX/tool"; cp "${PROCS_SH:-$HERE/procs.sh}" "$SBX/tool/procs.sh"; P="$SBX/tool/procs.sh"
R="$SBX/repo"; mkdir -p "$R"; git -C "$R" init -q
RECS="$R/.git/wf-procs"
# Strays: processes this file started without procs.sh, ended at exit whatever happens above.
STRAYS=""
trap 'for p in $STRAYS; do kill -9 "$p" 2>/dev/null; done
      for s in A B C D E; do (cd "$R" && bash "$P" stop --mine "$s" >/dev/null 2>&1); done; rm -rf "$SBX"' EXIT
run(){ (cd "$R" && "$@"); }

# A command with a child of its own, as a dev server has (a bundler, a watcher): the child's pid
# lands in a file, so the test can see it end with its parent.
CHILDY='sleep 300 & echo $! > "$1"; wait'

# ---- start, then stop: the whole group ends, and the record goes
out=$(run bash "$P" start --session A dev -- bash -c "$CHILDY" _ "$SBX/child1" 2>&1); rc=$?
check "start exits 0" "$rc" 0
has "start prints the pid and the log" "$out" "procs: started dev for A — pid "
p=$(pid_in "$out")
for _ in 1 2 3 4 5 6 7 8 9 10; do [[ -s "$SBX/child1" ]] && break; sleep 0.1; done
c=$(cat "$SBX/child1" 2>/dev/null)
[[ -n "$p" ]] && alive "$p" && ok "the command runs" || ko "the command runs" "pid [$p]"
[[ -f "$RECS/$p.rec" ]] && ok "a record is written under .git/wf-procs/" || ko "record" "none at $RECS/$p.rec"
check "it leads a process group of its own" "$(ps -o pgid= -p "$p" 2>/dev/null | tr -d ' ')" "$p"
has "the record carries the session" "$(cat "$RECS/$p.rec" 2>/dev/null)" "session: A"
out=$(run bash "$P" stop --session A dev 2>&1); rc=$?
check "stop by session and label exits 0" "$rc" 0
has "stop says what it stopped" "$out" "procs: stopped pid $p · A · dev"
sleep 0.3
! alive "$p" && ok "the command ended" || ko "the command ended" "pid $p alive"
[[ -n "$c" ]] && ! alive "$c" && ok "its child ended with it" || ko "its child ended with it" "child [$c]"
[[ ! -f "$RECS/$p.rec" && ! -f "$RECS/$p.log" ]] && ok "the record and log are gone" || ko "record gone" "$(ls "$RECS")"

# ---- a process with no record is never signalled
sleep 300 & s=$!; disown "$s"; STRAYS="$STRAYS $s"
out=$(run bash "$P" stop "$s" 2>&1); rc=$?
[[ $rc -ne 0 ]] && ok "stop on an unrecorded pid fails" || ko "stop on an unrecorded pid fails" "exit $rc"
has "it says the pid was not started here" "$out" "no record for pid $s — not started here, so not signalled"
alive "$s" && ok "the unrecorded process still runs" || ko "the unrecorded process still runs" "pid $s gone"

# ---- a reused pid: the record names a live process whose start time differs
mkdir -p "$RECS"
printf 'pid: %s\npgid: %s\nstarted: Thu Jan  1 00:00:00 1970\nsession: B\nlabel: old\nsince: 1970-01-01 00:00\ncwd: /\ncommand: sleep 300\n' "$s" "$s" > "$RECS/$s.rec"
out=$(run bash "$P" stop "$s" 2>&1); rc=$?
[[ $rc -ne 0 ]] && ok "stop on a reused pid fails" || ko "stop on a reused pid fails" "exit $rc"
has "it says the pid is now another process" "$out" "that pid is now another process — not signalled"
alive "$s" && ok "the process now holding that pid still runs" || ko "reused pid spared" "pid $s gone"
[[ ! -f "$RECS/$s.rec" ]] && ok "the stale record is dropped" || ko "stale record dropped" "still there"
printf 'pid: %s\npgid: %s\nstarted: Thu Jan  1 00:00:00 1970\nsession: B\nlabel: old\nsince: 1970-01-01 00:00\ncwd: /\ncommand: sleep 300\n' "$s" "$s" > "$RECS/$s.rec"
out=$(run bash "$P" list 2>&1)
hasnt "list does not show a reused pid" "$out" "pid $s "
[[ ! -f "$RECS/$s.rec" ]] && ok "list drops the reused pid's record" || ko "list drops reused" "still there"
alive "$s" && ok "list signalled nothing" || ko "list signalled nothing" "pid $s gone"

# ---- a dead record: list drops it and reports what still runs
out=$(run bash "$P" start --session C web -- sleep 300 2>&1); d=$(pid_in "$out")
[[ -n "$d" ]] && kill -9 "$d" 2>/dev/null; sleep 0.3
out=$(run bash "$P" list 2>&1); rc=$?
check "list exits 0" "$rc" 0
hasnt "list does not show an ended process" "$out" "pid $d "
[[ -n "$d" && ! -f "$RECS/$d.rec" ]] && ok "list drops an ended process's record" || ko "dead record dropped" "pid [$d]"
[[ -n "$d" && -f "$RECS/$d.log" ]] && ok "list keeps an ended process's log" || ko "ended log kept" "pid [$d]"
has "list counts what runs" "$out" "procs: 0 running"

# ---- two sessions, one label: each stops only its own
o1=$(run bash "$P" start --session D dev -- sleep 300 2>&1); d1=$(pid_in "$o1")
o2=$(run bash "$P" start --session E dev -- sleep 300 2>&1); d2=$(pid_in "$o2")
[[ -n "$d1" && -n "$d2" && "$d1" != "$d2" ]] && ok "two sessions each start their own dev" || ko "two sessions start" "[$o1] [$o2]"
out=$(run bash "$P" start --session D dev -- sleep 300 2>&1); rc=$?
[[ $rc -ne 0 ]] && ok "a session cannot start a second dev while one runs" || ko "duplicate refused" "exit $rc"
has "it names the running one" "$out" "D already runs dev (pid $d1"
out=$(run bash "$P" list --session E 2>&1)
has "list --session shows that session's process" "$out" "pid $d2 · E · dev"
hasnt "list --session leaves the other session out" "$out" "pid $d1 "
run bash "$P" stop --mine D >/dev/null 2>&1; sleep 0.3
! alive "$d1" && ok "stop --mine stops that session's process" || ko "stop --mine D" "pid $d1 alive"
alive "$d2" && ok "stop --mine leaves the other session's process running" || ko "other session spared" "pid $d2 gone"
out=$(run bash "$P" list 2>&1)
has "list shows the other session's process" "$out" "procs: 1 running"
run bash "$P" stop --mine E >/dev/null 2>&1

# ---- a process that ignores TERM is killed after the grace period
out=$(run bash "$P" start --session A stubborn -- bash -c 'trap "" TERM; while :; do sleep 1; done' 2>&1); t=$(pid_in "$out")
out=$(run bash "$P" stop "$t" 2>&1); sleep 0.3
has "stop says it had to kill" "$out" "killed: it ignored TERM"
[[ -n "$t" ]] && ! alive "$t" && ok "a TERM-ignoring process is killed" || ko "stubborn killed" "pid [$t]"

# ---- without setsid (macOS): job control gives the group, and stop still reaches the child
mkdir -p "$SBX/sys"
for t in bash sleep ps sed head tr cat mkdir mktemp mv rm date find sort git kill nohup tail; do
  w="$(command -v "$t" 2>/dev/null)"; [[ "$w" == /* ]] && ln -sf "$w" "$SBX/sys/$t"
done
out=$(cd "$R" && PATH="$SBX/sys" bash "$P" start --session A nosetsid -- bash -c "$CHILDY" _ "$SBX/child2" 2>&1); rc=$?
check "start without setsid exits 0" "$rc" 0
q=$(pid_in "$out")
for _ in 1 2 3 4 5 6 7 8 9 10; do [[ -s "$SBX/child2" ]] && break; sleep 0.1; done
c2=$(cat "$SBX/child2" 2>/dev/null)
check "without setsid it still leads its own group" "$(ps -o pgid= -p "$q" 2>/dev/null | tr -d ' ')" "$q"
(cd "$R" && PATH="$SBX/sys" bash "$P" stop "$q" >/dev/null 2>&1); sleep 0.3
[[ -n "$q" ]] && ! alive "$q" && ok "without setsid, stop ends the command" || ko "nosetsid stop" "pid [$q]"
[[ -n "$c2" ]] && ! alive "$c2" && ok "without setsid, its child ends too" || ko "nosetsid child" "child [$c2]"

# ---- outside a git repository it refuses: there is nowhere to keep the record
mkdir -p "$SBX/plain"
out=$(cd "$SBX/plain" && GIT_CEILING_DIRECTORIES="$SBX" bash "$P" start --session A x -- sleep 1 2>&1); rc=$?
check "outside a git repo, start exits 2" "$rc" 2
has "it says why" "$out" "not inside a git repository"

echo "procs.test.sh: $pass passed, $fail failed"
[[ $fail -eq 0 ]]
