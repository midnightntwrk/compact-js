---
'@midnightntwrk/compact-js': minor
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

Both new dependencies are release candidates at this version (`compact-runtime-v2@0.23.0-rc.0` over
`onchain-runtime-v5@5.0.0-rc.0`), so `/v10` should be treated as provisional until they go GA.

Not included: the CLI's `--ledger-era 10`, which still selects 8 or 9, and the ledger 10 test
fixtures, which await a GA compactc targeting the era.
