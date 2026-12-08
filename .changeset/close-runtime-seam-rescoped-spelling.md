---
---

Lint configuration and tests only: the compact-runtime seam now covers both scope spellings, and
both seams are tested rather than assumed.

`@midnightntwrk/compact-runtime` — the rescoped twin of `@midnight-ntwrk/compact-runtime` — was
published on 2026-12-01, and `RUNTIME_SEAM_PATTERN` listed only the hyphenated name. For a week any
module under `src/` could bind a compact-runtime line directly under the second name and pass lint,
which is the one thing the seam exists to prevent. Its companion `no-restricted-syntax` selector
had the same gap, so `await import('@midnightntwrk/compact-runtime')` was open too. The ledger seam
was never affected: it already matched both scopes with `@midnight-?ntwrk`, which the runtime
selector now does as well.

The deeper problem was that nothing exercised either seam — both rules were configuration that
looked right. `scripts/test/eslintSeams.test.ts` lints fixture sources as a matrix of file kind ×
restriction × import form: one row per override block in the config, plus the CLI and node packages
that only ever see the base block, each row declaring whether it is held to the ledger seam, the
runtime seam and the `dist` restriction, and each cell checked for both a static and a dynamic
import.

The matrix shape is what the second failure mode needs. Flat config *replaces* a rule's options
wholesale rather than merging them, so every override block has to re-state each restriction it is
not the binding for — and a block that drops one leaves no trace at the call site. Three mutations
confirm the suite discriminates rather than passing by construction: removing the rescoped spelling
fails only the rescoped cells; making the test block's `no-restricted-imports` `'off'` fails only
its two `dist` cells; deleting the ledger binding's `no-restricted-syntax` re-statement fails only
that row's four dynamic-ledger cells, where the base block's selector then reaches a binding that
is supposed to be exempt.

The one gap is asserted rather than hidden: an npm alias the pattern has not been told about is
*not* caught, because an alias shares no prefix with the package it points at. `compact-runtime-
ledger8` is listed by name for that reason, and the test pins the next one being unguarded as a
decision to revisit rather than something to rediscover.

The test runs under `yarn test-scripts`, which CI already invokes, so a future era package or npm
alias that is added to one rule and not the other is caught at the point it is added. Nothing a
consumer installs changes.
