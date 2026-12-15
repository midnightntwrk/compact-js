---
---

Internal only: the CLI's zswap local state schema is now an argument each era passes to the `circuit` and `deploy`
handlers, rather than one schema every era shares. Ledgers 8 and 9 pass `EncodedZswapLocalStateWithTreePositionsSchema`,

the shape both write today, so no state file changes. `EncodedZswapLocalStateSchema` now names the shape without tree
positions — no `currentIndex`, and inputs without `mt_index` — which the ledger 10 runtime line records from
LFDT-Minokawa/compact#997 on, for era 10's command binding to pass.

