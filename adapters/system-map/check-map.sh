#!/usr/bin/env bash
# check-map.sh — does SYSTEM_MAP.md still cover the code? (TASK-147) Contract: README.md beside this file.
#
#   bash adapters/system-map/check-map.sh [--map SYSTEM_MAP.md] [--stack STACK.md] [--side <side>]
#   bash adapters/system-map/check-map.sh --docs --side <side>
#   bash adapters/system-map/check-map.sh --components   # the parsed table, for structure-check.mjs
#
# Run from the repo root. Reads only tracked files (git ls-files) and the two docs; writes nothing.
# It reports, the agent decides: what a component is and where an unclaimed file belongs stay
# judgement (the system structure gate). Exit 1 on a finding, 0 when clean.
set -uo pipefail

MAP=SYSTEM_MAP.md; STACK=STACK.md; SIDE=""; DOCS=0; COMPONENTS=0
while [ $# -gt 0 ]; do
  case "$1" in
    --map)   MAP=$2; shift 2 ;;
    --stack) STACK=$2; shift 2 ;;
    --side)  SIDE=$2; shift 2 ;;
    --docs)  DOCS=1; shift ;;
    --components) COMPONENTS=1; shift ;;
    -h|--help) sed -n '2,9p' "$0"; exit 0 ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done
# --components reads only the map; everything else reads tracked files.
[ "$COMPONENTS" -eq 1 ] || git rev-parse --show-toplevel >/dev/null 2>&1 || { echo "not inside a git repo" >&2; exit 2; }

# The backticked tokens in a string, one per line.
ticks() { grep -o '`[^`]*`' <<<"$1" | tr -d '`'; }
# A table cell, trimmed.
trim() { sed -E 's/^[[:space:]]+//; s/[[:space:]]+$//' <<<"$1"; }

# ---------------------------------------------------------------- --docs: stale paths in persona docs
# The yes/no half of persona review's "paths that are stale": a backticked path in the side's
# CLAUDE.md or ARCHITECT.md that exists neither from the side's folder nor from the root.
# Only a token shaped like a repository path is checked (TASK-159): one that starts at a known
# root (a doc home or a declared code path in STACK.md), or a folder plus a file extension.
# Excluding noise shape by shape still left ~80% false reports (import paths, a/b phrases,
# convention names), and a check that is mostly wrong gets skipped. A bare name is never a path.
# A path cited on purpose as gone is written `path` (removed …) and skipped.
if [ "$DOCS" -eq 1 ]; then
  [ -n "$SIDE" ] || { echo "--docs needs --side <side>" >&2; exit 2; }
  dir=${SIDE%/}; found=0
  tracked=$(git ls-files)
  # Known roots: every side's doc home and declared code paths, plus each folder with a CLAUDE.md.
  roots=$( { [ -f "$STACK" ] && awk '/^## Code paths/{f=1; next} f && /^## /{exit} f && /^\|/{print}' "$STACK" | tail -n +3 \
             | grep -v 'e\.g\.' | awk -F'|' '{print $3 "|" $4}' | grep -o '`[^`]*`' | tr -d '`'
           for d in */; do [ -f "$d/CLAUDE.md" ] && printf '%s\n' "$d"; done; } | sed -E 's#^\./##; s#/+$##' | grep . | sort -u)
  # at_root <path> [<skip>]: under a known root other than <skip>. From the side's folder the doc
  # home itself is skipped, or every relative token (next/navigation) would start at a root.
  at_root() { local r; while IFS= read -r r; do [ -n "$r" ] && [ "$r" != "${2:-}" ] || continue; case "$1" in "$r"|"$r"/*) return 0 ;; esac; done <<<"$roots"; return 1; }
  # Does some tracked file equal the path, end with it, or sit under it as a folder? A doc often
  # writes a path relative to a deeper folder (an app's src/), so only a name nothing matches is stale.
  in_repo() { awk -v p="$1" '$0 == p || substr($0, length($0) - length(p)) == "/" p || index($0, p "/") == 1 || index($0, "/" p "/") { hit = 1; exit } END { exit !hit }' <<<"$tracked"; }
  for doc in "$dir/CLAUDE.md" "$dir/ARCHITECT.md"; do
    [ -f "$doc" ] || continue
    n=0
    while IFS= read -r line || [ -n "$line" ]; do
      n=$((n+1))
      while IFS= read -r tok; do
        [ -n "$tok" ] || continue
        # Not paths: placeholders, globs, URLs, commands, flags, package names (@scope/x), URL routes (/x),
        # emails, templated strings (${x}, {x}).
        case "$tok" in *'{'*|*'}'*|*'$'*|*'@'*|*'<'*|*'*'*|*'://'*|*' '*|*','*|*'+'*|*'='*|-*|/*) continue ;; esac
        p=${tok%%#*}; p=$(sed -E 's/:[0-9]+(-[0-9]+)?$//; s#^\./##' <<<"$p"); p=${p%/}
        # Path-shaped: a slash and no all-digit part (total/2), and either a known root (from the
        # root or from this side's folder) or a last part with a file extension.
        [[ "$p" == */* ]] || continue
        [[ "/$p/" =~ /[0-9]+/ ]] && continue
        at_root "$p" || at_root "$dir/$p" "$dir" || [[ "${p##*/}" =~ ^[^.].*\.[A-Za-z0-9]+$ ]] || continue
        [ -e "$dir/$p" ] || [ -e "$p" ] || in_repo "$p" && continue
        git check-ignore -q -- "$p" 2>/dev/null && continue
        git check-ignore -q -- "$dir/$p" 2>/dev/null && continue
        echo "STALE        $doc:$n  \`$tok\` — no such path from $dir/, the root, or as the end of a tracked path"; found=1
      done < <(ticks "$(sed -E 's/`[^`]*`[[:space:]]*\([Rr]emoved//g' <<<"$line")")
    done < "$doc"
  done
  [ "$found" -eq 0 ] && echo "✔ every path in $dir/CLAUDE.md and $dir/ARCHITECT.md exists"
  exit "$found"
fi

# ---------------------------------------------------------------- the map
[ -f "$MAP" ] || { echo "no $MAP — nothing to check" >&2; exit 2; }
# The Components table: the first table after "## Components".
table=$(awk '/^## Components/{f=1; next} f && /^## /{exit} f && /^\|/{print}' "$MAP")
header=$(head -n1 <<<"$table")
col() {  # <header name> → 1-based field index in a "|"-split row, or empty
  awk -F'|' -v want="$1" '{ for (i = 2; i < NF; i++) { h = $i; gsub(/^[ \t]+|[ \t]+$/, "", h); if (tolower(h) == tolower(want)) { print i; exit } } }' <<<"$header"
}
cC=$(col Component); cP=$(col Paths); cD=$(col "Depends on")
if [ -z "$cP" ]; then
  echo "$MAP's Components table has no Paths column, so there is nothing to check yet."
  echo "Add one: | Component | Responsibility | Paths | Depends on |, each row listing the globs it owns"
  echo "(e.g. \`backend/src/orders/**\`), then **Not on the map:** for what the map leaves out on purpose."
  exit 0
fi
rows=$(tail -n +3 <<<"$table" | grep -v '_<' || true)
field() { awk -F'|' -v i="$2" '{print $i}' <<<"$1"; }
plain() { trim "$(sed -E 's/[`*_]//g' <<<"$1")"; }

names=(); globs_of=()
while IFS= read -r row; do
  [ -n "$row" ] || continue
  names+=("$(plain "$(field "$row" "$cC")")")
  globs_of+=("$(ticks "$(field "$row" "$cP")" | tr '\n' '\t')")
done <<<"$rows"
outside=$(grep -m1 '^\*\*Outside services:\*\*' "$MAP" | sed -E 's/^\*\*Outside services:\*\*//' | tr ',' '\n' | while IFS= read -r x; do plain "$(sed -E 's/\.$//' <<<"$x")"; done)
skip_globs=$(ticks "$(grep -m1 '^\*\*Not on the map:\*\*' "$MAP" || true)")

# --components: the table as parsed here, so no second parser of the map exists (principle 5).
# One line per component: C <tab> name <tab> each glob <tab> | <tab> each Depends on name;
# one per outside service: O <tab> name; one per Not on the map glob: N <tab> glob.
if [ "$COMPONENTS" -eq 1 ]; then
  i=0
  while IFS= read -r row; do
    [ -n "$row" ] || continue
    line="C"$'\t'"${names[$i]}"$'\t'"${globs_of[$i]}|"
    if [ -n "$cD" ]; then
      while IFS= read -r dep; do
        dep=$(plain "$dep"); [ -n "$dep" ] || continue
        [[ "$dep" =~ ^(—|-|[Nn]one)$ ]] && continue
        line+=$'\t'"$dep"
      done < <(field "$row" "$cD" | tr ',' '\n')
    fi
    printf '%s\n' "$line"; i=$((i+1))
  done <<<"$rows"
  while IFS= read -r o; do [ -n "$o" ] && printf 'O\t%s\n' "$o"; done <<<"$outside"
  while IFS= read -r g; do [ -n "$g" ] && printf 'N\t%s\n' "$g"; done <<<"$skip_globs"
  exit 0
fi

# ---------------------------------------------------------------- scope: the declared code paths
scope=()
if [ -f "$STACK" ]; then
  while IFS= read -r row; do
    side=$(plain "$(field "$row" 2)"); home=$(ticks "$(field "$row" 3)" | head -n1)
    if [ -n "$SIDE" ]; then
      s=${SIDE%/}; lc() { tr '[:upper:]' '[:lower:]' <<<"$1"; }
      [ "$(lc "$side")" = "$(lc "$s")" ] || [ "${home%/}" = "$s" ] || continue
    fi
    cell=$(field "$row" 4); grep -q 'e\.g\.' <<<"$cell" && continue
    while IFS= read -r p; do [ -n "$p" ] && scope+=("$p"); done < <(ticks "$cell")
  done < <(awk '/^## Code paths/{f=1; next} f && /^## /{exit} f && /^\|/{print}' "$STACK" | tail -n +3)
fi
if [ "${#scope[@]}" -eq 0 ]; then
  echo "note: no filled Code paths row${SIDE:+ for $SIDE} in $STACK — checking every tracked file"
  scope=(.)
fi

# ---------------------------------------------------------------- coverage
found=0
spec() { sed -E 's/[*?[].*$//' <<<"$1" | wc -c | tr -d ' '; }   # a glob's literal prefix: the longer, the more specific
claims=""   # one line per (file, glob): <file> TAB <specificity> TAB <component>
for i in "${!names[@]}"; do
  matched=0
  while IFS= read -r g; do
    [ -n "$g" ] || continue
    s=$(spec "$g")
    files=$(git ls-files -- ":(glob)$g")
    [ -n "$files" ] && { matched=1; claims+=$(awk -v s="$s" -v c="${names[$i]}" '{ print $0 "\t" s "\t" c }' <<<"$files")$'\n'; }
  done < <(tr '\t' '\n' <<<"${globs_of[$i]}")
  if [ "$matched" -eq 0 ]; then
    echo "GONE         ${names[$i]} — no tracked file matches ${globs_of[$i]//$'\t'/, }"; found=1
  fi
done
# Each file goes to its most specific glob; components tied at that level are a true overlap.
owners=$(printf '%s' "$claims" | awk -F'\t' 'NF == 3 {
    if (!($1 in best) || $2 > best[$1]) { best[$1] = $2; who[$1] = $3; tie[$1] = "" }
    else if ($2 == best[$1] && index(", " who[$1] tie[$1] ",", ", " $3 ",") == 0) { tie[$1] = tie[$1] ", " $3 }
  } END { for (f in best) print f "\t" who[f] tie[f] "\t" (tie[f] != "") }')
while IFS=$'\t' read -r f who t; do
  [ "$t" = 1 ] && { echo "OVERLAP      $f — claimed equally by $who"; found=1; }
done <<<"$owners"

skip=(); while IFS= read -r g; do [ -n "$g" ] && skip+=(":(exclude,glob)$g"); done <<<"$skip_globs"
unclaimed=$(git ls-files -- "${scope[@]}" "${skip[@]}" | awk -F'\t' 'NR == FNR { owned[$1] = 1; next } !($0 in owned)' <(printf '%s\n' "$owners") -)
if [ -n "$unclaimed" ]; then
  found=1
  # Grouped by folder; a file at the repo root has no folder, so it is named as itself.
  while read -r count d; do
    case "$d" in
      */) echo "UNCLAIMED    $d — $count files no component claims" ;;
      *)  echo "UNCLAIMED    $d — a file at the root no component claims" ;;
    esac
  done < <(sed -E 's#/[^/]*$#/#' <<<"$unclaimed" | sort | uniq -c | sort -rn)
fi

# ---------------------------------------------------------------- Depends on
if [ -n "$cD" ]; then
  while IFS= read -r row; do
    [ -n "$row" ] || continue
    who=$(plain "$(field "$row" "$cC")")
    while IFS= read -r dep; do
      dep=$(plain "$dep"); [ -n "$dep" ] || continue
      [[ "$dep" =~ ^(—|-|[Nn]one)$ ]] && continue   # an empty cell
      known=0
      for n in "${names[@]}"; do [ "$n" = "$dep" ] && known=1; done
      grep -qxF -- "$dep" <<<"$outside" && known=1
      [ "$known" -eq 1 ] || { echo "UNKNOWN DEP  $who depends on \"$dep\" — no component or outside service of that name"; found=1; }
    done < <(field "$row" "$cD" | tr ',' '\n')
  done <<<"$rows"
fi

[ "$found" -eq 0 ] && echo "✔ $MAP covers the code${SIDE:+ in $SIDE}'s declared paths"
exit "$found"
