# review-record Backend — Session Log


This log captures **only what `TASK.md` cannot**: workflow lessons, non-obvious gotchas, and judgement calls with rejected alternatives. It is **not** a changelog — files/classes changed live in the task entry.

## When to log

Write an entry ONLY when at least one is true:

1. **Workflow lesson** — a process discovery worth not repeating (e.g. "verify the migration against a fresh DB before pushing — the dev DB was hand-mutated and masked a missing constraint").
2. **Non-obvious gotcha** — a bug/surprise that took real time and isn't apparent from the code (e.g. "the framework only rolls back transactions on unchecked exceptions by default — a checked exception left a half-written record").
3. **Judgement call with rejected alternatives** — a decision whose reasoning isn't self-evident from the diff (e.g. "explicit FK references instead of ORM relationships — to avoid lazy-loading / N+1").

## When NOT to log
- Files/classes/methods created or changed — that's in the task entry.
- Acceptance-criteria recaps or "what shipped" summaries.
- Routine pattern application that follows established conventions.

If you can't answer *"what would a future reader lose if I didn't write this?"*, don't write it.

## Entry Template

```markdown
## [YYYY-MM-DD] - [Decision/Lesson Title]

**Decision / Lesson:** [What was learned or decided — 1-2 sentences]

**Reasoning:** [Why this over the alternative. If a gotcha: what failed and why — name the class, method, wrong assumption.]

**Trigger criterion:** [workflow lesson / gotcha / judgement call]
```

Append entries chronologically before the `_Last Updated:_` line and bump that date.

---

## 2026-11-25 - Finding status `fixed | carded | dropped`: edit v1 in place, no alias for `recorded`

**Decision / Lesson:** The owner replaced `status: fixed | recorded` with `fixed | carded | dropped`, where `carded` requires `ref` and `dropped` requires `reason` (BRIEF revision, TASK-013). It is applied to `review-record.v1.json` itself, and `recorded` becomes invalid with no compatibility alias.

**Reasoning:** Rejected a v2 schema: nothing is tagged or published yet, so no record or consumer depends on v1. A v2 now would ship a v1 that nobody should use. Rejected keeping `recorded` as a deprecated alias: the point of the change is that an unfixed finding must say where it went, and an alias reopens exactly that gap in the contract review-gate will read. After v1 is tagged, neither shortcut is available (ARCHITECT → Contract stability). Gotcha for the build: Ajv `strict` throws `strictRequired` on `then: { required: ['ref'] }` unless the `then` block also declares `properties: { ref: true }`.

**Trigger criterion:** judgement call (one-way door on the public contract) + gotcha

---

_Last Updated: 2026-11-25_
