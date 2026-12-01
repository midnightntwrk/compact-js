---
'@midnightntwrk/compact-js': minor
'@midnightntwrk/compact-js-command': minor
---

Ledger 10 era support: `@midnightntwrk/compact-js/v10/effect` and `--ledger-era 10` on the CLI.

The new era pairs `@midnightntwrk/ledger-v10@1.0.0-rc.0` with compact-runtime 0.22 and
`@midnightntwrk/onchain-runtime-v5`. The `/v10/effect` entry publishes the same surface as `/v9/effect` -
`Ledger`, `CompactRuntime`, `ContractExecutable`, the era-free core, and contract log events. Era 8
and era 9 are unaffected.

Type changes from ledger 9 to ledger 10:

- `createProvingTransactionPayload` removed.
- `ContractOperationVersion` and `ContractOperationVersionedVerifierKey` now accept `'v3' | 'v4' | 'v5'`.
- `proofDataIntoSerializedPreimage` and circuit prove-call functions gain optional `inner_proofs?: Uint8Array[]`.
- `ZswapInput.newContractOwned` takes `ShieldedCoinInfo` instead of `QualifiedShieldedCoinInfo`, plus optional `mtIndex?: bigint`.
- `ZswapTransient.newFromContractOwnedOutput` takes `ShieldedCoinInfo`.
- `CONTRACT_OPERATION_VERSION = 'v4'`, `CONTRACT_OPERATION_VERSIONS = ['v3', 'v4', 'v5']`.

`compact-js-command` registers era 10 in its `--ledger-era` option and applies the four handler
factories to the ledger 10 facades. `SELECTABLE_LEDGER_ERAS` widens from `[8, 9]` to `[8, 9, 10]`.
