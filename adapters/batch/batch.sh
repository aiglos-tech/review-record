#!/usr/bin/env bash
# batch.sh — keep one commit per task when a batch of tasks is built before any is approved.
#
# In a batch, task A is still uncommitted when task B starts, and B may edit a file A edited.
# Each task's end is saved as a snapshot; at *approve* each task's commit is built from its own
# snapshot, in batch order. The user still reviews and approves; this script only does the git.
#
# Usage:
#   batch.sh [--project <dir>] [--diff-open <path>] <command> …
#
#   snapshot <batch> <task> <file>…   save this task's declared files as they are now
#   list     <batch>                  the batch's tasks in order: pending or committed
#   diff     <batch> <task>           open this task's own diffs (previous snapshot → this one)
#   diff     <batch> all              open every file the batch changed, against its base
#   commit   <batch> <task> -m <msg>  one commit: task files from its snapshot, shared docs from the tree
#   clean    <batch> [--force]        remove the batch's refs (--force: also uncommitted ones)
#
#   --project    the checkout (default: the git top level of the current directory)
#   --diff-open  the diff opener (default: <project>/adapters/diff-open/diff-open.sh, or
#                $BATCH_DIFF_OPEN). Its own settings (DIFF_OPENER, DIFF_EDITOR_BIN) apply.
#   --shared <name>  one more shared doc name (repeatable); the master adds CHANGELOG.md this way
#
# WHERE A SNAPSHOT LIVES: a commit object under refs/batch/<batch>/<task>, never a branch,
# never pushed by default. A snapshot no ref holds is deleted by `git gc`. Each snapshot's
# parent is the batch's previous one (the first one's is HEAD at that moment, kept as
# refs/batch/<batch>/base), so the order is the chain, and a task's diff is exactly its own files.
# Re-snapshotting the latest task replaces it (a fix after the review); an earlier task cannot
# be re-snapshotted, because a later one was built on it.
#
# SHARED DOCS ARE NEVER TAKEN FROM A SNAPSHOT. Another session may have added cards since, and
# restoring an old copy would erase them without a word. They are committed whole from the
# working tree, as at any approve. SHARED_DOCS below is the one list, matched by file name at the
# project root or one folder down (a doc home): a product's packages/x/CHANGELOG.md is a task file.
#
# THE COMMIT runs `git commit` itself, with a private index built from HEAD plus this task's files,
# so the project's hooks run as on any commit, and nothing another session staged is taken.
# A task may be committed before an earlier one only when they share no file (shared docs aside).
# Nothing here commits on its own: `commit` runs when the agent carries out the user's *approve*.
set -euo pipefail
# Bash 3.2 (macOS's default) is enough: no mapfile, no ${x,,}, no associative arrays.

SHARED_DOCS="TASK.md TASK_ARCHIVE.md SESSION_LOG.md INTERFACE.md INTERFACE_ARCHIVE.md WORKFLOW_CHANGELOG.md"

die() { echo "batch: $*" >&2; exit 2; }
PROJECT=""; OPENER="${BATCH_DIFF_OPEN:-}"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --project)   [[ $# -ge 2 ]] || die "--project needs a directory"; PROJECT="$2"; shift 2 ;;
    --diff-open) [[ $# -ge 2 ]] || die "--diff-open needs a path"; OPENER="$2"; shift 2 ;;
    --shared)    [[ $# -ge 2 && "$2" != */* ]] || die "--shared needs a file name"; SHARED_DOCS="$SHARED_DOCS $2"; shift 2 ;;
    -h|--help)   sed -n '2,37p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 0 ;;
    -*)          die "unknown option: $1" ;;
    *)           break ;;
  esac
done
[[ $# -ge 2 ]] || die "usage: batch.sh <snapshot|list|diff|commit|clean> <batch> …  (--help)"
CMD="$1"; BATCH="$2"; shift 2

if [[ -z "$PROJECT" ]]; then
  PROJECT="$(git rev-parse --show-toplevel 2>/dev/null)" || die "not inside a git checkout — pass --project"
fi
PROJECT="$(cd "$PROJECT" 2>/dev/null && pwd -P)" || die "project not found: $PROJECT"
OPENER="${OPENER:-$PROJECT/adapters/diff-open/diff-open.sh}"
g() { git -C "$PROJECT" "$@"; }
# Paths are literal for the script's own calls: app/[id]/page.tsx must never match app/i/page.tsx.
# Not for `git commit`, whose hooks may use pathspec globs of their own.
gl() { GIT_LITERAL_PATHSPECS=1 git -C "$PROJECT" "$@"; }

# Letters, digits, '.', '_', '-'; never one of the batch's own ref names, nor a name git refuses.
# Compared without case: on a case-insensitive filesystem refs/batch/b/Tip is the file refs/batch/b/tip.
valid_id() { local l; l="$(printf '%s' "$1" | tr 'A-Z' 'a-z')"; [[ "$1" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ && "$1" != *..* && "$1" != *. && "$l" != *.lock && "$l" != base && "$l" != tip ]]; }
valid_id "$BATCH" || die "batch id must be letters, digits, '.', '_' or '-': $BATCH"
R="refs/batch/$BATCH"
ref_ok() { g rev-parse --verify -q "$1^{commit}" >/dev/null; }
is_shared() {
  local b; b="$(basename "$1")"
  [[ "$1" != */*/* ]] || return 1
  for s in $SHARED_DOCS; do [[ "$b" == "$s" ]] && return 0; done; return 1
}
exists() { [[ -e "$PROJECT/$1" || -L "$PROJECT/$1" ]]; }   # a dangling symlink is still a file
# A path is classified by git's own objects, never by parsing listings (git quotes odd names in them).
type_at() { g cat-file -t "$1:$2" 2>/dev/null || echo none; }            # blob, tree, commit or none
entry_at() { local e; e="$(gl ls-tree "$1" -- "$2" | awk '{print $1" "$3}')"; echo "${e:--}"; }   # mode and object, or -
task_of() { g log -1 --format=%s "$1" | sed -n 's/^batch [^ ]* //p'; }
files_of() { g log -1 --format=%b "$1" | sed -n '/^files:$/,$p' | sed '1d;/^$/d'; }
# The chain's snapshots, oldest first: the commits after base up to the tip.
chain() { ref_ok "$R/tip" || return 0; g rev-list --reverse "$R/base..$R/tip"; }

check_path() {
  local f="$1"
  [[ -n "$f" && "$f" != /* ]] || die "paths are relative to the project root: '$f'"
  case "/$f/" in */../*|*/./*) die "'.' and '..' path segments are not allowed: $f" ;; esac
  [[ "$f" != */ && ! ( -d "$PROJECT/$f" && ! -L "$PROJECT/$f" ) ]] || die "name files, not a directory: $f"
}

# A private index, so nothing another session staged is read or changed.
TMPIDX=""
new_index() { TMPIDX="$(mktemp "${TMPDIR:-/tmp}/batch-index.XXXXXX")"; rm -f "$TMPIDX"; trap 'rm -f "$TMPIDX"' EXIT; GIT_INDEX_FILE="$TMPIDX" g read-tree "$1"; }
gi() { GIT_INDEX_FILE="$TMPIDX" gl "$@"; }

case "$CMD" in
snapshot)
  [[ $# -ge 2 ]] || die "snapshot <batch> <task> <file>…"
  TASK="$1"; shift; valid_id "$TASK" || die "task id must be letters, digits, '.', '_' or '-': $TASK"
  for f in "$@"; do check_path "$f"; done
  ref_ok "$R/base" || g update-ref "$R/base" "$(g rev-parse HEAD)"
  parent="$(g rev-parse "$R/base")"
  if ref_ok "$R/tip"; then
    parent="$(g rev-parse "$R/tip")"
    if [[ "$(task_of "$R/tip")" == "$TASK" ]]; then parent="$(g rev-parse "$R/tip^")"
    elif ref_ok "$R/$TASK"; then die "$TASK is not the batch's latest task — a later task was built on it; snapshot that one instead"
    fi
  elif ref_ok "$R/$TASK"; then die "$TASK already has a snapshot outside the chain — run clean first"
  fi
  new_index "$parent"
  for f in "$@"; do
    if exists "$f"; then gi add -A -- "$f" || die "cannot snapshot $f (ignored?)"; continue; fi
    # Gone from the working tree: a deletion, if git knew it as a file.
    [[ "$(type_at "$parent" "$f")" != tree && "$(type_at HEAD "$f")" != tree ]] || die "name files, not a directory: $f"
    # ":0:<path>": an explicit stage, so a name like 1:bar is read as a path, not as stage 1 of bar.
    if GIT_INDEX_FILE="$TMPIDX" g rev-parse -q --verify ":0:$f" >/dev/null 2>&1; then gi rm -q --cached -- "$f"
    elif [[ "$(type_at HEAD "$f")" != none ]]; then :   # committed by another session since the batch began; the commit removes it
    else die "$f is in neither the working tree, the batch so far nor HEAD"
    fi
  done
  tree="$(gi write-tree)"
  snap="$(printf 'batch %s %s\n\nfiles:\n%s\n' "$BATCH" "$TASK" "$(printf '%s\n' "$@")" | g commit-tree "$tree" -p "$parent")"
  g update-ref "$R/$TASK" "$snap"; g update-ref "$R/tip" "$snap"
  echo "snapshot: $TASK → $R/$TASK ($(printf '%s\n' "$@" | wc -l | tr -d ' ') file(s))"
  ;;

list)
  for c in $(chain); do
    t="$(task_of "$c")"
    if [[ "$(g rev-parse -q --verify "$R/$t" 2>/dev/null)" == "$c" ]]; then s=pending; else s=committed; fi
    printf '%s\t%s\t%s\n' "$t" "$s" "$(files_of "$c" | tr '\n' ' ')"
  done
  ;;

diff)
  [[ $# -eq 1 ]] || die "diff <batch> <task|all>"
  [[ -f "$OPENER" ]] || die "the diff opener is not at $OPENER — copy adapters/diff-open/ or pass --diff-open"
  if [[ "$1" == all ]]; then
    ref_ok "$R/base" || die "no batch $BATCH"
    files=(); while IFS= read -r l; do files+=("$l"); done < <(for c in $(chain); do files_of "$c"; done | sort -u)
    [[ ${#files[@]} -gt 0 ]] || { echo "nothing in batch $BATCH"; exit 0; }
    exec bash "$OPENER" --project "$PROJECT" --base "$(g rev-parse "$R/base")" -- "${files[@]}"
  fi
  TASK="$1"; ref_ok "$R/$TASK" || die "no pending snapshot for $TASK in batch $BATCH"
  snap="$(g rev-parse "$R/$TASK")"; prev="$(g rev-parse "$snap^")"
  open=()
  while IFS= read -r f; do
    [[ -n "$f" ]] || continue
    # The opener's right side is the working file, so a comment typed there lands in the code.
    # That is only this task's version while no later task has changed the file.
    if [[ -f "$PROJECT/$f" && ! -L "$PROJECT/$f" ]] && g cat-file -e "$snap:$f" 2>/dev/null && [[ "$(g hash-object -- "$PROJECT/$f")" == "$(g rev-parse "$snap:$f")" ]]; then
      open+=("$f")
    elif ! exists "$f" && ! g cat-file -e "$snap:$f" 2>/dev/null; then
      open+=("$f")
    else
      echo "== $f — changed again by a later task; this task's change, as text (diff all opens the file):"
      gl --no-pager diff "$prev" "$snap" -- "$f" || true
    fi
  done < <(files_of "$snap")
  [[ ${#open[@]} -gt 0 ]] || exit 0
  exec bash "$OPENER" --project "$PROJECT" --base "$prev" -- "${open[@]}"
  ;;

commit)
  [[ $# -eq 3 && "$2" == -m && -n "$3" ]] || die "commit <batch> <task> -m <message>"
  TASK="$1"; MSG="$3"
  ref_ok "$R/$TASK" || die "no pending snapshot for $TASK in batch $BATCH"
  snap="$(g rev-parse "$R/$TASK")"
  files=(); while IFS= read -r l; do files+=("$l"); done < <(files_of "$snap")
  # An earlier task still uncommitted that shares a file must go first: its version is older.
  for c in $(g rev-list "$R/base..$snap^"); do
    t="$(task_of "$c")"
    [[ "$(g rev-parse -q --verify "$R/$t" 2>/dev/null)" == "$c" ]] || continue
    while IFS= read -r f; do
      is_shared "$f" && continue
      for mine in "${files[@]}"; do [[ "$mine" == "$f" ]] && die "commit $t first — it is earlier in the batch and also changes $f"; done
    done < <(files_of "$c")
  done
  # A file another session committed since this snapshot's base would be reverted: refuse.
  prev="$(g rev-parse "$snap^")"
  for f in "${files[@]}"; do
    is_shared "$f" && continue
    [[ "$(entry_at "$snap" "$f")" == "-" && "$(entry_at "$prev" "$f")" == "-" ]] && continue   # deleting what HEAD gained
    [[ "$(entry_at HEAD "$f")" == "$(entry_at "$prev" "$f")" ]] || die "$f changed in HEAD after this batch saw it (another session's commit, or a hook that rewrote an earlier task's commit) — committing $TASK would revert that; merge it by hand"
  done
  new_index HEAD
  for f in "${files[@]}"; do
    if is_shared "$f"; then
      if exists "$f"; then gi add -A -- "$f"; else gi rm -q --cached --ignore-unmatch -- "$f"; fi
    elif g cat-file -e "$snap:$f" 2>/dev/null; then
      gi update-index --add --cacheinfo "$(g ls-tree "$snap" -- "$f" | awk '{print $1","$3}')","$f"
    else
      gi rm -q --cached --ignore-unmatch -- "$f"
    fi
  done
  GIT_INDEX_FILE="$TMPIDX" git -C "$PROJECT" commit -q -m "$MSG"
  # The real index learns the new HEAD for every path this commit holds, a hook's own files
  # included (the payload's re-emits AGENTS.md); everything else in it is left alone.
  changed=()
  if g rev-parse -q --verify HEAD^ >/dev/null; then
    while IFS= read -r -d '' l; do changed+=("$l"); done < <(g diff-tree -r -z --name-only --no-commit-id HEAD^ HEAD)
  fi
  # Never with an empty list: an empty pathspec file resets the whole index, other sessions' staging included.
  if [[ ${#changed[@]} -gt 0 ]] && ! printf '%s\0' "${changed[@]}" | gl reset -q --pathspec-from-file=- --pathspec-file-nul 2>/dev/null; then
    { echo "batch: warning: committed, but the index was not updated (is another git command running?). Until it is, these read as staged reverts. Run:"
      printf '  GIT_LITERAL_PATHSPECS=1 git -C %q reset -q --' "$PROJECT"; printf ' %q' "${changed[@]}"; echo; } >&2
  fi
  g update-ref -d "$R/$TASK"
  echo "committed: $TASK → $(g rev-parse --short HEAD)"
  ;;

clean)
  force=0; [[ "${1:-}" == --force ]] && force=1
  if [[ $force -eq 0 ]]; then
    for c in $(chain); do
      t="$(task_of "$c")"
      [[ "$(g rev-parse -q --verify "$R/$t" 2>/dev/null)" == "$c" ]] && die "$t is not committed yet — commit it, or clean --force to discard its snapshot"
    done
  fi
  g for-each-ref --format='%(refname)' "$R/" | while IFS= read -r ref; do g update-ref -d "$ref"; done
  echo "clean: batch $BATCH removed"
  ;;

*) die "unknown command: $CMD (snapshot, list, diff, commit, clean)" ;;
esac
