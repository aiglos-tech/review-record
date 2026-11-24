# review-record Backend

Doc home for the engineering side of review-record. The code lives at the repo root (see [`../STACK.md`](../STACK.md) → Code paths); the public README is the root `README.md`.

TypeScript 5 · Node 20 GitHub JavaScript Action + CLI · bundled with `@vercel/ncc` · Vitest.

## Getting started

```bash
# from the repo root
npm run cli -- validate <file>   # run the CLI
npm test                         # run tests
npm run build                    # typecheck + bundle into dist/ (committed)
```

## Docs for AI assistants

| File | Purpose |
|---|---|
| [`BRIEF.md`](./BRIEF.md) | The build brief and acceptance criteria |
| [`CLAUDE.md`](./CLAUDE.md) | Technical reference, critical rules, conventions |
| [`ARCHITECT.md`](./ARCHITECT.md) | Architect persona, SPEC/BUILD modes, task formats |
| [`TASK.md`](./TASK.md) | Canonical task tracker |
| [`SESSION_LOG.md`](./SESSION_LOG.md) | Decision / lesson log |
| [`TEST_GUIDE.md`](./TEST_GUIDE.md) | Testing architecture |

Start any architecture session by initializing `ARCHITECT.md` (it will read `CLAUDE.md`, `SESSION_LOG.md`, and `TASK.md`).

## Deployment / release

No `infra/` workspace, so release decisions are recorded here. Releases are the owner's: the repo stays private until the owner's release check passes; tagging (`v1`), GitHub releases and the Marketplace listing are User-run ([`../STACK.md`](../STACK.md)).
