#!/usr/bin/env bash
# Tests for batch.sh, in a throwaway sandbox (never touches a real project).
# Run after any change to batch.sh:  bash batch.test.sh
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SBX="$(mktemp -d)"; trap 'rm -rf "$SBX"' EXIT
pass=0; fail=0
ok(){ echo "PASS $1"; pass=$((pass+1)); }; ko(){ echo "FAIL $1 :: $2"; fail=$((fail+1)); }
check(){ if [[ "$2" == "$3" ]]; then ok "$1"; else ko "$1" "expected [$3] got [$2]"; fi; }
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@t GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@t
export GIT_CONFIG_GLOBAL="$SBX/gitconfig"; : > "$GIT_CONFIG_GLOBAL"

# The script is copied somewhere unrelated: nothing may be derived from where it sits.
mkdir -p "$SBX/tool"; cp "$HERE/batch.sh" "$SBX/tool/batch.sh" 2>/dev/null; B="$SBX/tool/batch.sh"
run(){ bash "$B" --project "$P" --diff-open "$SBX/fake-diff-open" "$@"; }

# A stand-in for diff-open.sh: records its arguments, one line per call.
cat > "$SBX/fake-diff-open" <<EOF
#!/bin/sh
( IFS='|'; printf '%s\n' "\$*" ) >> "$SBX/open.log"
EOF
chmod +x "$SBX/fake-diff-open"

P="$SBX/proj"; mkdir -p "$P/lib"
( cd "$P" && git init -q && printf '# Tasks\n\n### TASK-001: a\n**Status:** TODO\n\n### TASK-002: b\n**Status:** TODO\n' > TASK.md \
  && echo 'shared v0' > lib/shared.txt && echo keep > keep.txt && git add -A && git commit -qm base )
# The project's own hook must run on every batch commit (enforcement lives in git, not in the script).
mkdir -p "$P/.githooks"; printf '#!/bin/sh\necho ran >> "%s/hook.log"\n' "$SBX" > "$P/.githooks/pre-commit"; chmod +x "$P/.githooks/pre-commit"
git -C "$P" config core.hooksPath .githooks
BASE=$(git -C "$P" rev-parse HEAD)

# ---- task A: a new file, an edit to a file task B edits again, its card
echo 'shared A' > "$P/lib/shared.txt"; echo 'a new' > "$P/lib/a.txt"
sed -i 's/^\*\*Status:\*\* TODO$/**Status:** DONE-A/;' "$P/TASK.md"   # flips both; fine — the card file rides along whole
out=$(run snapshot b1 TASK-001 lib/shared.txt lib/a.txt TASK.md 2>&1); rc=$?
check "snapshot A exits 0" "$rc" 0
git -C "$P" rev-parse --verify -q refs/batch/b1/TASK-001 >/dev/null && ok "snapshot A kept as refs/batch/b1/TASK-001" || ko "snapshot A ref" "$out"
check "snapshot changes nothing in HEAD" "$(git -C "$P" rev-parse HEAD)" "$BASE"

# A parallel session, meanwhile: a newer card in TASK.md, a file staged for its own commit.
printf '\n### TASK-009: from a parallel session\n**Status:** TODO\n' >> "$P/TASK.md"
echo 'theirs' > "$P/theirs.txt"; git -C "$P" add theirs.txt

# ---- task B: edits A's file again, a file of its own; snapshot, a fix, snapshot again (replaces the tip)
echo 'shared B' > "$P/lib/shared.txt"; echo 'b draft' > "$P/lib/b.txt"
run snapshot b1 TASK-002 lib/shared.txt lib/b.txt TASK.md >/dev/null 2>&1
echo 'b fixed' > "$P/lib/b.txt"
run snapshot b1 TASK-002 lib/shared.txt lib/b.txt TASK.md >/dev/null 2>&1; rc=$?
check "re-snapshot of the last task exits 0" "$rc" 0
check "re-snapshot replaces it: its parent is still A" "$(git -C "$P" rev-parse refs/batch/b1/TASK-002^)" "$(git -C "$P" rev-parse refs/batch/b1/TASK-001)"
check "re-snapshot holds the fix" "$(git -C "$P" show refs/batch/b1/TASK-002:lib/b.txt 2>/dev/null)" "b fixed"
run snapshot b1 TASK-001 lib/a.txt >/dev/null 2>&1; rc=$?
[[ $rc -ne 0 ]] && ok "re-snapshot of an earlier task is refused (a later task builds on it)" || ko "earlier re-snapshot" "rc=$rc"

# ---- snapshots survive gc
git -C "$P" gc -q --prune=now 2>/dev/null
check "snapshot A survives gc --prune=now" "$(git -C "$P" show refs/batch/b1/TASK-001:lib/shared.txt 2>/dev/null)" "shared A"

# ---- list
out=$(run list b1 2>&1)
printf '%s\n' "$out" | grep -q 'TASK-001.*pending' && printf '%s\n' "$out" | grep -q 'TASK-002.*pending' && ok "list shows both tasks pending, in order" || ko "list" "$out"

# ---- diff: A's shared file was changed again by B, so it is shown as text, never opened on a later version
: > "$SBX/open.log"
out=$(run diff b1 TASK-001 2>&1)
grep -q "lib/a.txt" "$SBX/open.log" && ok "diff A opens its own file" || ko "diff A opens a.txt" "$(cat "$SBX/open.log") $out"
grep -q -- "--base|$BASE" "$SBX/open.log" && ok "diff A opens against the batch base" || ko "diff A base" "$(cat "$SBX/open.log")"
grep -q "lib/shared.txt" "$SBX/open.log" && ko "diff A must not open shared.txt (the working copy is B's)" "$(cat "$SBX/open.log")" || ok "diff A does not open a file a later task changed"
printf '%s\n' "$out" | grep -q '+shared A' && ok "diff A prints that file's change as text" || ko "diff A text" "$out"
: > "$SBX/open.log"
run diff b1 TASK-002 >/dev/null 2>&1
grep -q -- "--base|$(git -C "$P" rev-parse refs/batch/b1/TASK-001)" "$SBX/open.log" && grep -q "lib/shared.txt" "$SBX/open.log" \
  && ok "diff B opens its files against snapshot A" || ko "diff B" "$(cat "$SBX/open.log")"
: > "$SBX/open.log"
run diff b1 all >/dev/null 2>&1
L=$(cat "$SBX/open.log")
[[ "$L" == *"--base|$BASE"* && "$L" == *lib/a.txt* && "$L" == *lib/b.txt* && "$L" == *lib/shared.txt* ]] && ok "diff all opens every file against the base" || ko "diff all" "$L"

# ---- commit order: B shares a file with uncommitted A, so B first is refused
run commit b1 TASK-002 -m "b (TASK-002)" >/dev/null 2>&1; rc=$?
[[ $rc -ne 0 ]] && ok "commit B before A is refused (they share a file)" || ko "order" "rc=$rc"
check "the refused commit wrote nothing" "$(git -C "$P" rev-parse HEAD)" "$BASE"

# ---- commit A
: > "$SBX/hook.log"
run commit b1 TASK-001 -m "a (TASK-001)" >/dev/null 2>&1; rc=$?
check "commit A exits 0" "$rc" 0
check "commit A holds A's version of the shared file" "$(git -C "$P" show HEAD:lib/shared.txt 2>/dev/null)" "shared A"
check "commit A holds A's new file" "$(git -C "$P" show HEAD:lib/a.txt 2>/dev/null)" "a new"
git -C "$P" cat-file -e HEAD:lib/b.txt 2>/dev/null && ko "commit A must not hold B's file" "" || ok "commit A leaves B's file out"
git -C "$P" show HEAD:TASK.md 2>/dev/null | grep -q 'TASK-009' && ok "commit A: the parallel session's newer card survives (TASK.md from the tree)" || ko "parallel card in A" "$(git -C "$P" show HEAD:TASK.md)"
git -C "$P" cat-file -e HEAD:theirs.txt 2>/dev/null && ko "commit A must not take the other session's staged file" "" || ok "commit A leaves another session's staged file out"
git -C "$P" diff --cached --name-only | grep -qx theirs.txt && ok "the other session's file is still staged" || ko "their staging" "$(git -C "$P" diff --cached --name-only)"
check "the project's pre-commit hook ran" "$(cat "$SBX/hook.log" 2>/dev/null)" "ran"
check "the working tree keeps B's version of the shared file" "$(cat "$P/lib/shared.txt")" "shared B"
git -C "$P" rev-parse --verify -q refs/batch/b1/TASK-001 >/dev/null && ko "A's ref removed after its commit" "" || ok "A's ref removed after its commit"

# ---- commit B
run commit b1 TASK-002 -m "b (TASK-002)" >/dev/null 2>&1; rc=$?
check "commit B exits 0" "$rc" 0
check "commit B holds B's version of the shared file" "$(git -C "$P" show HEAD:lib/shared.txt 2>/dev/null)" "shared B"
check "commit B holds B's fixed file" "$(git -C "$P" show HEAD:lib/b.txt 2>/dev/null)" "b fixed"
git -C "$P" show HEAD:TASK.md 2>/dev/null | grep -q 'TASK-009' && ok "commit B: the parallel session's newer card survives" || ko "parallel card in B" ""
check "after both commits, the batch's files match HEAD" "$(git -C "$P" status --porcelain -- lib TASK.md)" ""
check "two commits, in batch order" "$(git -C "$P" log --format=%s -2 | tr '\n' ';')" "b (TASK-002);a (TASK-001);"

# ---- clean
run clean b1 >/dev/null 2>&1; rc=$?
check "clean exits 0" "$rc" 0
check "no batch refs left" "$(git -C "$P" for-each-ref refs/batch)" ""

# ---- clean refuses while a task is uncommitted; --force discards
echo 'c' > "$P/lib/c.txt"; run snapshot b2 TASK-003 lib/c.txt >/dev/null 2>&1
run clean b2 >/dev/null 2>&1; rc=$?
[[ $rc -ne 0 ]] && ok "clean refuses with an uncommitted task" || ko "clean guard" "rc=$rc"
run clean b2 --force >/dev/null 2>&1
check "clean --force removes them" "$(git -C "$P" for-each-ref refs/batch)" ""

# ---- bad input
run snapshot 'b2/x' TASK-1 lib/c.txt >/dev/null 2>&1; [[ $? -ne 0 ]] && ok "a batch id with a slash is refused" || ko "id check" ""
run snapshot b3 TASK-4 lib/nowhere.txt >/dev/null 2>&1; [[ $? -ne 0 ]] && ok "a file in neither the tree nor the base is refused" || ko "missing file" ""

# ================= the review's findings (TASK-169): each case named for the failure it pins
P="$SBX/p2"; mkdir -p "$P/lib" "$P/app/[id]" "$P/app/i" "$P/eng" "$P/packages/foo"
( cd "$P" && git init -q && echo base > lib/x && echo h > lib/h && echo base > app/i/page.tsx \
  && echo t > eng/TASK.md && echo c > packages/foo/TASK.md && echo c > CHANGELOG.md && echo o > other.txt && echo v1 > AGENTS.md \
  && ln -s target lib/link && git add -A && git commit -qm base )

# A hook that stages a file of its own (the payload's re-emits AGENTS.md): the real index must not keep the old copy.
mkdir -p "$P/hooks"; printf '#!/bin/sh\necho v2 > AGENTS.md\ngit add AGENTS.md\n' > "$P/hooks/pre-commit"; chmod +x "$P/hooks/pre-commit"
git -C "$P" config core.hooksPath hooks
echo t1 > "$P/lib/x"; run snapshot h1 T1 lib/x >/dev/null 2>&1; run commit h1 T1 -m t1 >/dev/null 2>&1
check "a file the hook staged is committed and not left as a staged revert" "$(git -C "$P" status --porcelain -- AGENTS.md)" ""
git -C "$P" config --unset core.hooksPath; run clean h1 >/dev/null 2>&1

# A directory is not a file: refused, so the order guard always compares files.
run snapshot d1 T1 lib >/dev/null 2>&1; [[ $? -ne 0 ]] && ok "a directory is refused at snapshot" || ko "directory" ""
run clean d1 --force >/dev/null 2>&1

# Another session commits to the task's file after the snapshot: committing would revert it, so refuse.
echo mine > "$P/lib/h"; run snapshot m1 T1 lib/h >/dev/null 2>&1
( cd "$P" && echo theirs > lib/h && git commit -qm theirs -- lib/h && echo mine > lib/h )   # another session's commit
H=$(git -C "$P" rev-parse HEAD)
run commit m1 T1 -m t1 >/dev/null 2>&1; rc=$?
[[ $rc -ne 0 ]] && ok "a file another session committed since the snapshot is refused" || ko "moved HEAD" "rc=$rc"
check "…and nothing was committed" "$(git -C "$P" rev-parse HEAD)" "$H"
run clean m1 --force >/dev/null 2>&1; git -C "$P" checkout -q -- lib/h

# A symlink whose target does not exist is a file to commit, not a deletion.
ln -sfn missing "$P/lib/link"; run snapshot s1 T1 lib/link >/dev/null 2>&1; run commit s1 T1 -m link >/dev/null 2>&1
check "a dangling symlink is committed as a link" "$(git -C "$P" ls-tree HEAD lib/link | awk '{print $1}')" "120000"
run clean s1 >/dev/null 2>&1

# Glob characters are literal: app/[id] must not reach app/i, nor unstage another session's app/i.
echo id > "$P/app/[id]/page.tsx"; echo staged-by-them > "$P/app/i/page.tsx"; git -C "$P" add app/i/page.tsx
run snapshot g1 T1 'app/[id]/page.tsx' >/dev/null 2>&1
check "a path with [ ] snapshots only itself" "$(git -C "$P" show refs/batch/g1/T1:app/i/page.tsx 2>/dev/null)" "base"
run commit g1 T1 -m glob >/dev/null 2>&1
git -C "$P" diff --cached --name-only | grep -qx 'app/i/page.tsx' && ok "another session's staged app/i is still staged" || ko "glob unstaged theirs" "$(git -C "$P" diff --cached --name-only)"
git -C "$P" reset -q; git -C "$P" checkout -q -- app/i/page.tsx; run clean g1 >/dev/null 2>&1

# Shared docs are the workflow's own, at the root or one folder down: eng/TASK.md is, packages/foo/TASK.md is not.
echo a > "$P/eng/TASK.md"; echo a > "$P/packages/foo/TASK.md"; echo a > "$P/other.txt"
run snapshot o1 A eng/TASK.md packages/foo/TASK.md >/dev/null 2>&1
echo b > "$P/eng/TASK.md"; echo b > "$P/packages/foo/TASK.md"
run snapshot o1 B eng/TASK.md packages/foo/TASK.md >/dev/null 2>&1
run commit o1 B -m b >/dev/null 2>&1; [[ $? -ne 0 ]] && ok "a TASK.md two folders down is a task file: order holds" || ko "nested TASK.md treated as shared" ""
run clean o1 --force >/dev/null 2>&1
# A root CHANGELOG.md is a product's own by default; --shared makes it the master's ledger.
echo a > "$P/CHANGELOG.md"; run snapshot o3 A CHANGELOG.md >/dev/null 2>&1
echo b > "$P/CHANGELOG.md"; run snapshot o3 B CHANGELOG.md >/dev/null 2>&1
run commit o3 B -m b >/dev/null 2>&1; [[ $? -ne 0 ]] && ok "by default a root CHANGELOG.md is a task file" || ko "CHANGELOG.md shared by default" ""
bash "$B" --project "$P" --shared CHANGELOG.md commit o3 B -m b >/dev/null 2>&1; rc=$?
check "--shared CHANGELOG.md lets tasks sharing only it commit out of order" "$rc" 0
check "…taking it from the working tree" "$(git -C "$P" show HEAD:CHANGELOG.md 2>/dev/null)" "b"
run clean o3 --force >/dev/null 2>&1; git -C "$P" checkout -q -- . 2>/dev/null
echo c > "$P/eng/TASK.md"; run snapshot o2 A eng/TASK.md lib/x >/dev/null 2>&1
echo d > "$P/eng/TASK.md"; echo o2 > "$P/other.txt"; run snapshot o2 B eng/TASK.md other.txt >/dev/null 2>&1
run commit o2 B -m b >/dev/null 2>&1; rc=$?
check "tasks sharing only a shared doc may commit out of order" "$rc" 0
run clean o2 --force >/dev/null 2>&1; git -C "$P" checkout -q -- . 2>/dev/null

# A file another session added to HEAD after the batch began can be deleted by a task.
echo n0 > "$P/other.txt"; run snapshot n1 T0 other.txt >/dev/null 2>&1   # the batch begins before lib/new exists
( cd "$P" && echo n > lib/new && git add lib/new && git commit -qm new )  # another session
rm "$P/lib/new"; run snapshot n1 T1 lib/new >/dev/null 2>&1; rc=$?
check "deleting a file committed after the batch began is snapshotted" "$rc" 0
run clean n1 --force >/dev/null 2>&1; git -C "$P" checkout -q -- lib/new 2>/dev/null

# Ids that collide with the batch's own refs, or that git rejects, are refused up front.
for id in tip base x.lock 'x.'; do run snapshot i1 "$id" other.txt >/dev/null 2>&1; [[ $? -eq 2 ]] && ok "task id '$id' is refused" || ko "task id '$id'" ""; done
run clean i1 --force >/dev/null 2>&1

# ================= TASK-184: a path is classified by git's objects, never by parsing text
P="$SBX/p3"; mkdir -p "$P/old"
( cd "$P" && git init -q && echo c > 'café.txt' && echo o > old/x && echo m > mode.sh && echo k > keep.txt && git add -A && git commit -qm base )

# A deleted name git quotes (non-ASCII) is recorded as deleted, and the commit removes it.
rm "$P/café.txt"; run snapshot q1 T1 'café.txt' >/dev/null 2>&1
git -C "$P" cat-file -e 'refs/batch/q1/T1:café.txt' 2>/dev/null && ko "café.txt deletion recorded in the snapshot" "still there" || ok "a deleted non-ASCII name is recorded as deleted"
run commit q1 T1 -m del >/dev/null 2>&1; rc=$?
check "…and its commit removes it" "$rc/$(git -C "$P" cat-file -e 'HEAD:café.txt' 2>/dev/null && echo kept || echo gone)" "0/gone"
run clean q1 >/dev/null 2>&1

# A deleted name that looks like an index stage (1:bar) is still a path.
( cd "$P" && echo s > '1:bar' && git add -- '1:bar' && git commit -qm stage-like )
rm "$P/1:bar"; run snapshot q6 T1 '1:bar' >/dev/null 2>&1
git -C "$P" cat-file -e 'refs/batch/q6/T1:1:bar' 2>/dev/null && ko "1:bar deletion recorded" "still there" || ok "a deleted name like 1:bar is recorded as deleted"
run clean q6 --force >/dev/null 2>&1; git -C "$P" checkout -q -- '1:bar'

# A deleted directory is a directory: refused at snapshot, never a crash at commit.
rm -r "$P/old"; run snapshot q2 T1 old >/dev/null 2>&1; rc=$?
check "a deleted directory is refused at snapshot" "$rc" 2
run clean q2 --force >/dev/null 2>&1; git -C "$P" checkout -q -- old

# Another session's mode-only commit after the snapshot is not reverted.
echo m2 > "$P/mode.sh"; run snapshot q3 T1 mode.sh >/dev/null 2>&1
( cd "$P" && git update-index --cacheinfo "100755,$(git rev-parse HEAD:mode.sh),mode.sh" && git commit -qm chmod )   # another session: mode only, same blob
H=$(git -C "$P" rev-parse HEAD)
out=$(run commit q3 T1 -m t1 2>&1); rc=$?
[[ $rc -ne 0 && "$(git -C "$P" rev-parse HEAD)" == "$H" ]] && ok "another session's mode-only commit is refused, not reverted" || ko "mode revert" "rc=$rc"
printf '%s\n' "$out" | grep -q 'hook' && ok "the refusal names a rewriting hook as a possible cause" || ko "refusal message" "$out"
run clean q3 --force >/dev/null 2>&1

# Ids are compared without case: Tip and BASE collide with the batch's refs on a case-insensitive filesystem.
for id in Tip BASE; do run snapshot q4 "$id" keep.txt >/dev/null 2>&1; [[ $? -eq 2 ]] && ok "task id '$id' is refused" || ko "task id '$id'" ""; done
run clean q4 --force >/dev/null 2>&1

# A real-index reset that fails is reported with the command to run, never silent.
echo k2 > "$P/keep.txt"; run snapshot q5 T1 keep.txt >/dev/null 2>&1
: > "$P/.git/index.lock"
out=$(run commit q5 T1 -m t1 2>&1); rc=$?
rm -f "$P/.git/index.lock"
[[ $rc -eq 0 ]] && printf '%s\n' "$out" | grep -q 'reset -q -- keep.txt' && ok "a failed index reset prints the reset to run" || ko "silent reset" "rc=$rc $out"
err=$(printf '%s\n' "$out" >/dev/null; echo k3 > "$P/keep.txt"; run snapshot q7 T1 keep.txt >/dev/null 2>&1; : > "$P/.git/index.lock"; run commit q7 T1 -m t1 2>&1 >/dev/null; rm -f "$P/.git/index.lock")
printf '%s\n' "$err" | grep -q 'GIT_LITERAL_PATHSPECS=1 git -C .* reset' && ok "the printed reset is literal, from the project root, on stderr" || ko "reset hint" "$err"
run clean q7 >/dev/null 2>&1
run clean q5 >/dev/null 2>&1

# ================= TASK-227: a batch resumed after its session ended
# Two members snapshotted; the third was half-built when the session died, its partial edits left
# in the tree. A new session finishes it and snapshots on top: the chain carries on unbroken.
P="$SBX/p4"; mkdir -p "$P"
( cd "$P" && git init -q && echo v0 > s.txt && echo k > keep.txt && git add -A && git commit -qm base )
R0=$(git -C "$P" rev-parse HEAD)
echo v1 > "$P/s.txt"; echo one > "$P/one.txt"; run snapshot r1 T1 s.txt one.txt >/dev/null 2>&1
echo v2 > "$P/s.txt"; echo two > "$P/two.txt"; run snapshot r1 T2 s.txt two.txt >/dev/null 2>&1
echo 'v3 half' > "$P/s.txt"; echo 'three half' > "$P/three.txt"   # the session ends here, no snapshot
check "resume: the interrupted member's partial edit is still in the tree" "$(cat "$P/s.txt")" "v3 half"
echo v3 > "$P/s.txt"; echo three > "$P/three.txt"                     # the resumed member finishes it
run snapshot r1 T3 s.txt three.txt >/dev/null 2>&1; rc=$?
check "resume: the interrupted member snapshots on top of the chain" "$rc" 0
check "resume: its parent is the last snapshot before the end" "$(git -C "$P" rev-parse refs/batch/r1/T3^)" "$(git -C "$P" rev-parse refs/batch/r1/T2)"
check "resume: list shows all three in order" "$(run list r1 2>/dev/null | cut -f1,2 | tr '\t\n' ' ;')" "T1 pending;T2 pending;T3 pending;"
: > "$SBX/open.log"; run diff r1 T3 >/dev/null 2>&1
grep -q -- "--base|$(git -C "$P" rev-parse refs/batch/r1/T2)" "$SBX/open.log" && ok "resume: diff T3 opens against T2's snapshot" || ko "resume diff" "$(cat "$SBX/open.log")"
for t in T1 T2 T3; do run commit r1 "$t" -m "$t" >/dev/null 2>&1 || ko "resume: commit $t" "rc=$?"; done
check "resume: three commits, in batch order" "$(git -C "$P" log --format=%s "$R0..HEAD" | tr '\n' ';')" "T3;T2;T1;"
check "resume: T2's commit holds T2's version" "$(git -C "$P" show HEAD~1:s.txt 2>/dev/null)" "v2"
check "resume: T3's commit holds the finished work, not the partial" "$(git -C "$P" show HEAD:three.txt 2>/dev/null)" "three"
run clean r1 >/dev/null 2>&1

echo "batch.test.sh: $pass passed, $fail failed"
[[ $fail -eq 0 ]]
