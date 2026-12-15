---
---

Tests and CI configuration only: era 10's fixture and CI wiring is in place but **dormant**, so
shipping the era is a handful of edits rather than new scaffolding under hard-fork time pressure.

`compact-js` gains `test/era10/`, a `vitest.era10.config.ts` project, a `test-ledger-era-10` script
with its `turbo.json` task, and a `10` leg in CI's `ledger-era` matrix that is `exclude:`d rather
than absent — so the dormant era is visible where the shipped ones are listed instead of being
remembered elsewhere. `test/era10/` is excluded from the default project for the same reason
`test/era8/` is: each era reports through its own leg.

Nothing can be compiled yet, because no compactc targets ledger 10. Rather than invent a version,
`COMPACTC_VERSION` in `test/era10/era10.ts` is the single switch the whole scaffold reads, and the
`compact-v10` script fails with a message naming it. The fixture suites skip while it is unset.

That skipping is a deliberate exception to the rule `test/era8/Fixtures.test.ts` exists to enforce
— a shipped era proves it has evidence instead of skipping quietly — so it is bounded by a
coherence check that always runs and fails in *both* directions: fixtures present without a pinned
version, or a pinned version without fixtures. Era 10 therefore cannot be half-enabled and left
reporting green, and setting the version alone turns the suite into era 8's equivalent.

`vitest.era10.config.ts` deliberately carries no `resolve.alias`. Which one it needs depends on
whether era 10 pairs with a new compact-runtime line or reuses the bound one — `EraPairing` permits
either, and #60 settles it. #62's own wording ("point at the 0.22 line") predates era 9's move onto
0.22 and cannot be right as written. Nothing a consumer installs changes.

See midnightntwrk/compact-js#62.
