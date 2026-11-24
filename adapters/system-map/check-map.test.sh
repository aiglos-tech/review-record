#!/usr/bin/env bash
# check-map.test.sh — the system map's coverage check, on a repo the test builds. Never touches a real project.
# Run: bash adapters/system-map/check-map.test.sh
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
C="$HERE/check-map.sh"
pass=0; fail=0
ok(){ echo "PASS $1"; pass=$((pass+1)); }
ko(){ echo "FAIL $1${2:+ — $2}"; fail=$((fail+1)); }

SBX=$(mktemp -d); trap 'rm -rf "$SBX"; [ -n "${SUMMARY:-}" ] || echo "check-map.test.sh exited before its summary"' EXIT
R="$SBX/r"; mkdir -p "$R"
mk(){ mkdir -p "$R/$(dirname "$1")"; printf 'x\n' > "$R/$1"; }
# The code: an API, a storage service inside it (a more specific glob), DTOs nobody claims, tests left off the map.
mk backend/src/api/OrderController.java
mk backend/src/api/storage/StorageService.java
mk backend/src/dto/OrderDto.java
mk backend/src/dto/UserDto.java
mk backend/src/test/OrderTest.java
mk backend/pom.xml
mk release.json
mk frontend/src/app/page.tsx
mk docs/notes.md

cat > "$R/STACK.md" <<'MD'
## Code paths (per side)

| Side | Doc home | Code paths (writable) |
|---|---|---|
| Backend | `backend/` | `backend/src/`, `backend/pom.xml`, `release.json` |
| Frontend | `frontend/` | `frontend/src/` |
MD

cat > "$R/SYSTEM_MAP.md" <<'MD'
# SYSTEM MAP

## Components

| Component | Responsibility | Paths | Depends on |
|---|---|---|---|
| API | HTTP surface | `backend/src/api/**`, `backend/pom.xml` | Storage, Payments Provider |
| Storage | Files | `backend/src/api/storage/**` | Object Store |
| Notifications | Email | `backend/src/notify/**` | Mailer |
| Web | The client | `frontend/src/**` | API |

**Not on the map:** `backend/src/test/**`
**Outside services:** Object Store, Payments Provider

## Seams
MD
git -C "$R" init -q && git -C "$R" add -A && git -C "$R" -c user.email=t@t -c user.name=t commit -qm init

out=$(cd "$R" && bash "$C" 2>&1); rc=$?
[ "$rc" -eq 1 ] && ok "a finding exits 1" || ko "exit code" "rc=$rc"
grep -q 'GONE .*Notifications' <<<"$out" && ok "a component whose paths match nothing is reported" || ko "gone component" "$out"
grep -q 'UNCLAIMED .*backend/src/dto/ .*2 files' <<<"$out" && ok "unclaimed files are grouped by folder, with a count" || ko "unclaimed group" "$out"
grep -q 'UNCLAIMED    release\.json — ' <<<"$out" && ! grep -q 'release\.json/' <<<"$out" && ok "an unclaimed file at the repo root prints as the file, not as a folder" || ko "root file" "$out"
grep -q 'backend/src/test' <<<"$out" && ko "a file under Not on the map was reported" "$out" || ok "a file under Not on the map is not reported"
grep -q 'docs/' <<<"$out" && ko "a file outside the code paths was reported" "$out" || ok "only the declared code paths are in scope"
grep -q 'UNKNOWN DEP .*Notifications.*Mailer' <<<"$out" && ok "a Depends on name that is no component or outside service is reported" || ko "unknown dep" "$out"
grep -q 'UNKNOWN DEP .*Object Store\|UNKNOWN DEP .*Payments Provider\|UNKNOWN DEP .*Web.*API' <<<"$out" && ko "a known name was reported" "$out" || ok "components and outside services are known names"
grep -q 'OVERLAP' <<<"$out" && ko "StorageService counted twice" "$out" || ok "the most specific glob wins: a nested component's file is not an overlap"

out=$(cd "$R" && bash "$C" --side frontend 2>&1); rc=$?
grep -q 'UNCLAIMED' <<<"$out" && ko "--side frontend reported backend files" "$out" || ok "--side scopes unclaimed files to that side's code paths"

# A true overlap: two components with equally specific globs over one file.
sed -i 's#| Web | The client | `frontend/src/\*\*` | API |#| Web | The client | `frontend/src/**` | API |\n| Pages | Routes | `frontend/src/**` | API |#' "$R/SYSTEM_MAP.md"
out=$(cd "$R" && bash "$C" --side frontend 2>&1)
grep -q 'OVERLAP .*frontend/src/app/page.tsx.*Web.*Pages\|OVERLAP .*frontend/src/app/page.tsx.*Pages.*Web' <<<"$out" && ok "a true overlap is reported" || ko "true overlap" "$out"

# --components: the one parse of the table, which structure-check.mjs reads (one source, principle 5).
out=$(cd "$R" && bash "$C" --components 2>&1); rc=$?
[ "$rc" -eq 0 ] && grep -qP '^C\tAPI\tbackend/src/api/\*\*\tbackend/pom.xml\t\|\tStorage\tPayments Provider$' <<<"$out" \
  && ok "--components prints each component: name, its globs, then | and its Depends on" || ko "--components row" "rc=$rc $out"
grep -qP '^O\tObject Store$' <<<"$out" && grep -qP '^O\tPayments Provider$' <<<"$out" \
  && ok "--components prints each outside service" || ko "--components outside" "$out"
grep -qP '^N\tbackend/src/test/\*\*$' <<<"$out" \
  && ok "--components prints each Not on the map glob" || ko "--components not on the map" "$out"

# A clean map exits 0.
cat > "$R/SYSTEM_MAP.md" <<'MD'
## Components

| Component | Responsibility | Paths | Depends on |
|---|---|---|---|
| API | HTTP | `backend/src/api/**`, `backend/pom.xml`, `backend/src/dto/**`, `release.json` | — |
| Web | Client | `frontend/src/**` | API |

**Not on the map:** `backend/src/test/**`
MD
out=$(cd "$R" && bash "$C" 2>&1); rc=$?
[ "$rc" -eq 0 ] && ok "a map that covers the code exits 0" || ko "clean map" "rc=$rc $out"

# An older map with no Paths column: the hint, exit 0.
cat > "$R/SYSTEM_MAP.md" <<'MD'
## Components

| Component | Responsibility | Depends on |
|---|---|---|
| API | HTTP | — |
MD
out=$(cd "$R" && bash "$C" 2>&1); rc=$?
[ "$rc" -eq 0 ] && grep -qi 'paths column' <<<"$out" && ok "a map without a Paths column prints how to add it and exits 0" || ko "no Paths column" "rc=$rc $out"

# --docs: stale backticked paths in a side's persona docs.
mkdir -p "$R/backend"
cat > "$R/backend/CLAUDE.md" <<'MD'
# Backend
- Entry: `src/api/OrderController.java` is gone? No: `backend/src/api/OrderController.java` exists.
- Stale: `backend/src/legacy/Old.java`.
- Relative to this folder: `../STACK.md` and `pom.xml`.
- From the root only: `SYSTEM_MAP.md`.
- Skipped: `@PLACEHOLDER@`, `<side>/TASK.md`, `backend/**/*.java`, `https://example.com/x`, `.env.local`.
- Not paths: `@acme/ui`, `/api/v1`, `ops@acme.com`, `${API_URL}/x`, `{base}/jwks.json`, `User.fullName`, `spring.data.pageable`, `.tsx`, `ROUND(a/8,2)`, `total/2`.
- Written relative to a deeper folder: `storage/StorageService.java`, `./dto/OrderDto.java`.
- Not paths (TASK-159): `next/navigation`, `async/await`, `PascalCase.tsx`, `pull-updates.sh`.
- Cited on purpose as gone: `backend/src/legacy/Retired.java` (removed in TASK-12).
- Stale, path-shaped (near misses): `src/app/old/page.tsx`, `backend/OLD_GUIDE`.
MD
# The placeholder is built here, not written: a payload file holding a literal double brace is
# listed by scaffold.sh as a placeholder to fill (TASK-234). Path-shaped, so the skip is what keeps
# it from being reported: a token with no slash is never checked at all (TASK-243).
PH='{''{BACKEND_DIR}}/guide.md'
sed "s|@PLACEHOLDER@|$PH|" "$R/backend/CLAUDE.md" > "$R/backend/CLAUDE.md.tmp" && mv "$R/backend/CLAUDE.md.tmp" "$R/backend/CLAUDE.md"
printf '.env.local\n' > "$R/.gitignore"
cat > "$R/backend/ARCHITECT.md" <<'MD'
Read `backend/missing-guide.md` first, then `Gone.java`.
MD
out=$(cd "$R" && bash "$C" --docs --side backend 2>&1); rc=$?
[ "$rc" -eq 1 ] && ok "--docs: a stale path exits 1" || ko "--docs exit" "rc=$rc $out"
grep -q 'STALE .*backend/CLAUDE.md:3 .*backend/src/legacy/Old.java' <<<"$out" && ok "--docs: a stale path is reported with file:line" || ko "--docs stale" "$out"
grep -q 'STALE .*backend/ARCHITECT.md:1 .*backend/missing-guide.md' <<<"$out" && ok "--docs: ARCHITECT.md is read too" || ko "--docs ARCHITECT" "$out"
# TASK-159 (tru-mart's WFC-20261107-06): only path-shaped tokens are checked; a bare name is not a path.
grep -q 'STALE .*Gone.java' <<<"$out" && ko "--docs: a bare filename was reported" "$out" || ok "--docs: a bare filename is not checked (it is not a path)"
grep -q 'STALE .*\(next/navigation\|async/await\|PascalCase\|pull-updates\)' <<<"$out" && ko "--docs: an import path, a/b phrase or bare name was reported" "$out" || ok "--docs: import paths, a/b phrases and bare names are not paths"
grep -q 'STALE .*src/app/old/page.tsx' <<<"$out" && ok "--docs: near miss — a stale folder/file.ext path is still reported" || ko "--docs dir+ext near miss" "$out"
grep -q 'STALE .*backend/OLD_GUIDE' <<<"$out" && ok "--docs: near miss — a stale path under a doc home is still reported, extension or not" || ko "--docs doc-home near miss" "$out"
grep -q 'STALE .*Retired.java' <<<"$out" && ko "--docs: a path marked (removed) was reported" "$out" || ok "--docs: a path marked (removed) is cited on purpose and not reported"
grep -q 'STALE .*\(OrderController\|STACK.md\|pom.xml\|SYSTEM_MAP.md\)' <<<"$out" && ko "--docs: an existing path was reported" "$out" || ok "--docs: paths resolve from the side's folder, then from the root"
grep -q 'STALE .*\([{][{]\|<side>\|\*\*\|https\|\.env\.local\)' <<<"$out" && ko "--docs: an excluded token was reported" "$out" || ok "--docs: placeholders, globs, URLs and gitignored paths are skipped"
grep -q 'STALE .*\(@acme\|/api/v1\|ops@\|API_URL\|jwks\|fullName\|pageable\|`\.tsx`\|ROUND\|total/2\)' <<<"$out" && ko "--docs: a package name or a URL route was reported" "$out" || ok "--docs: package names, routes, emails, templates and Class.member names are not paths"
grep -q 'STALE .*\(StorageService\|OrderDto\)' <<<"$out" && ko "--docs: a path relative to a deeper folder was reported" "$out" || ok "--docs: a path some tracked file ends with exists"

SUMMARY=1
echo "== $pass passed, $fail failed"
[ "$fail" -eq 0 ]
