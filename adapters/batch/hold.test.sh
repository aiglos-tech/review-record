#!/usr/bin/env bash
# Tests for hold.sh, in a throwaway sandbox with stand-in holders (never holds the real machine).
# Run after any change to hold.sh:  bash hold.test.sh
# HOLD_REAL=1 adds one case on this machine's real programs: held for a moment, then released.
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SBX="$(mktemp -d)"
pass=0; fail=0
ok(){ echo "PASS $1"; pass=$((pass+1)); }; ko(){ echo "FAIL $1 :: $2"; fail=$((fail+1)); }
check(){ if [[ "$2" == "$3" ]]; then ok "$1"; else ko "$1" "expected [$3] got [$2]"; fi; }
has(){ if grep -qF -- "$3" <<<"$2"; then ok "$1"; else ko "$1" "no [$3] in [$2]"; fi; }
hasnt(){ if grep -qF -- "$3" <<<"$2"; then ko "$1" "unexpected [$3] in [$2]"; else ok "$1"; fi; }

# The script is copied somewhere unrelated: nothing may be derived from where it sits.
mkdir -p "$SBX/tool"; cp "${HOLD_SH:-$HERE/hold.sh}" "$SBX/tool/hold.sh"; H="$SBX/tool/hold.sh"
D="$SBX/home"; mkdir -p "$D"
LOG="$SBX/holders.log"; : > "$LOG"

# A PATH with the basic tools and none of the real holders, so a stand-in is the only one found.
mkdir -p "$SBX/sys" "$SBX/bin"
for t in bash sleep ps cat sed head grep date mktemp mkdir rm nohup; do ln -s "$(command -v "$t")" "$SBX/sys/$t"; done
# Stand-ins: record their arguments, run the command they wrap, record its end — as the real ones
# hold while their command runs and let go when it exits.
stub(){ # name, then the shell that drops its own options so "$@" is the wrapped command
  printf '#!/usr/bin/env bash\nprintf "%%s %%s\\n" "%s" "$*" >> "%s"\n%s\n"$@"\necho "%s released" >> "%s"\n' \
    "$1" "$LOG" "$2" "$1" "$LOG" > "$SBX/bin/$1"; chmod +x "$SBX/bin/$1"
}
# Like the real one, gnome-session-inhibit reads every dash word after it as its own option.
stub gnome-session-inhibit 'while [[ "$1" == --* ]]; do shift 2; done; for a in "$@"; do [[ "$a" != -* ]] || { echo "Unknown option $a" >&2; exit 1; }; done'
stub systemd-inhibit       'while [[ "$1" == --* ]]; do shift; done'
stub caffeinate            'while [[ "$1" == -* ]]; do shift; done'
cat > "$SBX/bin/powerprofilesctl" <<EOF
#!/usr/bin/env bash
if [[ "\$1" == get ]]; then [[ -z "\${PPD_DOWN:-}" ]] && echo balanced && exit 0; exit 1; fi
if [[ "\$1" == list ]]; then [[ -z "\${PPD_DOWN:-}" ]] || exit 1; [[ -n "\${NO_PERF:-}" ]] || printf "  performance:\\n    Degraded: no\\n\\n"; printf "* balanced:\\n\\n  power-saver:\\n"; exit 0; fi
printf "powerprofilesctl %s\n" "\$*" >> "$LOG"
[[ -z "\${NO_PERF:-}" ]] || exit 1   # as the real one: a profile not offered fails before its command runs
while [[ "\$1" != -- ]]; do shift; done; shift
"\$@"; echo "powerprofilesctl released" >> "$LOG"
EOF
chmod +x "$SBX/bin/powerprofilesctl"
with(){ # with "<stand-ins>" <command…>: only those stand-ins on PATH
  local keep="$1" t; shift; rm -rf "$SBX/on"; mkdir -p "$SBX/on"
  for t in $keep; do ln -s "$SBX/bin/$t" "$SBX/on/$t"; done
  PATH="$SBX/on:$SBX/sys" "$@"
}
ALL="gnome-session-inhibit systemd-inhibit caffeinate powerprofilesctl"
pid_of(){ sed -n 's/^- pid: //p' "$D/batches/$1.hold.md" 2>/dev/null; }
gone(){ ! ps -p "$1" >/dev/null 2>&1; }
# Every holder this file started is ended, whatever happens above.
trap 'for b in TASK-1 TASK-2 TASK-3 TASK-4 TASK-5 TASK-6 TASK-7 TASK-8; do PATH="$SBX/sys" bash "$H" --dir "$D" stop "$b" >/dev/null 2>&1; done; rm -rf "$SBX"' EXIT

# ---- a GNOME session with the profile daemon: both held, by one holder
out=$(XDG_CURRENT_DESKTOP=ubuntu:GNOME with "$ALL" bash "$H" --dir "$D" start TASK-1 2>&1); rc=$?
check "start exits 0" "$rc" 0
has "start says what it holds and to leave the lid open" "$out" "awake (gnome-session-inhibit), performance (powerprofilesctl), for at most 14 h. Leave the lid open."
p1=$(pid_of TASK-1)
[[ -n "$p1" ]] && ! gone "$p1" && ok "the holder runs and its pid is in batches/TASK-1.hold.md" || ko "holder" "pid [$p1]"
check "the innermost process is the 14 h sleep" "$(ps -p "$p1" -o args= 2>/dev/null)" "sleep 50400"
# Suspend only: inhibiting idle too would keep the screen from locking for the batch's whole life.
has "GNOME: gnome-session-inhibit, suspend only" "$(cat "$LOG")" "gnome-session-inhibit --app-id ai-dev-workflow --reason batch TASK-1 --inhibit suspend bash "
hasnt "GNOME: idle not inhibited, so the screen still locks" "$(cat "$LOG")" "suspend:idle"
has "the profile: a counted launch hold, never a set" "$(cat "$LOG")" "powerprofilesctl launch -p performance -r batch TASK-1 --"
hasnt "GNOME: systemd-inhibit not used beside it" "$(cat "$LOG")" "systemd-inhibit"
has "status: held, what, since when" "$(with "$ALL" bash "$H" --dir "$D" status TASK-1)" "held: awake (gnome-session-inhibit), performance (powerprofilesctl), since "

# ---- a second start (a resume) keeps the holder
: > "$LOG"
out=$(XDG_CURRENT_DESKTOP=GNOME with "$ALL" bash "$H" --dir "$D" start TASK-1 2>&1); rc=$?
check "a second start exits 0" "$rc" 0
has "a second start says it kept the hold" "$out" "already held"
check "a second start keeps the same holder" "$(pid_of TASK-1)" "$p1"
check "a second start starts no holder" "$(cat "$LOG")" ""

# ---- two batches hold independently
XDG_CURRENT_DESKTOP=GNOME with "$ALL" bash "$H" --dir "$D" start TASK-2 >/dev/null 2>&1
p2=$(pid_of TASK-2)
[[ -n "$p2" && "$p2" != "$p1" ]] && ok "a second batch gets its own holder" || ko "second batch" "p1=$p1 p2=$p2"

# ---- stop ends the holder, every wrapper lets go, the record goes
: > "$LOG"
out=$(with "$ALL" bash "$H" --dir "$D" stop TASK-1 2>&1); rc=$?
check "stop exits 0" "$rc" 0; has "stop says released" "$out" "released"
sleep 0.5
gone "$p1" && ok "stop ends the holder" || ko "stop" "pid $p1 still runs"
has "stop: the profile hold lets go" "$(cat "$LOG")" "powerprofilesctl released"
has "stop: the awake hold lets go" "$(cat "$LOG")" "gnome-session-inhibit released"
[[ ! -e "$D/batches/TASK-1.hold.md" ]] && ok "stop removes the record" || ko "stop record" "still there"
check "status after stop" "$(with "$ALL" bash "$H" --dir "$D" status TASK-1)" "not held"
! gone "$p2" && ok "stopping one batch leaves the other held" || ko "independent" "TASK-2's holder ended"
has "stop with nothing held is a no-op" "$(with "$ALL" bash "$H" --dir "$D" stop TASK-1 2>&1; echo "rc=$?")" "was not held
rc=0"
with "$ALL" bash "$H" --dir "$D" stop TASK-2 >/dev/null 2>&1

# ---- outside GNOME: systemd-inhibit; else caffeinate
: > "$LOG"
XDG_CURRENT_DESKTOP=KDE with "$ALL" bash "$H" --dir "$D" start TASK-3 >/dev/null 2>&1
has "not GNOME: systemd-inhibit, sleep and idle, blocking" "$(cat "$LOG")" "systemd-inhibit --what=sleep:idle --mode=block --who=ai-dev-workflow --why=batch TASK-3"
hasnt "not GNOME: gnome-session-inhibit not used" "$(cat "$LOG")" "gnome-session-inhibit"
with "$ALL" bash "$H" --dir "$D" stop TASK-3 >/dev/null 2>&1
: > "$LOG"
XDG_CURRENT_DESKTOP=GNOME with "systemd-inhibit powerprofilesctl" bash "$H" --dir "$D" start TASK-3 >/dev/null 2>&1
has "GNOME without gnome-session-inhibit: systemd-inhibit" "$(cat "$LOG")" "systemd-inhibit --what=sleep:idle"
with "$ALL" bash "$H" --dir "$D" stop TASK-3 >/dev/null 2>&1
: > "$LOG"
out=$(with "caffeinate" bash "$H" --dir "$D" start TASK-4 2>&1)
has "macOS: caffeinate -i -s" "$(cat "$LOG")" "caffeinate -i -s bash "
has "no profile daemon: awake only" "$out" "held — awake (caffeinate), for at most"
with "$ALL" bash "$H" --dir "$D" stop TASK-4 >/dev/null 2>&1

# ---- --no-performance, a daemon that does not answer, --hours
: > "$LOG"
XDG_CURRENT_DESKTOP=GNOME with "$ALL" bash "$H" --dir "$D" start TASK-5 --no-performance --hours 1 >/dev/null 2>&1
hasnt "--no-performance: no profile hold" "$(cat "$LOG")" "powerprofilesctl launch"
check "--hours 1: the sleep is one hour" "$(ps -p "$(pid_of TASK-5)" -o args= 2>/dev/null)" "sleep 3600"
with "$ALL" bash "$H" --dir "$D" stop TASK-5 >/dev/null 2>&1
: > "$LOG"
PPD_DOWN=1 XDG_CURRENT_DESKTOP=GNOME with "$ALL" bash "$H" --dir "$D" start TASK-5 >/dev/null 2>&1
hasnt "a profile daemon that does not answer: no profile hold" "$(cat "$LOG")" "powerprofilesctl launch"
[[ -n "$(pid_of TASK-5)" ]] && ok "a profile daemon that does not answer: still held awake" || ko "ppd down" "no holder"
with "$ALL" bash "$H" --dir "$D" stop TASK-5 >/dev/null 2>&1
: > "$LOG"
out=$(NO_PERF=1 XDG_CURRENT_DESKTOP=GNOME with "$ALL" bash "$H" --dir "$D" start TASK-5 2>&1); rc=$?
check "no performance profile offered: start exits 0" "$rc" 0
hasnt "no performance profile offered: no profile hold" "$(cat "$LOG")" "powerprofilesctl launch"
[[ -n "$(pid_of TASK-5)" ]] && ok "no performance profile offered: still held awake" || ko "no perf" "no holder: $out"
with "$ALL" bash "$H" --dir "$D" stop TASK-5 >/dev/null 2>&1

# ---- nothing to hold with: one line, exit 0, no record
out=$(with "" bash "$H" --dir "$D" start TASK-6 2>&1); rc=$?
check "nothing to hold with exits 0" "$rc" 0
has "nothing to hold with: says the machine may sleep" "$out" "it may sleep during TASK-6; the batch runs anyway"
[[ ! -e "$D/batches/TASK-6.hold.md" ]] && ok "nothing to hold with: no record" || ko "no holder" "record written"

# ---- a holder that ended, and a pid the system reused, read as not held and are never signalled
mkdir -p "$D/batches"
printf '# Hold for TASK-7\n\n- pid: 999999999\n- since: x\n- limit: 14 h\n- holds: awake (x)\n' > "$D/batches/TASK-7.hold.md"
has "a dead pid reads as not held" "$(with "$ALL" bash "$H" --dir "$D" status TASK-7)" "not held: its holder (pid 999999999) has ended"
tail -f /dev/null & other=$!   # stands for an unrelated process that was given the old pid
printf '# Hold for TASK-7\n\n- pid: %s\n- since: x\n- limit: 14 h\n- holds: awake (x)\n' "$other" > "$D/batches/TASK-7.hold.md"
has "a reused pid (not the hold's sleep) reads as not held" "$(with "$ALL" bash "$H" --dir "$D" status TASK-7)" "not held"
with "$ALL" bash "$H" --dir "$D" stop TASK-7 >/dev/null 2>&1
sleep 0.3; ps -p "$other" >/dev/null 2>&1 && ok "stop never signals a reused pid" || ko "reused pid" "killed"
sleep 299 & other2=$!   # another script's sleep, given the old pid: not the hold's own
printf '# Hold for TASK-7\n\n- pid: %s\n- since: x\n- limit: 14 h\n- holds: awake (x)\n' "$other2" > "$D/batches/TASK-7.hold.md"
with "$ALL" bash "$H" --dir "$D" stop TASK-7 >/dev/null 2>&1; sleep 0.3
ps -p "$other2" >/dev/null 2>&1 && ok "stop never signals another script's sleep" || ko "foreign sleep" "killed"
kill "$other2" 2>/dev/null
XDG_CURRENT_DESKTOP=GNOME with "$ALL" bash "$H" --dir "$D" start TASK-7 >/dev/null 2>&1
p7=$(pid_of TASK-7); [[ -n "$p7" && "$p7" != "$other" ]] && ! gone "$p7" && ok "start replaces a record whose holder ended" || ko "replace" "pid [$p7]"
with "$ALL" bash "$H" --dir "$D" stop TASK-7 >/dev/null 2>&1; kill "$other" 2>/dev/null

# ---- the holder has its own process group: ending the caller's group (a coordinator killed with
# its children) leaves the hold running until stop or the limit
set -m   # the caller below gets a process group of its own, as a coordinator's session has
XDG_CURRENT_DESKTOP=GNOME with "$ALL" bash -c 'bash "$1" --dir "$2" start TASK-8 >/dev/null 2>&1; exec sleep 30' _ "$H" "$D" & caller=$!
set +m
for _ in $(seq 1 40); do [[ -n "$(pid_of TASK-8)" ]] && break; sleep 0.25; done
p8=$(pid_of TASK-8)
cg=$(ps -p "$caller" -o pgid= 2>/dev/null | tr -d ' '); hg=$(ps -p "$p8" -o pgid= 2>/dev/null | tr -d ' ')
[[ -n "$hg" && -n "$cg" && "$hg" != "$cg" ]] && ok "the holder's process group is not the caller's" || ko "own group" "holder pgid [$hg], caller pgid [$cg]"
kill -TERM -- "-$cg" 2>/dev/null; sleep 0.5
[[ -n "$p8" ]] && ! gone "$p8" && ok "killing the caller's process group leaves the hold" || ko "group kill" "holder [$p8] ended with its caller"
with "$ALL" bash "$H" --dir "$D" stop TASK-8 >/dev/null 2>&1

# ---- the record is ignored by the line every project already has for batch files
G="$SBX/repo"; mkdir -p "$G/backend/batches"; git -C "$G" init -q
printf '**/batches/TASK-*.md\n' > "$G/.gitignore"; : > "$G/backend/batches/TASK-9.hold.md"
git -C "$G" check-ignore -q backend/batches/TASK-9.hold.md && ok "the record is ignored by **/batches/TASK-*.md" || ko "ignore" "not ignored"

# ---- bad input
out=$(with "" bash "$H" --dir "$D" start 'a/b' 2>&1); rc=$?
check "a batch id with a slash is refused" "$rc" 2
out=$(with "" bash "$H" --dir "$D" start TASK-8 --hours 0 2>&1); rc=$?
check "--hours 0 is refused" "$rc" 2

# ---- HOLD_REAL=1: this machine's own programs, held a moment and released
if [[ -n "${HOLD_REAL:-}" ]]; then
  before=$(powerprofilesctl get 2>/dev/null || echo none)
  out=$(bash "${HOLD_SH:-$HERE/hold.sh}" --dir "$D" start TASK-REAL --hours 1 2>&1); rc=$?
  echo "  real: $out"
  check "real: start exits 0" "$rc" 0
  if [[ "$before" != none ]]; then check "real: the profile is performance while held" "$(powerprofilesctl get)" "performance"; fi
  if command -v systemd-inhibit >/dev/null 2>&1; then
    has "real: the hold is listed by the system" "$( (systemd-inhibit --list; gnome-session-inhibit --list 2>/dev/null) 2>&1)" "batch TASK-REAL"
  fi
  case "${XDG_CURRENT_DESKTOP:-}" in *GNOME*)
    if command -v gnome-session-inhibit >/dev/null 2>&1; then
      has "real: GNOME holds suspend only, so the screen still locks" "$(gnome-session-inhibit --list 2>&1)" "batch TASK-REAL (suspend)"
    fi ;;
  esac
  bash "${HOLD_SH:-$HERE/hold.sh}" --dir "$D" stop TASK-REAL >/dev/null 2>&1; sleep 1
  if [[ "$before" != none ]]; then check "real: the profile is back after stop" "$(powerprofilesctl get)" "$before"; fi
fi

echo "hold.test.sh: $pass passed, $fail failed"
[[ $fail -eq 0 ]]
