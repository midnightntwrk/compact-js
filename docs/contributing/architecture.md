# Architecture: the era seams

The single most important idea in this codebase. Read this before changing anything under
`compact-js/src/effect/internal/`.

If you only need the user-facing view of eras — which entry to import, what `--ledger-era` does —
read [the eras guide](../guides/eras.md) instead. This page is about how the code is organised to
make that possible.

## The problem

An **era** is a ledger generation *and* the compact-runtime line paired with it. They bump together:

```
ledger 9  ↔  compact-runtime 0.22  ↔  onchain-runtime-v4
ledger 8  ↔  compact-runtime 0.16  ↔  onchain-runtime-v3
```

Two eras must be able to be **live in one process** — a consumer reading cross-era history needs to
decode ledger 8 state beside ledger 9 state. So "which era" cannot be a property of the build. It
has to be a property of the call.

## Two seams

Each half of an era has its own seam, and a swap always touches both.

| Seam | Facade | Only these may import the vendor package directly |
| --- | --- | --- |
| Ledger | `src/effect/Ledger.ts` | `src/effect/internal/ledger/` |
| Runtime | `src/effect/CompactRuntime.ts` | `src/effect/internal/runtime/` |

ESLint's `no-restricted-imports` enforces both; tests are exempt. The shared era model —
`LedgerMajor`, `RuntimeLine`, the `Era` descriptor — lives *above* both seams in
`internal/era.ts`, because it belongs to neither.

Ledger calls that cross the WASM boundary go through `Ledger.tryConvert` (the CLI knows it as
`tryLedger`, from `makeIntents(ledger)` in `internal/command.ts`), so a rejection surfaces as a
typed `ContractRuntimeError` rather than as a defect.

## An era is an argument, not a module path

This is the load-bearing sentence.

The things that do era work take their bindings **as parameters** and live above both seams:

- the state conversions — `internal/ledger/conversions.ts`
- contract execution — `internal/executable.ts`
- the boundary wrapper — `internal/boundary.ts`
- the CLI's four command handlers — `compact-js-command/src/effect/internal/*Command.ts`

The facades are *applications* of those factories:

```
internal/executable.ts          ← the factory, era-free
   │
   ├── effect/ContractExecutable.ts        applied to whatever current.ts binds
   ├── internal/era/v8Executable.ts        applied to the pinned ledger 8 pair
   └── internal/era/v9Executable.ts        applied to the pinned ledger 9 pair
```

So an era entry **selects** an era rather than labelling the bound one, and both can be live at
once. Types follow the same rule: every era-varying type in the public API is *derived from the
binding arguments* rather than declared per era.

> [!IMPORTANT]
> The failure mode this prevents is subtle. If `/v9/effect` merely re-exported the bound facades, it
> would be an alias for whatever `current.ts` points at — so advancing the bound era would silently
> turn `/v9` into an entry for a different era, and the `/v9`-versus-root parity tests would pass,
> because they would be comparing an alias with its own target.

## The CLI repeats the pattern one package out

`compact-js-command/src/effect/internal/era/` holds:

| File | Role |
| --- | --- |
| `binding.ts` | The contract handlers are written against — `CommandLedger`, `CommandRuntime`, `CommandExecutable`, `EraCapabilities` |
| `v8.ts`, `v9.ts` | One application per era, built from the era-**pinned** library entries |
| `eras.ts` | The selectable eras. A **leaf**, so `options.ts` can read it without a cycle |
| `registry.ts` | The lookup `--ledger-era` resolves through |

`effect/index.ts` is the only module that imports the registry. That is what keeps the era
modules — which import the command modules — out of a cycle with `internal/command.ts`.

`eras.ts` being a leaf is not stylistic. `options.ts` needs the accepted era set *while its options
are being constructed*; if that list lived in `registry.ts`, the import cycle would leave those
bindings in the temporal dead zone at exactly that moment.

## An invocation's era is chosen twice

`--ledger-era` picks the era of the intents, conversions and state files. The import at the top of
the user's `contract.config.ts` picks the executable's. `invocationHandler` reconciles them against
`ContractExecutable.era` and fails naming both.

Neither choice can make a *compiled artifact* resolve its own `@midnight-ntwrk/compact-runtime` —
that is a resolution-level fact about the project holding the artifacts, not something an entry
point can reach. The era 8 vitest projects model exactly that, and the CLI's scopes the redirect to
importers under `managed-v8`, because the CLI holds both lines at once.

See [Running two eras in one process](../guides/dual-era.md) for the consumer-facing version.

## Two things deliberately stay era-free

Not everything should be era-parameterised, and knowing which is which matters.

**`Contract.ts` is era-free.** It describes what `compactc` generates and must fit a contract
compiled for *any* era, so it does not name the runtime's `CircuitContext` or `CircuitResults`. It
says circuits and `initialState` **settle to** their result (`Contract.Awaitable`) because compactc
0.31.1 generates a synchronous contract and 0.34 an asynchronous one. The executable narrows to its
own era at the call.

**The contract-event modules are era-*gated*, not parameterised.** Ledger 8 cannot emit events at
all, so they are *absent* from that entry (`internal/contractEventsSurface.ts`) rather than present
and failing. The CLI gates the same way: a capability an era lacks is absent from its
`EraCapabilities`, and the handler reads the *absence* to reject the options that depend on it.

The general rule: **a capability an era lacks should be unrepresentable, not runtime-failing.**

## What enforces all of this

None of the above survives on discipline. Three compile-time conformance modules hold it up, and
they are `import type` only — erased entirely, so listing a binding costs no bundle size and cannot
instantiate a second WASM module.

| Module | Checks |
| --- | --- |
| `internal/ledger/conformance.ts` | Every ledger binding: presence, relationships (`LedgerBindingViolations`), and type-only exports |
| `internal/runtime/conformance.ts` | Every runtime line, plus one **negative** check: 0.16 must *not* satisfy `CallTreeRuntimeBinding` |
| `internal/era/conformance.ts` | Surface parity across era entries |

Two of those deserve explanation.

**The negative check is policy, not pedantry.** Asserting that 0.16 does *not* satisfy
`CallTreeRuntimeBinding` is the gate keeping contract events and cross-contract calls off ledger 8.
If a future edit made 0.16 appear to satisfy it, the build fails — the invariant is stated rather
than left implicit.

**Surface parity closes a real gap.** The per-binding conformance modules hold each binding to its
contract *individually*, which a one-era name violates on neither side. `sampleSigningKey` shipped
on `/v9/effect`'s `CompactRuntime` and not `/v8/effect`'s through exactly that gap. `keyof` of a
union is the intersection of its members' keys, so one union per surface states the whole check, and
a member on one era and not another becomes a build error rather than a review miss.

That covers the **value** half — `keyof` sees exported values only, which is also what a consumer's
`import` yields. Type-only re-exports are unreachable from there and are pinned separately by
`test/effect/EraSurfaceParity.test.ts`, which enumerates them through the compiler API.

## Next

- [Adding a new era](adding-an-era.md) — the step-by-step.
- [Testing](testing.md) — the era legs, the conformance suites, the fixtures.
