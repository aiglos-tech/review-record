#!/usr/bin/env node
// structure-check.mjs — do the connections in the code match SYSTEM_MAP.md's "Depends on"? (TASK-148)
// Contract: README.md beside this file → Structure check. Optional Binding: STACK.md → Structure check.
//
//   node adapters/system-map/structure-check.mjs --floorplan <pinned floorplan>/skills/floorplan/scripts
//   node adapters/system-map/structure-check.mjs --graph <graph.json>     # compare a graph already built
//   options: --map SYSTEM_MAP.md
//
// Floorplan's scanner (MIT, never vendored here) finds imports and web calls across stacks without an AI
// step. This script writes its architecture.json FROM the map (one source: the map is never hand-copied),
// runs scan + build into a temporary folder outside the repo, rolls file links up per component and
// prints the differences with "Depends on". It reports; the agent's structural pass decides. Exit 1 on a
// finding, 0 when clean or when Floorplan is missing (the map check still covers the map).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = { map: 'SYSTEM_MAP.md' };
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === '--map' || a === '--floorplan' || a === '--graph') args[a.slice(2)] = process.argv[++i];
  else if (a === '-h' || a === '--help') { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 13).join('\n')); process.exit(0); }
  else { console.error(`unknown argument: ${a}`); process.exit(2); }
}

// ---- the map: parsed by check-map.sh --components, the one reader of the table (principle 5)
if (!fs.existsSync(args.map)) { console.error(`no ${args.map} — nothing to check`); process.exit(2); }
const checkMap = path.join(path.dirname(fileURLToPath(import.meta.url)), 'check-map.sh');
let parsed;
try { parsed = execFileSync('bash', [checkMap, '--components', '--map', args.map], { encoding: 'utf8' }); }
catch (e) { console.error(`check-map.sh --components failed: ${(e.stderr || e.message).toString().split('\n')[0]}`); process.exit(2); }
const comps = parsed.split('\n').filter((l) => l.startsWith('C\t')).map((l) => {
  const [, name, ...rest] = l.split('\t');
  const bar = rest.indexOf('|');
  return { name, paths: rest.slice(0, bar).filter(Boolean), deps: rest.slice(bar + 1).filter(Boolean) };
});
if (!comps.length) {
  console.log(`${args.map} has no Paths column or no components yet, so there is nothing to compare — add them first (adapters/system-map/README.md).`);
  process.exit(0);
}
// Not on the map: resolved by git, the matcher check-map.sh's exclusion uses, so both checks drop the
// same files (tests under a component's globs are not its connections).
const notOnMap = parsed.split('\n').filter((l) => l.startsWith('N\t')).map((l) => `:(glob)${l.slice(2)}`);
let skipped = new Set();
if (notOnMap.length) {
  try { skipped = new Set(execFileSync('git', ['ls-files', '-z', '--', ...notOnMap], { encoding: 'utf8' }).split('\0').filter(Boolean)); }
  catch { console.log('note: git could not list the Not on the map files (not a checkout?), so that line is not applied this time.'); }
}
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'c';
const ids = new Map(); // id -> component name; a repeated slug gets a suffix
for (const c of comps) { let id = slug(c.name), n = 2; while (ids.has(id)) id = `${slug(c.name)}-${n++}`; c.id = id; ids.set(id, c.name); }

// ---- the graph: given, or built by the pinned Floorplan into a temporary folder
let graphFile = args.graph;
let tmp;
if (!graphFile) {
  const fp = args.floorplan && path.resolve(args.floorplan);
  if (!fp || !fs.existsSync(path.join(fp, 'scan.mjs')) || !fs.existsSync(path.join(fp, 'build.mjs'))) {
    console.log(`Structure check: Floorplan's scanner not found${fp ? ` at ${fp}` : ' (no --floorplan given)'}.`);
    console.log('The edges are not checked this time. The map check (coverage) still runs, and the agent judges the edges.');
    process.exit(0);
  }
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'structure-check-'));
  const arch = {
    $schema: 'floorplan/architecture@1',
    project: { name: path.basename(process.cwd()) },
    nodes: comps.map((c) => ({ id: c.id, label: c.name, kind: 'service', paths: c.paths })),
  };
  fs.writeFileSync(path.join(tmp, 'architecture.json'), JSON.stringify(arch, null, 2));
  // --out keeps every file Floorplan writes in tmp; --no-claude-md keeps it from touching CLAUDE.local.md.
  const run = (script, extra) => execFileSync(process.execPath, [path.join(fp, script), process.cwd(), ...extra], { stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    run('scan.mjs', ['--out', path.join(tmp, 'scan.json')]);
    run('build.mjs', ['--out', tmp, '--arch', path.join(tmp, 'architecture.json'), '--scan', path.join(tmp, 'scan.json'), '--no-claude-md']);
  } catch (e) {
    console.log(`Structure check: Floorplan failed (${(e.stderr || e.message).toString().split('\n')[0]}). Edges not checked; the map check still runs.`);
    fs.rmSync(tmp, { recursive: true, force: true });
    process.exit(0);
  }
  graphFile = path.join(tmp, 'graph.json');
}

// ---- roll file links up per component (graph@1: files[].p → .n; links[].a/.b as f:<path> or n:<id>)
const graph = JSON.parse(fs.readFileSync(graphFile, 'utf8'));
if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
const owner = new Map((graph.files || []).map((f) => [f.p, f.n]));
const compOf = (ref) => (ref.startsWith('f:') ? owner.get(ref.slice(2)) : ref.startsWith('n:') ? ref.slice(2) : undefined);
const found = new Map(); // "fromId>toId" -> { kinds: {k: weight}, example }
const offMap = (ref) => ref.startsWith('f:') && skipped.has(ref.slice(2));
for (const l of graph.links || []) {
  if (offMap(l.a) || offMap(l.b)) continue;
  const a = compOf(l.a), b = compOf(l.b);
  if (!a || !b || a === b || !ids.has(a) || !ids.has(b)) continue; // unassigned files are the map check's
  const key = `${a}>${b}`;
  const e = found.get(key) || { kinds: {}, example: `${l.a.replace(/^[fn]:/, '')} → ${l.b.replace(/^[fn]:/, '')}` };
  e.kinds[l.k] = (e.kinds[l.k] || 0) + (l.w || 1);
  found.set(key, e);
}

// ---- compare with Depends on
const byName = new Map(comps.map((c) => [c.name, c.id]));
let findings = 0;
for (const [key, e] of found) {
  const [a, b] = key.split('>');
  const declared = comps.find((c) => c.id === a).deps.includes(ids.get(b));
  if (declared) continue;
  const kinds = Object.entries(e.kinds).map(([k, w]) => `${k} ${w}`).join(', ');
  console.log(`UNDECLARED   ${ids.get(a)} → ${ids.get(b)} (${kinds}) — not in Depends on; e.g. ${e.example}`);
  findings++;
}
for (const c of comps) {
  for (const d of c.deps) {
    const to = byName.get(d);
    if (!to) continue; // an outside service: the scanner sees components only
    if (!found.has(`${c.id}>${to}`)) { console.log(`UNUSED       ${c.name} → ${d} — in Depends on, no connection found in the code`); findings++; }
  }
}
if (!findings) console.log(`✔ the connections in the code match ${args.map}'s Depends on`);
console.log('(Pattern matching: a finding is input to the structural pass, which decides — never a gate by itself.)');
process.exit(findings ? 1 : 0);
