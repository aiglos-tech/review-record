#!/usr/bin/env bash
# Tests for live-ui-check.mjs, in a throwaway sandbox (never touches a real project).
# The Playwright-free cases always run. The end-to-end cases run only when PLAYWRIGHT_DIR names a
# folder whose node_modules holds @playwright/test (the payload never bundles it), and use
# PLAYWRIGHT_CHANNEL (e.g. chrome) when the bundled browser is not installed.
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SBX="$(mktemp -d)"; SRV=""
# KEEP_SANDBOX=1 keeps the sandbox to look at the PNGs and the report.
trap '[ -n "$SRV" ] && kill "$SRV" 2>/dev/null; if [ -n "${KEEP_SANDBOX:-}" ]; then echo "sandbox kept: $SBX"; else rm -rf "$SBX"; fi' EXIT
pass=0; fail=0; skip=0
ok(){ echo "PASS $1"; pass=$((pass+1)); }; ko(){ echo "FAIL $1 :: $2"; fail=$((fail+1)); }

# The script is copied somewhere unrelated: nothing may be derived from where it sits.
mkdir -p "$SBX/tool"; cp "$HERE/live-ui-check.mjs" "$SBX/tool/" 2>/dev/null; C="$SBX/tool/live-ui-check.mjs"
P="$SBX/proj"; mkdir -p "$P/frontend/mockups"; echo '{"name":"p","private":true}' > "$P/package.json"
M="$P/frontend/mockups"
cat > "$M/screen.html" <<'EOF'
<!doctype html><html><head><style>h1{color:rgb(200,0,0);font-size:32px}p{margin:8px}</style></head>
<body><h1 id="t">Title</h1><p id="ok">Loaded</p><p id="error" hidden>Could not load</p></body></html>
EOF
FREE=$(node -e 'const s=require("net").createServer().listen(0,()=>{console.log(s.address().port);s.close()})')
check(){ # $1 file, $2 url-port, rest: extra JSON fields
  cat > "$1" <<EOF
{ "mock": "screen.html", "url": "http://127.0.0.1:$2", "start": "npm run dev",
  "widths": [320], "modes": ["light"],
  "states": [ { "name": "loaded", "live": "/screen" } ]${3:-} }
EOF
}
run(){ ( cd "$P" && node "$C" "$@" ); }

# ---- the check file is validated before anything runs
echo '{ "mock": "screen.html", "url": "http://127.0.0.1:1", "widths": [320] }' > "$M/bad.check.json"
out=$(run --check frontend/mockups/bad.check.json 2>&1); rc=$?
[[ $rc -eq 2 && "$out" == *states* ]] && ok "a check file with no states is refused, naming the field" || ko "no states" "rc=$rc $out"
check "$M/typo.check.json" "$FREE" ', "probes": []'
out=$(run --check frontend/mockups/typo.check.json 2>&1); rc=$?
[[ $rc -eq 2 && "$out" == *probes* ]] && ok "an unknown key is refused (a typo never silently disables a probe)" || ko "unknown key" "rc=$rc $out"
check "$M/nomock.check.json" "$FREE"; sed -i 's/screen.html/missing.html/' "$M/nomock.check.json"
out=$(run --check frontend/mockups/nomock.check.json 2>&1); rc=$?
[[ $rc -eq 2 && "$out" == *missing.html* ]] && ok "a mock that does not exist is refused" || ko "missing mock" "rc=$rc $out"
check "$M/ps.check.json" "$FREE" ', "probe": [ { "name": "x", "mock": "h1", "live": "h1", "states": ["nope"] } ]'
out=$(run --check frontend/mockups/ps.check.json 2>&1); rc=$?
[[ $rc -eq 2 && "$out" == *states* ]] && ok "a probe limited to a state that does not exist is refused" || ko "probe states" "rc=$rc $out"
check "$M/nul.check.json" "$FREE"; sed -i 's#"live": "/screen" }#"live": "/screen", "steps": [ null ] }#' "$M/nul.check.json"
out=$(run --check frontend/mockups/nul.check.json 2>&1); rc=$?
[[ $rc -eq 2 ]] && ok "a null step is refused as a bad check file (exit 2), never a crash" || ko "null step" "rc=$rc $out"
# Two pairs with one name would merge into one report entry, hiding which pair differed.
check "$M/dup.check.json" "$FREE" ', "probe": [ { "name": "x", "mock": "h1", "live": "h1" }, { "name": "x", "mock": "p", "live": "p" } ]'
out=$(run --check frontend/mockups/dup.check.json 2>&1); rc=$?
[[ $rc -eq 2 && "$out" == *'"x"'* && "$out" == *probe* ]] && ok "two probe pairs with one name are refused, naming it" || ko "duplicate probe name" "rc=$rc $out"
# Near miss: two pairs with different names pass validation and reach the next check (the app is down).
check "$M/two.check.json" "$FREE" ', "probe": [ { "name": "x", "mock": "h1", "live": "h1" }, { "name": "y", "mock": "p", "live": "p" } ]'
out=$(run --check frontend/mockups/two.check.json 2>&1); rc=$?
[[ $rc -eq 2 && "$out" == *"npm run dev"* ]] && ok "two probe pairs with different names are accepted" || ko "distinct probe names" "rc=$rc $out"
check "$M/w.check.json" "$FREE"; sed -i 's/\[320\]/[0]/' "$M/w.check.json"
out=$(run --check frontend/mockups/w.check.json 2>&1); rc=$?
[[ $rc -eq 2 && "$out" == *widths* ]] && ok "a width that is not a positive integer is refused" || ko "bad width" "rc=$rc $out"

# ---- the app must already be running: the adapter never starts a server
check "$M/down.check.json" "$FREE"
out=$(run --check frontend/mockups/down.check.json 2>&1); rc=$?
[[ $rc -eq 2 && "$out" == *"npm run dev"* ]] && ok "app not running: names the command that starts it" || ko "app down" "rc=$rc $out"

# ---- the library is the project's, never bundled: without it, say how to install, and exit non-zero
node -e 'require("http").createServer((q,r)=>r.end("x")).listen(+process.argv[1])' "$FREE" & SRV=$!
for _ in 1 2 3 4 5 6 7 8 9 10; do node -e 'require("net").connect(+process.argv[1],"127.0.0.1").on("connect",()=>process.exit(0)).on("error",()=>process.exit(1))' "$FREE" && break; sleep 0.2; done
out=$(run --check frontend/mockups/down.check.json 2>&1); rc=$?
[[ $rc -eq 2 && "$out" == *"npm install --save-dev @playwright/test"* ]] && ok "Playwright missing: says how to install, exits non-zero (the check has not run)" || ko "library missing" "rc=$rc $out"
kill "$SRV" 2>/dev/null; wait "$SRV" 2>/dev/null; SRV=""

# ---- end to end, only with a pinned Playwright install
if [[ -n "${PLAYWRIGHT_DIR:-}" && -d "$PLAYWRIGHT_DIR/node_modules/@playwright/test" ]]; then
  # Absolute first: a relative PLAYWRIGHT_DIR makes a link that dangles from inside the sandbox.
  PLAYWRIGHT_DIR=$(cd "$PLAYWRIGHT_DIR" && pwd)
  ln -s "$PLAYWRIGHT_DIR/node_modules" "$P/node_modules"
  CH=(); [[ -n "${PLAYWRIGHT_CHANNEL:-}" ]] && CH=(--channel "$PLAYWRIGHT_CHANNEL")
  # The live app: /screen fetches /api/data and shows #ok or #error; /me shows #me only when signed in.
  cat > "$SBX/app.js" <<'EOF'
const http = require('http');
const page = (body) => `<!doctype html><html><head><style>h1{color:rgb(0,0,200);font-size:32px}p{margin:8px}</style></head><body>${body}</body></html>`;
http.createServer((q, r) => {
  if (q.url === '/api/data') { r.setHeader('content-type', 'application/json'); return r.end('{"ok":true}'); }
  if (q.url === '/screen') return r.end(page(`<h1 id="t">Title</h1><p id="ok" hidden>Loaded</p><p id="error" hidden>Could not load</p>
<script>fetch('/api/data').then(x=>{ if(!x.ok) throw 0; document.getElementById('ok').hidden=false })
.catch(()=>{ document.getElementById('error').hidden=false })</script>`));
  if (q.url === '/tall') return r.end(page(`<h1 id="t">Title</h1><div style="height:17000px;background:linear-gradient(red,blue)"></div>`));
  if (q.url === '/wide') return r.end(page(`<h1 id="t">Title</h1><div style="width:900px;height:40px;background:red"></div>`));
  // /rest: clicking #b scrolls the page and leaves the pointer on it; the header darkens once scrolled.
  // margin 0 and a hover colour on the header: a pointer parked at 0,0 would hover it; smooth scrolling
  // would still be moving after two frames.
  if (q.url === '/rest') return r.end(page(`<style>html{scroll-behavior:smooth}body{margin:0}#hd{position:sticky;top:0;background:rgb(255,255,255)}#hd:hover{color:rgb(200,0,0)}#hd.scrolled{background:rgb(0,0,0)}
#b{color:rgb(0,0,200)}#b:hover{color:rgb(200,0,0)}</style><div id="hd">Header</div><div style="height:3000px"></div><button id="b">Go</button>
<script>addEventListener('scroll',()=>document.getElementById('hd').classList.toggle('scrolled',scrollY>0))</script>`));
  if (q.url === '/me') return r.end(page(`<h1 id="t">Title</h1><p id="me" hidden>Signed in</p>
<script>if (localStorage.getItem('token')) document.getElementById('me').hidden=false</script>`));
  r.statusCode = 404; r.end('no');
}).listen(+process.argv[2], '127.0.0.1');
EOF
  node "$SBX/app.js" "$FREE" & SRV=$!
  for _ in 1 2 3 4 5 6 7 8 9 10; do node -e 'require("net").connect(+process.argv[1],"127.0.0.1").on("connect",()=>process.exit(0)).on("error",()=>process.exit(1))' "$FREE" && break; sleep 0.2; done
  cat > "$P/signin.mjs" <<'EOF'
// The project's sign-in: given a role, make the browser signed in; false when no test account is set up.
export default async function signIn({ page, role, baseURL }) {
  if (role === 'nobody') return false;
  await page.goto(baseURL + '/');
  await page.evaluate(() => localStorage.setItem('token', 't'));
  return true;
}
EOF
  cat > "$M/e2e.check.json" <<EOF
{ "mock": "screen.html", "url": "http://127.0.0.1:$FREE", "start": "npm run dev",
  "widths": [320, 1024], "modes": ["light", "dark"], "signIn": "signin.mjs",
  "states": [
    { "name": "loaded", "live": "/screen", "steps": [ { "wait": "#ok" } ] },
    { "name": "error", "mock": "document.getElementById('ok').hidden=true; document.getElementById('error').hidden=false",
      "live": "/screen", "fixtures": [ { "method": "GET", "url": "**/api/data", "status": 500, "body": { "error": "boom" } } ],
      "steps": [ { "wait": "#error" } ] },
    { "name": "signed-in", "live": "/me", "role": "customer", "steps": [ { "wait": "#me" } ] },
    { "name": "no-account", "live": "/me", "role": "nobody" },
    { "name": "wide", "live": "/wide" }
  ],
  "probe": [ { "name": "para", "mock": "#ok", "live": "#ok", "states": ["loaded"] }, { "name": "title", "mock": "#t", "live": "#t" },
             { "name": "ghost", "mock": "#t", "live": "#me", "states": ["no-account"] } ] }
EOF
  out=$(run --check frontend/mockups/e2e.check.json "${CH[@]}" 2>&1); rc=$?
  O="$M/live-check/e2e"
  R="$O/report.md"
  [[ $rc -eq 0 ]] && ok "end to end: it ran (exit 0)" || ko "e2e exit" "rc=$rc $out $(sed -n '/Failed steps/,/Probe/p' "$R" 2>/dev/null)"
  grep -q '| loaded | 320 | light | 320 |' "$R" 2>/dev/null && ok "a 320px viewport renders at exactly 320px" || ko "narrow width" "$(cat "$R" 2>/dev/null | head -20)"
  [[ -f "$O/error-320-light.png" && -f "$O/loaded-1024-dark.png" ]] && ok "one side-by-side PNG per state × width × mode" || ko "pngs" "$(ls "$O" 2>&1)"
  w=$(node -e 'const b=require("fs").readFileSync(process.argv[1]);console.log(b.readUInt32BE(16))' "$O/loaded-320-light.png" 2>/dev/null)
  [[ "${w:-0}" -ge 640 ]] && ok "the side-by-side holds both captures (width $w ≥ 2 × 320)" || ko "composite width" "$w"
  grep -q '| error | 320 | light |' "$R" 2>/dev/null && ok "a faked error response reaches the error state (its wait step passed)" || ko "faked error" "$out"
  grep -q '| signed-in | 320 | light |' "$R" && ok "a role signs in through the project's module before the first navigation" || ko "sign-in" "$(grep signed-in "$R")"
  grep -q 'no-account.*skipped (no test account)' "$R" && ok "a role with no test account is reported skipped, never passed" || ko "skipped" "$(grep no-account "$R")"
  first=$(sed -n '/^## Probe/,/^## Captures/p' "$R" | grep -m1 -E '^\| (title|para) |^(para|title):')
  [[ "$first" == *title*color* ]] && ok "a computed-style mismatch is reported, before the pairs that match" || ko "mismatch first" "$(sed -n '/Probe/,$p' "$R" | head -14)"
  grep -q 'ghost: not compared' "$R" && ok "a pair whose only state was skipped is reported not compared, never as matching" || ko "never-compared pair" "$(grep ghost "$R")"
  grep -qE '\| wide \| 320 \| light \| 320 \| 9[0-9]{2} \| overflows' "$R" && ok "a live page wider than the viewport is reported as overflowing" || ko "overflow" "$(grep wide "$R")"
  w=$(node -e 'const b=require("fs").readFileSync(process.argv[1]);console.log(b.readUInt32BE(16))' "$O/wide-320-light.png" 2>/dev/null)
  [[ "${w:-0}" -ge 1220 ]] && ok "the overflow is shown at its real width, not squashed (width $w)" || ko "squashed" "$w"
  grep -q '^| title | font-size' "$R" && ko "an equal property must not be listed as a mismatch" "" || ok "equal properties are not mismatches"
  grep -q 'para: no differences' "$R" && ok "a matching pair is reported as matching" || ko "matching pair" "$(grep para "$R")"
  check "$M/badsel.check.json" "$FREE" ', "probe": [ { "name": "x", "mock": "#t", "live": "#nowhere" } ]'
  out=$(run --check frontend/mockups/badsel.check.json "${CH[@]}" 2>&1); rc=$?
  [[ $rc -eq 1 && "$out" == *"#nowhere"* ]] && ok "a selector matching nothing fails the run (exit 1), naming it" || ko "bad selector" "rc=$rc $out"
  # Captured at rest (tru-mart's WFC-20261116-01, TASK-220): a step that scrolls the page and leaves the
  # pointer on a button is captured from the top, pointer away: no scrolled header, no hover colour.
  cat > "$M/rest.html" <<'HTML'
<!doctype html><html><head><style>body{margin:0}#hd{position:sticky;top:0;background:rgb(255,255,255)}#b{color:rgb(0,0,200)}</style></head>
<body><div id="hd">Header</div><div style="height:3000px"></div><button id="b">Go</button></body></html>
HTML
  check "$M/rest.check.json" "$FREE" ', "probe": [ { "name": "header", "mock": "#hd", "live": "#hd" }, { "name": "button", "mock": "#b", "live": "#b" } ]'
  sed -i 's|screen.html|rest.html|; s|"live": "/screen" }|"live": "/rest", "steps": [ { "click": "#b" } ] }|' "$M/rest.check.json"
  out=$(run --check frontend/mockups/rest.check.json "${CH[@]}" 2>&1); rc=$?
  T="$M/live-check/rest/report.md"
  [[ $rc -eq 0 ]] && grep -q 'header: no differences' "$T" && grep -q 'button: no differences' "$T" \
    && ok "captured at rest: scrolled to the top and the pointer moved away before the capture and the probe" \
    || ko "rest state" "rc=$rc $(sed -n '/^## Probe/,/^## Captures/p' "$T" 2>/dev/null) $out"
  check "$M/404.check.json" "$FREE"; sed -i 's#"/screen"#"/missing"#' "$M/404.check.json"
  out=$(run --check frontend/mockups/404.check.json "${CH[@]}" 2>&1); rc=$?
  [[ $rc -eq 1 && "$out" == *404* ]] && ok "a live route answering 404 fails the run" || ko "404" "rc=$rc $out"
  # Past 16384px some Chromium builds clip or repeat a full-page screenshot; the report must say so.
  check "$M/tall.check.json" "$FREE"; sed -i 's#"/screen"#"/tall"#' "$M/tall.check.json"
  out=$(run --check frontend/mockups/tall.check.json "${CH[@]}" 2>&1); rc=$?
  T="$M/live-check/tall/report.md"
  [[ $rc -eq 0 ]] && grep -qE '\| loaded \| 320 \| light \|.*taller than 16384px \(live 17[0-9]{3}px\)' "$T" && grep -q 'read the bottom' "$T" \
    && ok "a capture taller than 16384px is flagged in the report, with the page's height" || ko "tall capture" "rc=$rc $(grep -A3 Captures "$T" 2>/dev/null) $out"
  # The mock side too: a tall mock beside a short live page.
  sed 's#<p id="ok">#<div style="height:17000px"></div><p id="ok">#' "$M/screen.html" > "$M/tallmock.html"
  check "$M/tallmock.check.json" "$FREE"; sed -i 's#screen.html#tallmock.html#' "$M/tallmock.check.json"
  out=$(run --check frontend/mockups/tallmock.check.json "${CH[@]}" 2>&1); rc=$?
  grep -qE 'taller than 16384px \(mock 17[0-9]{3}px\)' "$M/live-check/tallmock/report.md" 2>/dev/null \
    && ok "a mock taller than 16384px is flagged too" || ko "tall mock" "rc=$rc $(grep -A3 Captures "$M/live-check/tallmock/report.md" 2>/dev/null) $out"
  # Near miss: an ordinary page carries no such flag.
  grep -q 'taller than' "$R" && ko "a short page must not be flagged tall" "$(grep taller "$R")" || ok "a page under 16384px is not flagged tall"
  [[ -f "$M/live-check/.gitignore" ]] && ok "the output folder ignores itself in git" || ko "self-ignore" "$(ls -a "$M/live-check")"
  [[ "$out" == *skipped* ]] || true
  out=$(run --check frontend/mockups/e2e.check.json --state no-account "${CH[@]}" 2>&1); rc=$?
  [[ $rc -eq 2 && "$out" == *"4 skipped"* ]] && ok "nothing captured (every state skipped): exit 2, and the summary says skipped" || ko "all skipped" "rc=$rc $out"
  mkdir -p "$P/mine"; echo keep > "$P/mine/notes.txt"
  run --check frontend/mockups/e2e.check.json --state loaded --out mine "${CH[@]}" >/dev/null 2>&1
  [[ ! -e "$P/mine/.gitignore" ]] && ok "--out into an existing folder never writes a .gitignore there" || ko "--out gitignore" "$(cat "$P/mine/.gitignore")"
else
  echo "SKIP end to end — set PLAYWRIGHT_DIR to a folder whose node_modules has @playwright/test (and PLAYWRIGHT_CHANNEL=chrome if its browser is not installed)"; skip=$((skip+1))
fi

echo "== $pass passed, $fail failed, $skip skipped"
[[ $fail -eq 0 ]]
