---
'@midnightntwrk/compact-js': minor
---

`ContractExecutable.removeContractOperation` now emits a single `VerifierKeyRemove`, at the
operation version the contract actually holds the circuit's key at, instead of one per version the
era can hold a key at.

5.0.0 swept every version on the premise that the ledger accepts removing a version a contract does
not hold. It does not. Every `SingleUpdate` in a `MaintenanceUpdate` shares one fallible segment,
so the removal of the absent version failed the whole update: on ledger 9 the maintenance
transaction was recorded as `FailFallible` and the key stayed. That hit any contract holding one
key — a contract compiled with compactc 0.36 holds `v4` only and sank on the `v3` removal, one
compiled earlier holds `v3` only and sank on the `v4` removal — which is to say nearly all of them.
Ledger 8 was never affected: it has one version, so its sweep was already a single removal.

`ContractOperation` carries no version, so the version is recovered from the held key itself.
Ledger 9 files a key in the slot its header tag names and rejects every other pairing (`v3` holds
ZKIR v2 / `verifier-key[v6]`, `v4` holds ZKIR v3 / `verifier-key[v7]`), so wrapping the key answers
the question `ContractOperation.verifierKey` cannot. This keeps 5.0.0's fix for
midnightntwrk/compact-js#68: a pre-0.36 contract is removed at `v3`, not at the era's insert
version, so its circuit is no longer left callable.

It also corrects the record on #68. That defect was described as a silent no-op in which the removal
"cleared an empty slot" and the caller paid for a transaction that did nothing. Applying such an
update to a ledger shows otherwise: naming an absent version has always been rejected, so the
transaction failed rather than succeeding emptily. The circuit stayed callable either way, but the
failure was never silent.

What #68 reported beyond that is unchanged and still open. `ContractOperation.verifierKey` exposes
only the latest version's key and the ledger offers no way to enumerate the rest, so a contract
holding keys at several versions — deployed on one proof system and upgraded on another — needs one
removal per version, each built from freshly read state. A single call clears the latest.

`Ledger.contractOperationVersionOf(verifierKey)` is new on every era entry and is what the removal
reads; it returns `undefined` for a key at no version the era can hold, which
`removeContractOperation` reports as a `ContractConfigurationError` rather than a defect.
`Ledger.contractOperationVersions()` is unchanged, but no longer describes what a removal sweeps.

See midnightntwrk/compact-js#111.
