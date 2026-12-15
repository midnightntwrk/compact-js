---
'@midnightntwrk/compact-js': patch
---

The ledger 10 era binding lands, ahead of the era's compact-runtime half. `internal/ledger/v10.ts`
joins `internal/ledger/conformance.ts`, so it is presence- and relationship-checked on every build
even though nothing points at it yet — which is what step 4 of the era playbook means by "whether
or not anything points at it yet". No new entry, no new public API: `/v8`, `/v9` and the unsuffixed
root are untouched, and both `current.ts` files still bind era 9.

Era 10 pairs with onchain-runtime-v5, not with the bound 0.22 line. That is the ticket's open
question, and it is settled by the packages rather than by inference: ledger 10 round-trips
`ContractState` with onchain-runtime-v5 in both directions and rejects 0.22's
`contract-state[v8]` header outright. `LedgerEra.test.ts` pins the rejection, so a later attempt to
pair era 10 with 0.22 fails with the reason attached rather than at a consumer's first conversion.

No `@midnight-ntwrk/compact-runtime` over onchain-runtime-v5 is published — 0.22.0 is the newest,
and compactc 0.37 still states it targets a ledger 9 chain. `EraPairing`'s `10: '0.23'` is
therefore a placeholder for a line that does not exist, which is also why this change stops where
it does: `makeConversions` takes both halves, so era 10's three facades, its `/v10` entries and the
CLI's era all wait on that release.

The CMA signature-scheme allowlist was re-verified against ledger 10's own primitives rather than
copied from v9. `schnorr` and `ecdsa` each round-trip `signData` → `signatureVerifyingKey`, their
verifying keys agree with onchain-runtime-v5's, and an unlisted scheme is rejected by the ledger
itself — so the allowlist is a cache of something checked, not an assumption.

The era inserts verifier keys at `'v4'`, not at the `'v5'` slot ledger 10 adds. `'v5'` holds
`verifier-key[v8]`, which no released compactc emits, so inserting there would reject every
artifact that exists today. All three slots are in `CONTRACT_OPERATION_VERSIONS`, because that list
is what a removal is resolved against and naming a version a contract does not hold fails the whole
maintenance update on chain.

See midnightntwrk/compact-js#60.
