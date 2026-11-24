#!/usr/bin/env bash
# structure-check.test.sh — the optional edge check, on a repo the test builds. Never touches a real project.
# Run: bash adapters/system-map/structure-check.test.sh
# The comparison is tested on a hand-written graph.json (--graph), so it needs no Floorplan. The end-to-end
# case runs Floorplan's scanner only when FLOORPLAN_SCRIPTS points at a pinned copy (README → the pin).
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
C="$HERE/structure-check.mjs"
pass=0; fail=0; skip=0
ok(){ echo "PASS $1"; pass=$((pass+1)); }
ko(){ echo "FAIL $1${2:+ — $2}"; fail=$((fail+1)); }
SBX=$(mktemp -d); trap 'rm -rf "$SBX"; [ -n "${SUMMARY:-}" ] || echo "structure-check.test.sh exited before its summary"' EXIT
R="$SBX/r"; mkdir -p "$R/src/web" "$R/src/api" "$R/src/store"
# Tracked files, so Not on the map resolves through git ls-files as in a real project.
for f in src/web/page.ts src/web/raw.ts src/api/ctl.ts src/api/ctl.test.ts src/store/db.ts; do printf '\n' > "$R/$f"; done

cat > "$R/SYSTEM_MAP.md" <<'MD'
## Components

| Component | Responsibility | Paths | Depends on |
|---|---|---|---|
| Web | Client | `src/web/**` | Store, Payments |
| API | Server | `src/api/**` | Store |
| Store | Data | `src/store/**` | — |

**Not on the map:** `**/*.test.ts`
**Outside services:** Payments
MD
git -C "$R" init -q && git -C "$R" add -A && git -C "$R" -c user.email=t@t -c user.name=t commit -qm i

# Floorplan missing: the fallback, exit 0.
out=$(cd "$R" && node "$C" --floorplan "$SBX/nowhere" 2>&1); rc=$?
[ "$rc" -eq 0 ] && grep -qi 'not found' <<<"$out" && grep -qi 'map check' <<<"$out" \
  && ok "Floorplan missing: says so, points at the map check, exits 0" || ko "fallback" "rc=$rc $out"

# The comparison, on a graph as Floorplan's build.mjs writes it (graph@1: files[].p/.n, links[].a/.b/.k/.w).
cat > "$SBX/graph.json" <<'J'
{"schema":"floorplan/graph@1",
 "files":[{"p":"src/web/page.ts","n":"web"},{"p":"src/web/raw.ts","n":"web"},{"p":"src/api/ctl.ts","n":"api"},
          {"p":"src/api/ctl.test.ts","n":"api"},
          {"p":"src/store/db.ts","n":"store"},{"p":"tools/x.ts","n":"unassigned"}],
 "links":[{"a":"f:src/web/page.ts","b":"f:src/api/ctl.ts","k":"http","w":3},
          {"a":"f:src/web/raw.ts","b":"f:src/api/ctl.ts","k":"import","w":1},
          {"a":"f:src/api/ctl.ts","b":"f:src/store/db.ts","k":"import","w":2},
          {"a":"f:tools/x.ts","b":"f:src/store/db.ts","k":"import","w":1},
          {"a":"f:src/api/ctl.test.ts","b":"f:src/web/page.ts","k":"import","w":1},
          {"a":"f:src/store/db.ts","b":"f:src/store/db.ts","k":"import","w":1}]}
J
out=$(cd "$R" && node "$C" --graph "$SBX/graph.json" 2>&1); rc=$?
[ "$rc" -eq 1 ] && ok "a finding exits 1" || ko "exit code" "rc=$rc $out"
grep -q 'UNDECLARED .*Web → API' <<<"$out" && ok "a connection Depends on does not list is reported" || ko "undeclared" "$out"
grep -q 'UNDECLARED .*Web → API.*http 3.*import 1\|UNDECLARED .*Web → API.*import 1.*http 3' <<<"$out" && ok "it is rolled up per component, with kinds and counts" || ko "rollup" "$out"
grep -q 'src/web/page.ts' <<<"$out" && ok "it names an example file" || ko "example file" "$out"
grep -q 'UNUSED .*Web → Store' <<<"$out" && ok "a listed dependency with no connection is reported" || ko "unused" "$out"
grep -q 'API → Store' <<<"$out" && ko "a listed, present dependency was reported" "$out" || ok "a listed dependency that the code has is not reported"
grep -q 'Payments' <<<"$out" && ko "an outside service was reported" "$out" || ok "outside services are not checked (the scanner sees only components)"
grep -q 'API → Web' <<<"$out" && ko "a link from a file under Not on the map was counted" "$out" || ok "links from files under Not on the map are not counted (the map check's exclusion, read from the same line)"
grep -qi 'unassigned' <<<"$out" && ko "an unassigned file's link was reported" "$out" || ok "links from files no component claims are left to the map check"

# Clean: declare Web → API, drop Web → Store.
sed -i 's/| Web | Client | `src\/web\/\*\*` | Store, Payments |/| Web | Client | `src\/web\/**` | API, Payments |/' "$R/SYSTEM_MAP.md"
out=$(cd "$R" && node "$C" --graph "$SBX/graph.json" 2>&1); rc=$?
[ "$rc" -eq 0 ] && ok "a map whose Depends on matches the code exits 0" || ko "clean" "rc=$rc $out"

# End to end, against the pinned Floorplan.
if [ -n "${FLOORPLAN_SCRIPTS:-}" ] && [ -f "$FLOORPLAN_SCRIPTS/scan.mjs" ]; then
  printf 'import { db } from "../store/db";\nexport const get = () => db();\n' > "$R/src/api/ctl.ts"
  printf 'export const db = () => 1;\n' > "$R/src/store/db.ts"
  printf 'import { get } from "../api/ctl";\nexport const page = () => get();\n' > "$R/src/web/page.ts"
  sed -i 's/| Web | Client | `src\/web\/\*\*` | API, Payments |/| Web | Client | `src\/web\/**` | Payments |/' "$R/SYSTEM_MAP.md"
  git -C "$R" add -A && git -C "$R" -c user.email=t@t -c user.name=t commit -qm e2e
  before=$(git -C "$R" status --porcelain)
  out=$(cd "$R" && node "$C" --floorplan "$FLOORPLAN_SCRIPTS" 2>&1); rc=$?
  grep -q 'UNDECLARED .*Web → API' <<<"$out" && ok "end to end: Floorplan's scan finds the undeclared import" || ko "end to end" "rc=$rc $out"
  [ "$(git -C "$R" status --porcelain)" = "$before" ] && [ ! -e "$R/CLAUDE.local.md" ] && [ ! -e "$R/floorplan" ] \
    && ok "end to end: nothing is written into the project" || ko "project untouched" "$(git -C "$R" status --porcelain; ls -a "$R")"
else
  echo "SKIP end to end — set FLOORPLAN_SCRIPTS to the pinned copy's skills/floorplan/scripts"; skip=$((skip+1))
fi

SUMMARY=1
echo "== $pass passed, $fail failed, $skip skipped"
[ "$fail" -eq 0 ]
