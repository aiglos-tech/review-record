#!/usr/bin/env node
// live-ui-check.mjs — does the built screen read like its approved mock? (UI mock gate, step 5b)
// Contract: README.md beside this file. Binding: STACK.md → Commands → Live UI check.
//
//   node adapters/live-ui-check/live-ui-check.mjs --check <side>/mockups/<screen>.check.json
//   options: --project <dir>   where Playwright is installed (default: the current folder)
//            --out <dir>       output (default: <mock folder>/live-check/<check name>/)
//            --state <name>    one state only
//            --channel <name>  a browser installed on the machine (e.g. chrome) instead of Playwright's own
//
// For each state × width × mode: the mock (opened as a file, its `mock` snippet run) and the live
// screen (fixtures served, signed in, steps run) are captured at the same viewport and joined into
// one side-by-side PNG; a computed-style probe compares element pairs. It reports; the agent judges.
// Exit 0 when it ran (differences included), 1 when a step failed (a selector matching nothing, a
// route answering 4xx/5xx, a sign-in that threw), 2 when it could not run (a bad check file, the app
// not running, Playwright not installed).
//
// Playwright is the project's own devDependency, pinned there, never bundled with the workflow. The
// app must already be running: this never starts a server (two sessions building at once break
// each other's builds). Sign-in is the project's: the check file names a module that signs a role
// in, reading credentials from the environment at run time; this script never sees them.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const die = (code, msg) => { console.error(`live-ui-check: ${msg}`); process.exit(code); };
const args = { project: process.cwd() };
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (['--check', '--project', '--out', '--state', '--channel'].includes(a)) {
    if (i + 1 >= process.argv.length) die(2, `${a} needs a value`);
    args[a.slice(2)] = process.argv[++i];
  } else if (a === '-h' || a === '--help') {
    console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 21).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(0);
  } else die(2, `unknown argument: ${a}`);
}
if (!args.check) die(2, 'name the check file: --check <side>/mockups/<screen>.check.json');

// ---- the check file: validated in full before anything runs, so a typo never disables a check silently
const checkPath = path.resolve(args.check);
let spec;
try { spec = JSON.parse(fs.readFileSync(checkPath, 'utf8')); } catch (e) { die(2, `cannot read ${args.check}: ${e.message}`); }
const KEYS = ['mock', 'url', 'start', 'widths', 'modes', 'signIn', 'states', 'probe'];
const STATE_KEYS = ['name', 'mock', 'live', 'role', 'fixtures', 'steps'];
const bad = (m) => die(2, `${args.check}: ${m} (README.md → The check file)`);
const unknown = (o, keys, where) => { for (const k of Object.keys(o)) if (!keys.includes(k)) bad(`unknown key "${k}" in ${where}`); };
if (typeof spec !== 'object' || spec === null || Array.isArray(spec)) bad('must be a JSON object');
unknown(spec, KEYS, 'the check file');
const mockFile = path.resolve(path.dirname(checkPath), spec.mock || '');
if (typeof spec.mock !== 'string' || !fs.existsSync(mockFile) || !fs.statSync(mockFile).isFile()) bad(`"mock" must name the mock file beside it; ${spec.mock} not found`);
let base;
try { base = new URL(spec.url); if (!/^https?:$/.test(base.protocol)) throw new Error(); } catch { bad('"url" must be the running app\'s http(s) address, e.g. http://localhost:3000'); }
if (!Array.isArray(spec.widths) || !spec.widths.length || !spec.widths.every((w) => Number.isInteger(w) && w > 0)) bad('"widths" must be a list of positive integers, e.g. [320, 375, 768, 1280]');
const modes = spec.modes ?? ['light'];
if (!Array.isArray(modes) || !modes.length || !modes.every((m) => m === 'light' || m === 'dark')) bad('"modes" must be a list of "light" and/or "dark"');
if (!Array.isArray(spec.states) || !spec.states.length) bad('"states" must list at least one state');
const names = new Set();
for (const [i, s] of spec.states.entries()) {
  const where = `states[${i}]`;
  if (typeof s !== 'object' || s === null) bad(`${where} must be an object`);
  unknown(s, STATE_KEYS, where);
  if (typeof s.name !== 'string' || !/^[A-Za-z0-9._-]+$/.test(s.name)) bad(`${where}.name must be letters, digits, '.', '_' or '-'`);
  if (names.has(s.name)) bad(`two states are named "${s.name}"`); names.add(s.name);
  if (typeof s.live !== 'string' || !s.live.startsWith('/')) bad(`${where}.live must be the route, starting with "/"`);
  if (s.role !== undefined && typeof spec.signIn !== 'string') bad(`${where} has a role but the check file names no "signIn" module`);
  if (s.fixtures !== undefined && !Array.isArray(s.fixtures)) bad(`${where}.fixtures must be a list`);
  if (s.steps !== undefined && !Array.isArray(s.steps)) bad(`${where}.steps must be a list`);
  for (const f of s.fixtures ?? []) {
    if (typeof f !== 'object' || f === null || Array.isArray(f)) bad(`${where}.fixtures: each must be an object`);
    unknown(f, ['method', 'url', 'status', 'body', 'headers'], `${where}.fixtures`);
    if (typeof f.url !== 'string') bad(`${where}.fixtures: each needs "url" (a glob such as **/api/v1/cart)`);
  }
  for (const st of s.steps ?? []) {
    const k = typeof st === 'object' && st !== null && !Array.isArray(st) ? Object.keys(st) : [];
    if (k.length !== 1 || !['click', 'fill', 'press', 'wait', 'localStorage'].includes(k[0])) bad(`${where}.steps: each step is one of click, fill, press, wait, localStorage`);
  }
}
const probe = spec.probe ?? [];
if (!Array.isArray(probe) || !probe.every((p) => p && typeof p.name === 'string' && typeof p.mock === 'string' && typeof p.live === 'string')) bad('"probe" entries need name, mock and live selectors');
const probeNames = new Set();
for (const p of probe) {
  unknown(p, ['name', 'mock', 'live', 'states'], `probe "${p.name}"`);
  // The report keys its rows by name: two pairs with one name would merge, hiding which one differed.
  if (probeNames.has(p.name)) bad(`two probe pairs are named "${p.name}"`); probeNames.add(p.name);
  // A pair can belong to some states only (an error banner); a missing selector elsewhere is then no typo.
  if (p.states !== undefined && !(Array.isArray(p.states) && p.states.every((n) => names.has(n)))) bad(`probe "${p.name}".states must list state names from "states"`);
}
const states = args.state ? spec.states.filter((s) => s.name === args.state) : spec.states;
if (!states.length) die(2, `no state named "${args.state}"`);

// ---- the app must already be running
const port = Number(base.port || (base.protocol === 'https:' ? 443 : 80));
const up = await new Promise((res) => {
  const s = net.connect(port, base.hostname); s.setTimeout(2000);
  s.on('connect', () => { s.destroy(); res(true); }).on('error', () => res(false)).on('timeout', () => { s.destroy(); res(false); });
});
if (!up) die(2, `nothing is listening at ${base.origin}. Start the app first${spec.start ? ` (\`${spec.start}\`)` : ''}; this check never starts servers.`);

// ---- Playwright: the project's own, resolved from the project, never bundled
const projectDir = path.resolve(args.project);
const require = createRequire(path.join(projectDir, 'package.json'));
let chromium;
try { ({ chromium } = require('@playwright/test')); } catch {
  die(2, `Playwright is not installed in ${projectDir}. Install it pinned, once: npm install --save-dev @playwright/test@<version> && npx playwright install chromium — then run this again. The check has not run.`);
}

// ---- run
const PROPS = ['font-family', 'font-size', 'font-weight', 'line-height', 'color', 'background-color', 'padding', 'margin',
  'border', 'border-radius', 'box-shadow', 'gap', 'width', 'height'];
const outDir = path.resolve(args.out ?? path.join(path.dirname(mockFile), 'live-check', path.basename(checkPath).replace(/\.check\.json$|\.json$/, '')));
// Screenshots are working output, so the folder ignores itself in git, but only a folder this tool
// creates: a .gitignore of "*" written into a folder someone named would hide their own files.
const ignoreRoot = args.out ? outDir : path.dirname(outDir);
const created = !fs.existsSync(ignoreRoot);
fs.mkdirSync(outDir, { recursive: true });
if (created) fs.writeFileSync(path.join(ignoreRoot, '.gitignore'), '*\n');

let signIn = null;
if (spec.signIn) {
  const mod = path.resolve(projectDir, spec.signIn);
  if (!fs.existsSync(mod)) die(2, `the sign-in module ${spec.signIn} is not in ${projectDir}`);
  signIn = (await import(pathToFileURL(mod).href)).default;
  if (typeof signIn !== 'function') die(2, `${spec.signIn} must export a default function ({ page, context, role, baseURL }) → true, or false when no test account is set up`);
}

const failures = [];
const captures = []; // { state, width, mode, inner, scroll, status }
const probeRows = new Map(); // probe name → [{ prop, mock, live, where }]
const compared = new Set(); // probe names actually compared at least once
let browser;
try { browser = await chromium.launch(args.channel ? { channel: args.channel } : {}); } catch (e) {
  die(2, `the browser did not start: ${e.message.split('\n')[0]}. Run \`npx playwright install chromium\`, or pass --channel chrome to use an installed Chrome.`);
}

async function styles(page, sel) {
  return page.evaluate(([s, props]) => {
    const el = document.querySelector(s);
    if (!el) return null;
    const cs = getComputedStyle(el);
    return Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p)]));
  }, [sel, PROPS]);
}

async function capture(state, width, mode) {
  const ctxOpts = { viewport: { width, height: 900 }, colorScheme: mode, deviceScaleFactor: 1 };
  const opened = [];
  const context = async (o) => { const c = await browser.newContext(o); opened.push(c); return c; };
  try {
    // The mock: a file, its state shown by its own snippet.
    const mpage = await (await context(ctxOpts)).newPage();
    await mpage.goto(pathToFileURL(mockFile).href);
    if (state.mock) await mpage.evaluate(state.mock);
    await mpage.bringToFront();
    const mockPng = await mpage.screenshot({ fullPage: true });
    // The live screen: fixtures first, then sign-in, then the route and its steps.
    const lctx = await context(ctxOpts); const lpage = await lctx.newPage();
    for (const f of state.fixtures ?? []) {
      await lpage.route(f.url, (route) => {
        if (f.method && route.request().method() !== f.method.toUpperCase()) return route.fallback();
        const json = typeof f.body !== 'string';
        return route.fulfill({ status: f.status ?? 200, headers: f.headers, contentType: json ? 'application/json' : undefined,
          body: json ? JSON.stringify(f.body === undefined ? {} : f.body) : f.body });
      });
    }
    if (state.role !== undefined) {
      const signed = await signIn({ page: lpage, context: lctx, role: state.role, baseURL: base.origin });
      if (signed === false) return { status: 'skipped (no test account)' };
    }
    const res = await lpage.goto(new URL(state.live, base).href);
    if (res && res.status() >= 400) throw new Error(`${state.live} answered ${res.status()}`);
    for (const st of state.steps ?? []) {
      const [k, v] = Object.entries(st)[0];
      if (k === 'click') await lpage.click(v, { timeout: 5000 });
      else if (k === 'fill') await lpage.fill(v[0], v[1], { timeout: 5000 });
      else if (k === 'press') await lpage.keyboard.press(v);
      else if (k === 'wait') await lpage.waitForSelector(v, { state: 'visible', timeout: 5000 });
      else if (k === 'localStorage') { await lpage.evaluate((o) => { for (const [a, b] of Object.entries(o)) localStorage.setItem(a, b); }, v); await lpage.reload(); }
    }
    // At rest, as a user first sees the page: a click or a wait scrolls it and leaves the pointer
    // on what it clicked, so sticky headers would draw mid-page and the probe would read hover
    // colours. The pointer leaves the viewport (at 0,0 it would hover a top-left logo); the scroll
    // is instant, as a smooth-scroll page would still be moving; two frames let scroll handlers
    // (a header that changes once scrolled) run first.
    await lpage.mouse.move(-1, -1);
    await lpage.evaluate(() => new Promise((done) => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); requestAnimationFrame(() => requestAnimationFrame(done));
    }));
    await lpage.bringToFront();
    const livePng = await lpage.screenshot({ fullPage: true });
    const [inner, scroll, liveH] = await lpage.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    const mockH = await mpage.evaluate(() => document.documentElement.scrollHeight);
    // Side by side, joined by the browser itself (no image library), each image at its own pixel
    // size: a page wider than the viewport shows as wider, never squashed into the column.
    const join = await (await context({ viewport: { width: width * 2 + 24, height: 600 }, deviceScaleFactor: 1 })).newPage();
    const img = (b) => `<img src="data:image/png;base64,${b.toString('base64')}" style="display:block;flex:none">`;
    await join.setContent(`<body style="margin:0;display:flex;gap:24px;align-items:flex-start;background:#888;width:max-content">${img(mockPng)}${img(livePng)}</body>`);
    await join.waitForLoadState('load');
    await join.screenshot({ path: path.join(outDir, `${state.name}-${width}-${mode}.png`), fullPage: true });
    for (const p of probe) {
      if (p.states && !p.states.includes(state.name)) continue;
      const [ms, ls] = [await styles(mpage, p.mock), await styles(lpage, p.live)];
      if (!ms) throw new Error(`probe "${p.name}": the mock selector ${p.mock} matches nothing`);
      if (!ls) throw new Error(`probe "${p.name}": the live selector ${p.live} matches nothing`);
      compared.add(p.name);
      const rows = probeRows.get(p.name) ?? []; probeRows.set(p.name, rows);
      for (const prop of PROPS) if (ms[prop] !== ls[prop] && !rows.some((r) => r.prop === prop && r.mock === ms[prop] && r.live === ls[prop])) rows.push({ prop, mock: ms[prop], live: ls[prop], where: `${state.name} ${width} ${mode}` });
    }
    return { status: 'captured', inner, scroll, mockH, liveH };
  } finally {
    for (const c of opened) await c.close().catch(() => {});
  }
}

for (const mode of modes) for (const width of spec.widths) for (const state of states) {
  try {
    const r = await capture(state, width, mode);
    captures.push({ state: state.name, width, mode, ...r });
  } catch (e) {
    failures.push(`${state.name} at ${width}px ${mode}: ${e.message.split('\n')[0]}`);
    captures.push({ state: state.name, width, mode, status: 'FAILED' });
  }
}
await browser.close();

// ---- the report: what differs first, then what matched, then what was never compared
const L = [`# Live UI check — ${path.basename(checkPath)}`, '', `Mock: \`${path.relative(projectDir, mockFile)}\` · Live: ${base.origin} · ${new Date().toISOString()}`, ''];
if (failures.length) L.push('## Failed steps', '', ...failures.map((f) => `- ${f}`), '');
L.push('## Probe — computed styles, mock vs live', '');
if (!probe.length) L.push('No probe pairs in the check file.', '');
const differ = probe.filter((p) => (probeRows.get(p.name) ?? []).length);
if (differ.length) L.push('| pair | property | mock | live | first seen |', '|---|---|---|---|---|',
  ...differ.flatMap((p) => probeRows.get(p.name).map((r) => `| ${p.name} | ${r.prop} | ${r.mock} | ${r.live} | ${r.where} |`)), '');
for (const p of probe) if (compared.has(p.name) && !differ.includes(p)) L.push(`${p.name}: no differences`);
// A pair whose states were all skipped, filtered out or failed was never compared: never "no differences".
for (const p of probe) if (!compared.has(p.name)) L.push(`${p.name}: not compared (its states were skipped, filtered out or failed)`);
// Past this height some Chromium builds (the old headless mode) clip or repeat a full-page screenshot
// without an error; Chrome's current headless captured 40000px whole. Flagged, so the agent reads the bottom.
const TALL = 16384;
const tall = (c) => [c.mockH > TALL && `mock ${c.mockH}px`, c.liveH > TALL && `live ${c.liveH}px`].filter(Boolean).join(', ');
L.push('', '## Captures — one side-by-side PNG each (mock left, live right)', '',
  '| state | width | mode | live innerWidth | live scrollWidth | result |', '|---|---|---|---|---|---|',
  ...captures.map((c) => `| ${c.state} | ${c.width} | ${c.mode} | ${c.inner ?? '—'} | ${c.scroll ?? '—'} | ${c.status === 'captured' ? `${c.scroll > c.inner ? 'overflows · ' : ''}${tall(c) ? `taller than ${TALL}px (${tall(c)}) · ` : ''}\`${c.state}-${c.width}-${c.mode}.png\`` : c.status} |`), '');
if (captures.some((c) => tall(c))) L.push(`A capture taller than ${TALL}px may be clipped or repeated by some Chromium builds, with no error: read the bottom of its image before trusting it.`, '');
fs.writeFileSync(path.join(outDir, 'report.md'), L.join('\n'));
const n = { captured: captures.filter((c) => c.status === 'captured').length, skipped: captures.filter((c) => c.status.startsWith('skipped')).length,
  overflow: captures.filter((c) => c.scroll > c.inner).length };
console.log(`live-ui-check: ${n.captured} capture(s), ${n.skipped} skipped, ${n.overflow} overflowing, ${[...probeRows.values()].reduce((s, r) => s + r.length, 0)} style difference(s), ${failures.length} failed step(s) → ${path.relative(process.cwd(), outDir) || '.'}/report.md`);
for (const f of failures) console.error(`live-ui-check: FAILED ${f}`);
// Nothing captured is not a pass: the check has not run (every state skipped, say).
process.exit(failures.length ? 1 : n.captured ? 0 : 2);
