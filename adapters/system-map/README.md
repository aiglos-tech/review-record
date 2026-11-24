# adapters/system-map — does the map still cover the code?


**Binding** for the [system structure gate](../../WORKFLOW.md#system-structure-self-review--before-human-approval)'s agent pass, whose first check is "every component on the map exists in the code, and every significant one in the code is on the map". This script makes that **coverage** half mechanical. It knows no language: it reads the globs in [`SYSTEM_MAP.md`](../../SYSTEM_MAP.md) and matches them with `git ls-files`. **It reports; the agent decides** what a component is and where an unclaimed file belongs.

```bash
bash adapters/system-map/check-map.sh                    # every side's declared code paths
bash adapters/system-map/check-map.sh --side backend     # one side's
bash adapters/system-map/check-map.sh --docs --side backend   # stale paths in backend/CLAUDE.md + ARCHITECT.md
```

Run from the repo root. It reads tracked files only and writes nothing. Exit **1** on a finding, **0** when clean.

## What it reads

- **`SYSTEM_MAP.md` → Components**, the **Paths** column: each component's globs (`backend/src/orders/**`, a file by name). A map without the column gets a hint and exit 0.
- **`**Not on the map:**`** under the table: globs the map leaves out on purpose (tests, assets, generated files).
- **`**Outside services:**`** under the table: names `Depends on` may use that are not components (a payment provider, an auth service).
- **`STACK.md` → Code paths**: the scope. Files outside the declared code paths are never "unclaimed". A row still reading `e.g.` is unfilled; with no filled row, every tracked file is in scope, and it says so.

## What it reports

| Line | Meaning |
|---|---|
| `GONE` | A component whose globs match no tracked file — gone from the code, or its paths are wrong |
| `UNCLAIMED` | A folder of files no component claims, with a count (a file at the repo root is named as itself) — a component missing from the map, or a glob to widen, or a line for **Not on the map** |
| `OVERLAP` | A file two components claim **equally**. The most specific glob wins (the longer literal prefix), so a component nested inside another is not an overlap |
| `UNKNOWN DEP` | A `Depends on` name that is neither a component nor an outside service |

**Edges are not checked here.** Whether A really calls B needs a parser per language, and this script parses nothing. The optional [Structure check](#structure-check--the-edges-optional) below does; without it, the agent's pass judges the edges.

## `--docs` — stale paths in a side's persona docs

The yes/no half of [`persona review`](../../skills/persona-review/SKILL.md)'s "paths that are stale". It reads the side's `CLAUDE.md` and `ARCHITECT.md`, takes every backticked token shaped like a repository path, and reports one that exists from neither the side's folder, nor the root, nor as the end of a tracked path (docs often write paths relative to an app's own folder).

**Path-shaped** means it has a slash, and either starts at a known root (a doc home, or a code path declared in `STACK.md` → Code paths, from the root or from the side's folder) or ends in a file name with an extension (`app/old/page.tsx`). So import paths (`next/navigation`), phrases (`async/await`, `OFFSET/LIMIT`) and **bare names** (`route.ts`, `PascalCase.tsx`) are never checked: a name alone cannot be told apart from a convention or an example. Also skipped: placeholders (a name in double braces, `<…>`), globs, URLs, emails, templated strings (`${…}`, `{…}`), package names (`@scope/x`), URL routes (`/x`), commands with spaces, and gitignored paths (`.env`, documented but never committed).

**A path cited on purpose as gone** is marked in plain text right after its backticks — `` `scripts/sync.js` (removed in TASK-12) `` — and is not reported. What is left still needs the agent's eye: an example path in prose (`path/to/file.tsx`) is reported like a real one.

## Structure check — the edges (optional)

`structure-check.mjs` compares the connections in the code with each component's **Depends on**. It uses [Floorplan](https://github.com/haydenschmitty/floorplan)'s scanner (MIT), which finds imports and web calls across many stacks with no AI step and no tokens. **Floorplan is never shipped with the workflow**: you install a pinned copy and name it.

```bash
git clone https://github.com/haydenschmitty/floorplan ~/tools/floorplan && git -C ~/tools/floorplan checkout 70be3f4
node adapters/system-map/structure-check.mjs --floorplan ~/tools/floorplan/skills/floorplan/scripts
```

**Pinned: Floorplan `70be3f4` (release 0.6.3).** The script reads Floorplan's `graph.json` (`floorplan/graph@1`), which is not a published contract, so another version may break it. Upgrading is a deliberate step: move the pin, run this folder's test with `FLOORPLAN_SCRIPTS` set, and update this line. At `70be3f4`, `scan.mjs` and `build.mjs` spawn only `git` and make no network calls.

**What it does:** it writes Floorplan's `architecture.json` **from** `SYSTEM_MAP.md` (each component, its Paths), runs `scan.mjs` and `build.mjs` into a temporary folder outside the repo (with `--no-claude-md`, so nothing is written into the project), rolls the file-to-file links up per component, and prints:

| Line | Meaning |
|---|---|
| `UNDECLARED` | A → B connects in the code (imports, web calls, with counts and an example file) but A's **Depends on** does not list B |
| `UNUSED` | A's **Depends on** lists B, and no connection was found |

Outside services are not checked: the scanner sees components only. Links from files no component claims are left to the map check, and links from or to a file under **Not on the map** are not counted: both checks drop the same files, resolved by git from the same line.

**Noise:** the scanner works by pattern matching, so a finding is input to the agent's structural pass, which decides. It is never a gate by itself. One false `UNUSED` it cannot avoid: code that uses another component **without an import**, such as Java classes in one package, leaves nothing to match. Read an `UNUSED` between components that share a package or namespace in the code before acting on it. **Floorplan missing:** the script says so and exits 0; the map check still covers the map.

Recorded in [`STACK.md`](../../STACK.md) → Commands → **Structure check**, or `none`.

## Test

```bash
bash adapters/system-map/check-map.test.sh
bash adapters/system-map/structure-check.test.sh   # end to end too with FLOORPLAN_SCRIPTS=<pinned copy>/skills/floorplan/scripts
```
