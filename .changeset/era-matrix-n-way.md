---
---

Tests only: the two entry-cost suites now read a shared era table (`test/effect/eraMatrix.ts`)
rather than restating the same era facts in their own shape. `EraIsolation.test.ts` becomes a
cross-product over every ordered pair of eras and `EraLaziness.test.ts` an `it.each` over the
table, so a third era is a row rather than another hand-written pair of cases in each suite. The
two scope spellings are generated from a package name instead of listed, since the eras are not
published consistently and a detection group carrying one spelling reads the other era's load as
*no* load — a pass.

The era each build binds is now read from `Ledger.era.ledger`, as `internal/era/eras.ts` already
derives `DEFAULT_LEDGER_ERA`, rather than written as `9`. `EraIsolation`'s unsuffixed-entry case
asserted only that the entry did not reach era 8, so repointing `current.ts` at a new era would
have left it passing with the previous era unchecked; it now requires the bound era's packages to
be present and every other era's to be absent. Nothing a consumer installs changes.

See midnightntwrk/compact-js#61.
