# review-record Backend — Test Guide

The test layers, naming conventions, and the "add a module's tests" checklist. Framework: **Vitest**. `CLAUDE.md` points here; don't restate this content there.

## Philosophy

Test **behavior at boundaries**, not implementation detail. The core is pure apart from its injected collaborators, so most tests are fast unit tests with a mocked GitHub client. Every test is deterministic and independent — no network, no shared mutable state, no ordering dependencies. **Every test is seen red before it is trusted green** (brief §5.7).

## Layers & naming

| Layer | Scope | What it uses | Suffix |
|---|---|---|---|
| **Schema** | `schema/review-record.v1.json` | The real validator, fixture records (the brief §2.1 example, invalid variants) | `test/schema.test.ts` |
| **Core unit** | Load, validate, map, publish | **Real** mapper, **mocked** GitHub client and file reader | `test/<module>.test.ts` |
| **Entry point** | `action.ts` / `cli.ts` wiring | Mocked `@actions/core` inputs or argv, mocked client | `test/action.test.ts`, `test/cli.test.ts` |
| **API contract** | The HTTP calls `publish` makes | A mocked GitHub API (e.g. `nock` or a fetch stub), asserting method, path and body | `test/github-client.test.ts` |

> Principle: unit tests mock I/O. Nothing calls the real GitHub API in the suite — the real run on a pull request is a separate, user-run check (brief §5.9).

## Infrastructure

- **No backing services.** No database, no network.
- **Fixtures** in `test/fixtures/` (valid, invalid, stale-sha, huge record) and one builder for records, so tests don't hand-roll the same JSON.
- **The never-fail test:** one test runs every outcome (missing, invalid, valid, stale, API error) and asserts no conclusion is `failure` and the Action never calls `setFailed` (brief §5.5).

## Run commands

```bash
npm test                             # full suite (vitest run)
npx vitest run test/schema.test.ts   # one file
npx vitest                           # watch mode, while building
```

## Priority matrix — what to test vs skip

| Priority | Examples |
|---|---|
| **Critical** | The never-`failure` rule, schema validation (valid and invalid), `output.text` round-trips to the input, stale `head_sha` warning, size truncation, token never in output |
| **Normal** | Summary table content, CLI argument handling, missing-file path |
| **Skip** | `dist/` (generated), trivial type re-exports |

## Checklist — adding a module's tests

1. Happy path + each outcome it can produce (real mapper, mocked client).
2. Each invalid input: it ends in a `neutral` outcome, never a throw that escapes the entry point.
3. If it touches publishing: assert the exact API call against the mock.
4. Run the new test against the code without the change first, and see it fail.

---

_Last Updated: 2026-11-24_
