---
'@midnightntwrk/compact-js': minor
---

The `Ledger` facade gains seven guarded transaction-composition members, on every era entry:
`transactionFromParts`, `transactionFromPartsRandomized`, `proveTransaction`,
`setTransactionGuaranteedOffer`, `setIntentDustActions`, `setIntentGuaranteedUnshieldedOffer`
and `setIntentFallibleUnshieldedOffer`. Each returns an
`Effect<_, ContractRuntimeError>` rather than throwing, which the re-exported ledger classes do not.

The ledger takes these parts as `JsValue` and discards a failed downcast, so a handle built by a
second instantiation of the ledger — the ordinary shape of a dApp that also holds a wallet SDK — is
dropped with no throw and no type error. `Intent.dustActions` carries the intent's fee payment, so
the result is a transaction that looks composed and is unfunded. Each member above performs the
call and reads the slot back, failing with a `ContractRuntimeError` naming the member when the value
did not land.

The four `set…` members change their argument in place, as the ledger's own setters do — there is no
copy — and a failed write is not destructive: a handle from another instantiation is rejected before
anything is written, and if the ledger discards one that passed that check, the slot's previous
value is put back before the failure surfaces. That matters most for `setIntentDustActions`, since
the ledger *clears* a slot it refuses to fill: a caller that catches the error and reuses the intent
would otherwise be holding one whose fee payment is gone.

`proveTransaction` guards the other half of the same problem: compact-runtime declares a `CostModel`
identical to the ledger's, and `Transaction.prove`'s own parameter accepts either, so passing the
wrong one previously rejected inside WASM. It is checked by class before the call, and the proving
promise is wrapped so a rejection reaches the error channel instead of surfacing as an unhandled
rejection.

The ledger classes are still re-exported unchanged, so this does not stop a consumer calling
`tx.prove(…)` or assigning `intent.dustActions` directly — build composition values from the same
entry you execute with, and reach for these members when a handle arrives from elsewhere.
`Transaction.addIntent` and `Transaction.addZswapOffer` discard a foreign handle in the same way and
are deliberately **not** wrapped: both merge into an existing transaction, where a native merge can
leave every observable unchanged, so a read-back guard there would pass on the case it exists to
catch.
