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

_No entries yet._

---

_Last Updated: YYYY-MM-DD_
