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

Runtime 0.22 lower-cases contract addresses and rejects an invalid one when the circuit context is
built. An invalid address surfaces as a `ContractRuntimeError`, and the addresses in
`CallResult.calls` and in emitted events are lower-case whatever spelling the caller supplied, so
lower-case an address before comparing it with one the runtime reported. The CLI lower-cases its
`contract_address` argument, and accepts an upper-case contract address as before.
