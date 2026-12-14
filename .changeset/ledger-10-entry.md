---
'@midnightntwrk/compact-js': minor
'@midnightntwrk/compact-js-command': minor
---

feat(compact-js): adds `@midnightntwrk/compact-js/v10` and `/v10/effect`, era-pinned entries for
ledger 10, bound to `@midnightntwrk/ledger-v10` and `@midnightntwrk/compact-runtime-v2`. They carry
the same surface as every other era entry, contract events included, and like `/v8` and `/v9` they
bind their era directly rather than following whichever era the build binds — so importing `/v10`
means ledger 10 whatever the unsuffixed entry resolves to. The unsuffixed entry is unchanged and
still speaks ledger 9.

The compact-runtime republication is what made this possible and what shapes it. The runtime now
ships under versioned names, and `compact-runtime-v1` (ledger 9, over onchain-runtime-v4) and
`compact-runtime-v2` (ledger 10, over onchain-runtime-v5) are **both** version 0.23 — so a line
number no longer says which runtime an era means. `Ledger.era` therefore gains a `runtimePackage`
member alongside `runtime`, and that is what the two seams are now reconciled on. Code reading
`Ledger.era.runtime` keeps working; code that needs to tell two 0.23 lines apart should read
`runtimePackage`.

For consumers compiling contracts, the practical change is that era no longer has to be arranged
through module resolution. compactc 0.38 emits an import naming the runtime's package major, so a
ledger 10 artifact asks for `@midnightntwrk/compact-runtime-v2` by name and resolves its own era
wherever it sits. The nested-`node_modules` or bundler-alias recipe is still required for ledger 8,
whose compactc emits the unsuffixed specifier, and is still pinned by the resolution test suites.

Verifier keys are held at ledger 10's new `'v5'` slot, the one carrying `verifier-key[v8]` headers.
That is the slot compactc `0.38.0-rc.0 --feature-ledger-10` emits into, so it is the only version a
ledger 10 artifact can be held at; ledger 9's `'v4'` slot (`verifier-key[v7]`) rejects them
outright. The entry still *recognises* keys held at the two older slots, which is what
`contractOperationVersionOf` needs in order to name the right version when a maintenance update
removes one.

Both new dependencies are release candidates at this version (`compact-runtime-v2@0.23.0-rc.0` over
`onchain-runtime-v5@5.0.0-rc.0`), so `/v10` should be treated as provisional until they go GA.

**Inner proofs are carried through, which changes both packages.** A circuit can verify a proof
in-circuit on ledger 10, and compact-runtime-v2 reports those proofs on its call proof data.

- `@midnightntwrk/compact-js` exposes them on `ContractCallPrivate` as `innerProofs`, for every
  call in the tree rather than only the root — a callee's circuit can verify a proof too.
- `@midnightntwrk/compact-js-command`'s `circuit` command forwards them to `ContractCallPrototype`.

`innerProofs` is a plain `readonly Uint8Array[]` and is **not** optional: a line with no
`inner_proof` instruction reports none, and that is normalised to an empty array. So consumers can
read it without first testing which era produced the call. The ledger's eleventh constructor
argument is supplied only when there is something to supply, because ledger 8 and 9 take ten — on
those eras the call is built exactly as it was before this change.

The list is never filtered. An `inner_proof` whose guard was false still contributes an entry,
which may be empty, and the ledger matches entries to instructions by position.

**The commands cannot yet drive ledger 10.** Not included:

- The CLI's `--ledger-era 10`, which still selects 8 or 9.
- `compact-js-command`'s zswap local state codec. `EncodedZswapLocalStateSchema` still requires the
  `currentIndex` and `mt_index` fields that compact-runtime-v2 no longer produces, so a ledger 10
  zswap state cannot round-trip through the commands until #143 makes that schema an era argument.
  This is what stops the inner-proof path above from being exercised end to end today.
- The ledger 10 test fixtures, which await a GA compactc targeting the era.
