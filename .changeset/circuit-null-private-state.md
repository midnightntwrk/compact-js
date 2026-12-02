---
'@midnightntwrk/compact-js-command': patch
---

`circuit` now accepts an `--input-ps` file holding JSON `null` when the contract's initial private
state is `null`, and hands the circuit that `null` unchanged.

JSON cannot encode `undefined`, so a `null` payload is ambiguous: it is either the faithful
encoding of a contract with no private state, or a file that has lost the state it was meant to
carry. `createInitialPrivateState()` is what tells the two apart, but the guard admitted only
`undefined` — a contract whose initial private state is `null` was rejected by the very file
`deploy` had just written for it, making the deploy → circuit round trip impossible. Two lines
below, `rawPrivateState ?? undefined` then coerced a legitimate `null` to `undefined`, so even an
admitted file reached the circuit as the wrong value.

Contracts whose private state is `undefined` are unaffected: a `null` file still resolves to
`undefined`, and every other contract still gets the same refusal rather than a well-formed intent
built from an invented state.

See midnightntwrk/compact-js#30.
