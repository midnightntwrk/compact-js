---
---

Internal only: the CLI's zswap local state schema is now an argument each era passes to the `circuit` and `deploy`
handlers, rather than one schema every era shares. Ledgers 8 and 9 pass `EncodedZswapLocalStateWithTreePositionsSchema`,
the shape both write today, so no state file changes. `EncodedZswapLocalStateWithoutTreePositionsSchema` is the shape
without tree positions — no `currentIndex`, and inputs without `mt_index` — which the ledger 10 runtime line records
from LFDT-Minokawa/compact#997 on, for era 10's command binding to pass. `EncodedZswapLocalStateSchema` is gone rather
than reused for either shape, so code written against its old meaning fails to compile instead of silently changing
which shape it writes.

`AssertNoZswapKeyDrift` now compares key sets recursively, so a field added inside an input or output — where
`mt_index` itself lives — fails the build rather than being stripped from every written state file.
