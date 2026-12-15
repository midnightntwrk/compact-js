---
'@midnightntwrk/compact-js-command': minor
---

feat(compact-js-command): `--ledger-era 10` drives every command on ledger 10, through
`@midnightntwrk/compact-js/v10/effect`. Use it with a `contract.config.ts` that imports `/v10/effect`
and a contract compiled with `compactc --feature-ledger-10` (0.38 or later; without the flag compactc
still targets ledger 9). As with the other eras, a configuration built for a different era is refused,
naming both.

Ledger 10's zswap state files differ from ledger 8 and 9's: the runtime no longer records tree
positions, so `--output-zswap` writes no `currentIndex` and no per-input `mt_index`, and
`--input-zswap` reads that shape. The default era is still 9.

The era registry now reaches each era through `import()` rather than a static import, so an
invocation compiles the WASM of the era it selected plus the bound one, instead of all three. A
third era would otherwise have made every `--ledger-era 9` invocation pay ~12.5 MB of eager
compilation for an era it never asked for. `EraLaziness.test.ts` measures it, in the CLI as in the
library.
