# Adding a new era

The step-by-step for introducing a ledger generation and its paired compact-runtime line — worked
here as **ledger 10 paired with runtime 0.23**.

Read [the era seams](architecture.md) first. Every step below assumes the central idea: *an era is
an argument, not a module path.* Nothing in these files is era logic; they are the era arriving as
a parameter.

## Where era 10 currently stands

Steps 1, 2 and the ledger half of step 4 are **done**. Step 8 is scaffolded and **dormant**.

Everything else waits on upstream. Era 10 pairs with onchain-runtime-v5 — ledger 10 round-trips
`ContractState` with it and rejects 0.22's `contract-state[v8]` header — and no compact-runtime over
v5 is published. So `'0.23'` in `EraPairing` is a placeholder for a line that does not exist yet,
and until it does there is no runtime binding to pass `makeConversions`. Steps 3, 5, 6, 9 and 10
cannot start.

`internal/ledger/v10.ts` is finished and conformance-checked regardless — which is precisely the
point of step 4's "whether or not anything points at it yet".

## The steps

### 1. Extend the era model

Extend the `LedgerMajor` and `RuntimeLine` unions in `internal/era.ts`.

### 2. Create the ledger binding

Create `internal/ledger/v10.ts` mirroring `v9.ts`:

- the curated re-export list;
- its own `CONTRACT_OPERATION_VERSION`;
- its own `CONTRACT_OPERATION_VERSIONS` — **every** version the era can hold a key at, including
  older ones. `contractOperationVersionOf` searches them to decide which version a removal names,
  and the ledger fails the whole maintenance update if it names one the contract does not hold
  ([#111](https://github.com/midnightntwrk/compact-js/issues/111));
- an `Era` descriptor declaring the paired `runtime: '0.23'`, with a **re-verified** CMA
  signature-scheme allowlist.

> [!WARNING]
> Verify each signature scheme end-to-end before listing it in the allowlist. Do not copy the
> previous era's list on the assumption it carries over.

### 3. Create the runtime binding

Create `internal/runtime/v0_23.ts` mirroring `v0_22.ts`: the curated re-export list and its `line`.

### 4. Register both in conformance

Register the bindings in `internal/ledger/conformance.ts` and `internal/runtime/conformance.ts`.
Presence and the relational checks (`LedgerBindingViolations` / `RuntimeBindingViolations`) then
fail the build for the new era **whether or not anything points at it yet**. This is what lets an
era be developed against the contract before it ships.

### 5. Create the era's three facades

`internal/era/v10Ledger.ts` and `internal/era/v10Runtime.ts`, mirroring the v9 pair — a curated type
re-export list, `makeConversions(V10, V0_23)`, and `tryConvert` / `tryRuntime`.

Then `internal/era/v10Executable.ts`: `makeExecutable(Ledger, Runtime)` plus the type aliases that
instantiate `internal/executable.ts` for the pair.

### 6. Add the entry points

Add `./v10` and `./v10/effect` to `package.json` `exports`, and mirror the `src/v10/` entry files on
`src/v9/`. Extend `LedgerEra.test.ts` and `test/typetests/effect/EraExecutable.tst.ts`.

Then extend the two **entry-cost** suites, which keep an era-suffixed entry from quietly costing a
consumer every era:

| Suite | Measures |
| --- | --- |
| `EraIsolation.test.ts` | The built ESM import graph — what a **bundler** would follow |
| `EraLaziness.test.ts` | `WebAssembly.Module` compilations in a child process — what a **process** actually pays |

Both need the new era listed, and the second needs its ledger and onchain-runtime package names —
**including the scope spelling, which is not consistent across eras.**

Those two measure what an entry *costs*. What it *offers* is `internal/era/conformance.ts`, where
the new entry joins the four surface unions. From that point the era shares every value export with
the others or names the difference in `EraGatedEntryName` with the era fact behind it
([#65](https://github.com/midnightntwrk/compact-js/issues/65)).

Its type-only counterpart — since `keyof` cannot see an `export { type … }` — is
`EraSurfaceParity.test.ts`: add the era to `ERA_SOURCES`, plus an `ERA_GATED` entry for any type it
withholds.

### 7. Repoint the bound era

Repoint **both** `internal/ledger/current.ts` and `internal/runtime/current.ts`.

`CompactRuntime.test.ts` fails a half-completed swap: it checks the `Ledger.era.runtime` ↔
`CompactRuntime.line` pairing and anchors `line` to the installed package's `versionString`.

This moves the **unsuffixed** entry only — every `/v<N>` entry binds its own era directly, so none
of them follows the swap.

> [!NOTE]
> `ContractLog.ts` was the one exception and is no longer. It reads an era-*free* `LogEvent` — the
> structural minimum it decodes — and recovers the caller's own event type by inference, so a new
> line's events fit it without it moving. `internal/runtime/conformance.ts` asserts each
> events-capable line still satisfies that minimum. **If the new line's `LogEvent` fails there,
> widen the minimum; do not re-point `ContractLog` at a binding.**

### 8. Per-era fixtures

Add a `compact-v10-*` script pinned to that era's compactc, extend `test/era8/Fixtures.test.ts`'s
equivalent for the new era, and add a vitest project whose alias points
`@midnight-ntwrk/compact-runtime` at the new line if it is not the bound one.

Era 10's half is **already scaffolded and dormant**, so shipping it is editing rather than building:

1. Set `COMPACTC_VERSION` in `compact-js/test/era10/era10.ts`.
2. Replace the placeholder `compact-v10` script in `compact-js/package.json` with the real
   `fetch-compactc` / `run-compactc` pair mirroring `compact-v8`. The version is repeated per
   script, as era 8's is; `Fixtures.test.ts` checks they agree with step 1 rather than trusting
   review to catch a mismatch.
3. Add `build-compact-v10` (`node ../scripts/compact-if-stale.mjs compact-v10`) and chain it into
   `compact-js`'s `build`, beside `build-compact-v8`. The fixtures are **not** committed —
   `managed-v*/` is gitignored — so `build` is what produces them, in CI and locally alike. Prepend
   `yarn build-compact-v10` to `test-ledger-era-10` too, as era 8's script does.
4. Give `vitest.era10.config.ts` the runtime alias — only if era 10 pairs with a line other than the
   bound one, which [#60](https://github.com/midnightntwrk/compact-js/issues/60) decides.

`test/era10/Fixtures.test.ts` carries a coherence check that always runs, so the era cannot be
half-enabled: fixtures without a pinned version, or a pinned version without fixtures, both fail.

### 9. Give the CLI the era

Add `compact-js-command/src/effect/internal/era/v10.ts` — the four `makeHandler` factories applied
to `/v10/effect`'s two facades, plus that era's `EraCapabilities`. List `10` in
`internal/era/eras.ts`, and add the entry to `registry.ts`; `satisfies Record<SelectableLedgerEra,
EraCommands>` fails the build if either half is missing.

Extend `LedgerEraOption.test.ts` and `EraSelection.test.ts`.

**Nothing in the handlers changes** — they take the era as an argument.

### 10. Give the era a CI leg

Each shipped era runs as its own matrix leg of `ledger-era` in `.github/workflows/ci.yaml`, driven
by a `test-ledger-era-<N>` script in each package that has one, and a matching `turbo.json` task.
Add `10` to that matrix and the scripts it calls; the aggregate `yarn test` is just the era scripts
in sequence, so it follows automatically.

Era 10's leg, task and script already exist — the matrix entry is present but `exclude:`d, so
switching the era on is **deleting that `exclude:`** rather than adding a leg.

A package with no surface for the era simply omits the script; turbo skips it, which is how
`compact-js-node` currently sits out era 8.

### 11. Move the default — only if step 7 moved

`DEFAULT_LEDGER_ERA` (`internal/era/eras.ts`) is deliberately the era an unsuffixed
`contract.config.ts` gets.

> [!WARNING]
> Changing it changes the meaning of **every existing configuration**. Move it only if step 7 moved
> the bound era.
