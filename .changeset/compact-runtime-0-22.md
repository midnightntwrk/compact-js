---
'@midnightntwrk/compact-js': major
'@midnightntwrk/compact-js-node': major
'@midnightntwrk/compact-js-command': major
---

**BREAKING CHANGE:** ledger 9 moves to compact-runtime 0.22 (compactc 0.37). The ledger 9 era now
pairs with runtime line `0.22`, still over onchain-runtime-v4, so `Ledger.era.runtime` and
`CompactRuntime.line` on the unsuffixed and `/v9` entries read `'0.22'`. The ledger 8 entry (`/v8`,
runtime 0.16) is unchanged.

To upgrade a ledger 9 project:

- **Recompile with compactc 0.37.** Artifacts built by compactc 0.36 or earlier expect an older
  runtime line and fail runtime 0.22's version check on import.
- **Move your own runtime pins to 0.22.** A compiled contract imports
  `@midnight-ntwrk/compact-runtime` from where its own file lives and accepts no other minor, so a
  recompiled contract fails on import wherever that still resolves to 0.21. Update any direct
  dependency on the runtime, and any scoped alias or nested `node_modules` that gives ledger 9
  artifacts their runtime ("Running both eras in one process" in the README).
- **Compare verifier keys after recompiling.** compactc 0.37 can emit a different circuit for
  unchanged source, and with it a different verifier key; a circuit that calls `mintShieldedToken`
  is one example. A deployed contract still holds the key it was deployed with, so a cross-contract
  call to it fails with `ImplementationMismatch`. For each circuit whose key changed, replace the
  on-chain key with a maintenance update, or redeploy the contract.

Runtime 0.22 lower-cases contract addresses and rejects an invalid one when the circuit context is
built: `CompactRuntime.createCircuitContext` throws a `CompactError`, which
`ContractExecutable.circuit` reports as a `ContractRuntimeError`. The addresses in
`CallResult.calls` and in emitted events, and the keys of `CallResult.gasCosts`, are lower-case
whatever spelling the caller supplied, so lower-case an address before comparing it with one the
runtime reported or looking it up in `gasCosts`. The CLI lower-cases its `contract_address`
argument, and accepts an upper-case contract address as before.
