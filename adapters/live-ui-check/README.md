# live-ui-check — does the built screen read like its approved mock?


**The agent that built a screen checks it against the approved mock itself, before the review gate** ([UI mock gate](../../skills/ui-mock-gate/SKILL.md), step 5b). This is the shipped tool for that check. For every state × width × mode, it captures the mock and the live screen at the same viewport and joins them into one side-by-side image. It also compares the computed styles of element pairs. It reports; the agent reads every image and fixes the drift.

```bash
node adapters/live-ui-check/live-ui-check.mjs --project <code root> --check <side>/mockups/<screen>.check.json
#   --state <name>     one state only
#   --channel chrome   use an installed Chrome instead of Playwright's own Chromium
#   --out <dir>        default: <side>/mockups/live-check/<screen>/
```

Output: one PNG per state × width × mode, mock left and live right, each at its real pixel size, so a live page wider than the viewport shows as wider. The live page is captured **at rest**, as a user first sees it: after a state's steps the tool scrolls to the top and moves the pointer off the page, so a sticky header is not drawn mid-page and the probe never reads a hover colour. A check file needs no "press Home" step, and a state cannot end scrolled to a section or holding a hover menu open: it is always captured at rest. Also a `report.md`:

- style differences come first, then the pairs that matched, then any pair **not compared** because its states were skipped, filtered out or failed;
- what was captured, with the live `innerWidth` (so a narrow width is visibly exact) and `scrollWidth`, marked **overflows** when the page is wider than the viewport, and **taller than 16384px** when the mock or the live page is: some Chromium builds clip or repeat a screenshot past that height without an error, so read the bottom of that image.

A folder this run creates ignores itself in git; a folder you name that already exists is never given a `.gitignore`.

**A sudden step timeout is not always drift.** A parallel build of the same app (another session's, or a `build` beside `dev`) breaks a running dev server: missing manifests, 404 chunks, a blank page. Check for one, and restart the server, before reading the timeout as the screen's fault.

**Exit codes:** `0` it ran, differences included; judging them is the agent's job. `1` a step failed: a selector matching nothing, a route answering 4xx/5xx, or a sign-in that threw. `2` it could not run: a bad check file, the app not running, Playwright missing, or nothing captured (every state skipped). Code 2 means the check has **not** run, so the screen's card is not done.

## Install once, per project (the one optional dependency)

The workflow never bundles a browser library ([`SAFETY.md`](../../SAFETY.md)). In the code root that runs the app:

```bash
npm install --save-dev @playwright/test@<version>   # pinned in your package.json, like any dev dependency
npx playwright install chromium                     # or pass --channel chrome to use an installed Chrome
```

Playwright, not a bare headless browser: a headless window cannot go below about 500px wide, cannot fake an API's error or empty response, and cannot read computed styles. Playwright does all three (an exact viewport, `page.route`, `page.evaluate`). Use 1.49 or later with a current Chrome. Do not drive a snap-packaged Chromium, which cannot read every path on the host.

## The check file — one per screen, beside its mock

```json
{
  "mock": "task-047.html",
  "url": "http://localhost:3000",
  "start": "npm run dev:client",
  "widths": [320, 375, 768, 1280],
  "modes": ["light", "dark"],
  "signIn": "scripts/live-check-sign-in.mjs",
  "states": [
    { "name": "default", "live": "/cart" },
    { "name": "refused", "live": "/cart", "role": "customer",
      "mock": "document.getElementById('refused').hidden = false",
      "fixtures": [ { "method": "POST", "url": "**/api/v1/cart", "status": 409, "body": { "code": "OUT_OF_STOCK" } } ],
      "steps": [ { "click": "#checkout" }, { "wait": "#refused" } ] }
  ],
  "probe": [ { "name": "title", "mock": "h1", "live": "h1" },
             { "name": "banner", "mock": "#refused", "live": "[role=alert]", "states": ["refused"] } ]
}
```

- **`mock`** is the file beside the check file. **`url`** is the running app. **`start`** is what the agent is told to run when nothing is listening there. The tool never starts a server, because two sessions building at once break each other's builds.
- **`widths`** are in pixels, exact. **`modes`** are `light` and/or `dark`, emulated as the colour scheme (default `["light"]`).
- **Each state** has a `name` and a `live` route. `mock` is a script run in the mock page to show this state, usually flipping `hidden` attributes. `fixtures` answer matching requests without a backend, so error and empty states are reachable. `steps` are each one of `click`, `fill` (`[selector, text]`), `press`, `wait` (a selector that must become visible) or `localStorage` (an object; the page reloads after).
- **`probe`** pairs a mock selector with a live one. Each pair compares font, colour, background, spacing, border, radius, shadow, gap and size. These are browser defaults that a mock rendered with a CSS reset cannot show. `states` limits a pair to the states where its element exists. Otherwise a selector that matches nothing fails the run, so a typo is never silent.
- **Unknown keys are refused,** for the same reason, and so are two probe pairs with one `name` (their rows would merge in the report).

## Sign-in — the project's, never the tool's

The tool cannot know an app's auth API. A state with a `role` is signed in by the module `signIn` names, path relative to `--project`. Its default export receives `{ page, context, role, baseURL }`. It reads the test account's credentials from environment variables loaded at run time (for example `node --env-file-if-exists=.env …`), signs the browser in, and returns `true`. It returns `false` when no test account is set up: that state is reported **skipped (no test account)**, never passed. The agent runs the command and never opens the values.

```js
// scripts/live-check-sign-in.mjs — an example; the API is the project's own
export default async function signIn({ page, role, baseURL }) {
  const email = process.env[`LIVE_CHECK_${role.toUpperCase()}_EMAIL`];
  const password = process.env[`LIVE_CHECK_${role.toUpperCase()}_PASSWORD`];
  if (!email || !password) return false;
  const res = await page.request.post(`${baseURL}/api/v1/auth/login`, { data: { email, password } });
  if (!res.ok()) throw new Error(`sign-in failed: ${res.status()}`);
  const { token } = await res.json();
  await page.goto(baseURL);
  await page.evaluate((t) => localStorage.setItem('token', t), token);
  return true;
}
```

**A state that only needs to *look* signed in needs no backend.** The hook runs before the first navigation, so it can write a fake, unexpired session with `context.addInitScript`, which runs before any of the page's own scripts. A page behind an auth guard then renders instead of redirecting, on fixtures alone. A `localStorage` step is too late for that: it runs after the first load, when the guard has already redirected. Keep real sign-in for states that must hit the real API.

```js
// a fake session for screens that only read it; the key and shape are the app's own
export default async function signIn({ context, role }) {
  const session = { role, token: 'fake', expiresAt: Date.now() + 3600e3 };
  // the script also runs in about:blank frames, where localStorage throws
  await context.addInitScript((s) => { try { localStorage.setItem('session', JSON.stringify(s)); } catch {} }, session);
  return true;
}
```

## The Binding

[`STACK.md`](../../STACK.md) → Commands → **Live UI check** records this command for each side with screens. Only three values are allowed: a runnable command, `none — no UI` (a side with no screens), or `none yet — <card>` (the card that sets it up). A bare `none` reads like a decision and switches the check off unseen, so a side with screens may not use it. An upgrade that finds one adds a required item to its workorder.

**Tests:** `bash adapters/live-ui-check/live-ui-check.test.sh`. The cases that need no browser always run. The end-to-end cases run with `PLAYWRIGHT_DIR=<a folder whose node_modules has @playwright/test>`, plus `PLAYWRIGHT_CHANNEL=chrome` when Playwright's own browser is not installed. `KEEP_SANDBOX=1` keeps the images to look at.
