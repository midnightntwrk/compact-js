---
'@midnightntwrk/compact-js': minor
'@midnightntwrk/compact-js-command': minor
---

feat: carry ledger 10 inner proofs from execution through to the assembled call

A circuit can verify a proof in-circuit on ledger 10, and compact-runtime-v2 reports those proofs on
its call proof data. Neither package surfaced them, so a call built for such a circuit was missing
them — and because the ledger's parameter is optional, it was missing them *silently*: the call
assembled cleanly and failed only on chain. Circuits that do not use `inner_proof` were unaffected,
which is why the gap was easy to miss.

- `@midnightntwrk/compact-js` exposes them on `ContractCallPrivate` as `innerProofs`, for every call
  in the tree rather than only the root — a callee's circuit can verify a proof too.
- `@midnightntwrk/compact-js-command`'s `circuit` command forwards them to `ContractCallPrototype`.

`innerProofs` is a plain `readonly Uint8Array[]` and is **not** optional. A line with no
`inner_proof` instruction reports none, and that is normalised to an empty array, so consumers can
read it without first testing which era produced the call.

The list is never filtered. An `inner_proof` whose guard was false still contributes an entry, which
may be empty, and the ledger matches entries to instructions by position — so dropping the empty one
would shift every later proof onto the wrong instruction.

Ledger 8 and 9 are untouched in practice: their `ContractCallPrototype` takes ten arguments and
ledger 10's takes eleven, so the eleventh is supplied only when there is something to supply, and
those eras' calls are built exactly as they were before.

What this does **not** do is make the commands able to drive ledger 10. `EncodedZswapLocalStateSchema`
still requires the `currentIndex` and `mt_index` fields compact-runtime-v2 no longer produces, so a
ledger 10 zswap state cannot round-trip through the commands until #143 lands. That, plus the absent
era 10 fixtures (#62), is why the end-to-end case — a ledger 10 circuit using `inner_proof` reaching
a submittable call — is not yet exercised. What is covered: compile-time conformance pinning which
runtime lines report inner proofs, type tests on the public shape, a real era 9 execution showing the
empty normalisation on every call in a tree, and unit tests on the argument the command appends.
