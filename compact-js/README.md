# Compact.js

> [!IMPORTANT]
> **Renamed at 4.0.0.** This package was `@midnight-ntwrk/compact-js` and is now
> `@midnightntwrk/compact-js` — note the missing hyphen — published to npmjs rather than
> GitHub Packages. Update the dependency and every import, including the one at the top of
> your `contract.config.ts`. The old name stops at `3.0.2`, and because the two are
> different packages, using both in one project loads two copies of the library with no
> warning.

## Introduction

Compact.js provides a Typescript-based execution environment for smart contracts
compiled with the [Compact](https://docs.midnight.network/develop/reference/compact/) language.
When a Compact smart contract is compiled with `compactc`, part of the output includes:

1. A JavaScript file.
2. A TypeScript [declaration file](https://www.typescriptlang.org/docs/handbook/2/type-declarations.html).

The JavaScript file contains:

- The execution logic for each circuit in the source contract,
- Logic for constructing the contract’s initial state,
- Utilities for converting on-chain contract state into a JavaScript representation.

Compact.js uses this file at run time to execute the circuits. The circuit execution results are
then used by higher level tools and frameworks (such as Midnight.js) in order to create and submit
transactions to the Midnight blockchain. At compile time, the types and utilities of Compact.js use
the TypeScript declaration file and the definitions it contains, to map types that make working with
the contract and its circuits more convenient, and TypeScript idiomatic.

> [!NOTE]  
> The term _runtime_ is often used to describe the JavaScript executable for a contract. This is
> distinct from the package `@midnight-ntwrk/compact-runtime`, which provides the utilities that each
> of these JavaScript executables use.

## Ledger eras

The version suffix on an era-pinned entry names the **ledger era** it targets, not this package's
own version: `@midnightntwrk/compact-js/v9` (and `/v9/effect`) targets **ledger 9**, and
`/v8` (with `/v8/effect`) targets **ledger 8**.

| Entry | Ledger era | compact-runtime | Surface |
| --- | --- | --- | --- |
| `.` / `./effect` | the build's bound era (ledger 9 today) | `compact-runtime-v1` 0.23 | Full |
| `/v9` / `/v9/effect` | ledger 9 | `compact-runtime-v1` 0.23 | Full |
| `/v8` / `/v8/effect` | ledger 8 | 0.16 | `Ledger` and `CompactRuntime` seams only |

The package is named as well as the line because the line no longer identifies one on its own:
ledger 10's `compact-runtime-v2` is also 0.23. `Ledger.era.runtimePackage` is what tells them
apart.

The bound era is inspectable at run time via `Ledger.era`, from any entry.

Ledger 8 cannot do contract events or cross-contract calls — not as a gap, but because the era has
no such concept. Features an era lacks are **absent** from its entry rather than present and failing
at run time.

> [!IMPORTANT]
> Choosing an entry is not enough to run a ledger 8 contract. A compiled artifact resolves its own
> `@midnight-ntwrk/compact-runtime` by bare specifier and asserts the version on load, which no
> entry point can influence — so the artifacts need a resolution scope of their own.

**📖 [Eras][eras]** — the full picture, including why an invocation's era is chosen twice.  
**📖 [Running two eras in one process][dual-era]** — resolution scopes, and the two things that are
easy to get wrong.

## Contract log events

Contracts emit typed log events via the Compact `emit` expression. Each circuit result carries the
raw events for the whole call tree on `result.events`, each tagged with its emitting contract's
`address`.

- **`ContractLog`** decodes raw events into typed, discriminated `ContractEvent`s. Decoding
  **never throws**: an oversized, malformed, or dropped payload degrades gracefully
  (`degraded: true`) rather than failing the batch.
- **`ContractEventStore`** is an in-process accumulator over decoded events. It assigns a monotonic
  `id` on `append`, supports `query` with a MIP-aligned filter, and a live, resumable `subscribe`
  stream that replays matching history then tails new events.

```ts
import { ContractEventStore, ContractLog } from '@midnightntwrk/compact-js/effect';
import { Effect, Stream } from 'effect';

const program = Effect.gen(function* () {
  const store = yield* ContractEventStore.ContractEventStore;

  const result = yield* contract.circuit(circuitId, ctx, ...args);
  yield* store.append(ContractLog.decodeAll(result.events));

  return yield* store.query({ eventType: 'unshielded-mint' });
}).pipe(Effect.provide(ContractEventStore.layer));
```

**📖 [Contract events][events]** — filtering, degraded events, and why the live feed drops rather
than blocks.

## Documentation

- [Getting started][getting-started] — compile, configure, deploy, call a circuit.
- [Concepts][concepts] — witnesses, private state, intents, ZK assets, eras.
- [Eras][eras] and [running two in one process][dual-era].
- [Contract events][events].
- [Cross-contract calls][ccc].
- [Errors][errors] — the typed error surface.

[getting-started]: https://github.com/midnightntwrk/compact-js/blob/main/docs/getting-started.md
[concepts]: https://github.com/midnightntwrk/compact-js/blob/main/docs/concepts.md
[eras]: https://github.com/midnightntwrk/compact-js/blob/main/docs/guides/eras.md
[dual-era]: https://github.com/midnightntwrk/compact-js/blob/main/docs/guides/dual-era.md
[events]: https://github.com/midnightntwrk/compact-js/blob/main/docs/guides/contract-events.md
[ccc]: https://github.com/midnightntwrk/compact-js/blob/main/docs/guides/cross-contract-calls.md
[errors]: https://github.com/midnightntwrk/compact-js/blob/main/docs/guides/errors.md
