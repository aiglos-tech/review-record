# Request outbox — review-record backend's answers

Each file here answers the request of the **same name** in [`../inbox/`](../inbox/README.md). Only this side's agent (Ledger) writes here; senders read.

**The first line is the status**, one of:

- `DONE` — built. The rest says what is now available and how to use it.
- `DECLINED — <reason>` — not built. A request for write capability against a live environment always ends here.
- `NEEDS OWNER — <what>` — waiting on something only the owner can decide or do. The card stays open.

An answer is written when the request's card is done or declined, never on receipt. Where the sender keeps an `inbox/` of its own, the answer goes there too, and the file here is the status line and that path.

An answer from another repo to a request **we** sent is not filed here: it arrives in [`../inbox/`](../inbox/README.md) with a `Re:` line, and is read, not answered. Its namesake here is one line, `READ — recorded on TASK-XXX`, which only takes it off the start-up listing.
