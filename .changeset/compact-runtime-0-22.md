---
'@midnightntwrk/compact-js': major
'@midnightntwrk/compact-js-node': major
'@midnightntwrk/compact-js-command': major
---

**BREAKING CHANGE:** ledger 9 moves to compact-runtime 0.22 (compactc 0.37). The ledger 9 era now
pairs with runtime line `0.22`, still over onchain-runtime-v4, so `Ledger.era.runtime` and
`CompactRuntime.line` on the unsuffixed and `/v9` entries read `'0.22'`. Contracts compiled by
compactc 0.36 or earlier expect runtime 0.21 and fail its version check on import; recompile them
with compactc 0.37. The ledger 8 entry (`/v8`, runtime 0.16) is unchanged.
