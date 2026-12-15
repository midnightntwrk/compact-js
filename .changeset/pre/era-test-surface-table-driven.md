---
---

Tests only: the era test surface is now driven by a table rather than by hand-written cases per
era, so a new era is a row instead of a rewrite of each suite.

`compact-js` gained `test/effect/eraMatrix.ts` — one row per era carrying the built entry, the
ledger and runtime package names, the runtime line, the compiled fixture and the scope
dependencies. `EraIsolation` and `EraLaziness` read it for their entry-cost checks;
`DualEraResolution`'s `makeLedgerEightScope()` became `makeScopeFor(era)` and its cases now run
over every era that needs a scope, which is every era bar the one the build binds;
`PnpEraResolution` asserts distinctness across every installed runtime line rather than naming two.
In `compact-js-command`, the era registry's pairings are a table and the handler-distinctness check
covers every pair of selectable eras, while `--ledger-era`'s reconciliation cases are generated per
mismatching era rather than written out for one.

Two things stay deliberately per-era. How a generated contract is *called* — era 8 takes the
runtime's constructor context and flat positional arguments, era 9 an options object — is knowable
only from the emitted artifact, so it lives in a driver looked up by ledger major, and an era
without one fails loudly rather than being skipped. `LedgerEra.test.ts` keeps a describe block per
era, because those are era facts rather than a comparison that needs generalising.

The era each build binds is read from `Ledger.era.ledger` rather than written down. Several suites
gained a control on their own premise: `it.each` over an empty array registers zero cases in vitest
and still reports green, so a table that stopped yielding eras would have emptied them silently.
Nothing a consumer installs changes.

See midnightntwrk/compact-js#61.
