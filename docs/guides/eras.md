# Eras

An **era** is a ledger generation together with the compact-runtime line paired with it. They move
as a unit.

| Era | Ledger | compact-runtime | Contract events | Cross-contract calls |
| --- | --- | --- | --- | --- |
| 8 | ledger 8 | `@midnight-ntwrk/compact-runtime` 0.16 | No | No |
| 9 | ledger 9 | `@midnightntwrk/compact-runtime-v1` 0.23 | Yes | Yes |
| 10 | ledger 10 | `@midnightntwrk/compact-runtime-v2` 0.23 | Yes | Yes |

An era decides how state is encoded, what an intent looks like, and which features exist at all.

> [!IMPORTANT]
> **The line does not identify an era on its own.** Eras 9 and 10 are both `0.23` — the runtime was
> republished under versioned names, so the *package* is what tells them apart.
> `Ledger.era.runtimePackage` is the member to read; `Ledger.era.runtime` is the line
> `checkRuntimeVersion` compares.

## Choosing one

The version suffix on an entry names the **ledger era** it targets, not the package's own version.
`@midnightntwrk/compact-js/v9` targets ledger 9; `/v8` targets ledger 8.

| Entry | Ledger era | compact-runtime | Surface |
| --- | --- | --- | --- |
| `.` / `./effect` | the build's bound era (ledger 9 today) | `compact-runtime-v1` 0.23 | Full |
| `/v10` / `/v10/effect` | ledger 10 | `compact-runtime-v2` 0.23 | Full |
| `/v9` / `/v9/effect` | ledger 9 | `compact-runtime-v1` 0.23 | Full |
| `/v8` / `/v8/effect` | ledger 8 | 0.16 | Full, less contract events |

The CLI's `--ledger-era` selects between **8 and 9** only; ledger 10 is a library entry for now.

The bound era is inspectable at run time as `Ledger.era`, from any entry.

> [!NOTE]
> `/v9` and the unsuffixed entries resolve the package's *bound* era. They agree today because that
> era is ledger 9; when it advances, `/v9` must be repointed at a pinned ledger 9 binding the way
> `/v8` is pinned now.

`/v8/effect` binds ledger 8 directly rather than following the bound era, so the two era facades can
be live in one process. Its `ContractExecutable` is bound to the ledger 8 pair, so `deploy`,
`circuit` and the maintenance operations all speak ledger 8 and runtime 0.16, down to the types they
return.

## An invocation's era is chosen twice

This is the part that surprises people, and the source of most era-related confusion.

1. **`--ledger-era` picks the era of the invocation** — the intents the command builds, the state
   conversions it applies, and the encoding of every state file it reads and writes.
2. **The import at the top of your `contract.config.ts` picks the era of the executable.**

The commands reconcile the two and fail up front when they disagree, naming both and telling you
which to change:

```
The contract configuration 'contract.config.ts' builds its executable against ledger era 8,
but --ledger-era selected 9. Import '@midnightntwrk/compact-js/v9/effect' in the
configuration, or run with --ledger-era 8.
```

Without that check the mismatch would surface several conversions later as a WASM rejection —
`expected instance of ContractState` — naming neither era and pointing at neither decision.

An era this build has no facade for is rejected while the command line is still being parsed.

## What ledger 8 cannot do

Two features are **era-impossible** on ledger 8, not merely unimplemented:

- **Contract events.** onchain-runtime-v3's `log` payload carries no emitting-contract address and
  no versioning, and nothing accumulates them.
- **Cross-contract calls.** There is no `crossContractCall` at all. `createExecutionContext`
  *rejects* a cross-contract state provider rather than ignoring it.

A capability an era lacks is **absent** rather than present and failing. In the library, ledger 8's
entry simply does not export the event modules and types its call results' event list as empty. In
the CLI, the options that depend on a missing capability are rejected by name:

| Option | Why ledger 8 rejects it |
| --- | --- |
| `--contract-states-dir`, `--contract-modules-dir`, `--output-contract-states-dir` | No cross-contract calls |
| `--output-events` | Cannot emit contract log events |
| `--signing-kind ecdsa` | Admits `schnorr` only for a maintenance authority |

## Running a ledger 8 contract

Selecting era 8 is necessary and not sufficient. A compiled artifact resolves its own
`@midnight-ntwrk/compact-runtime` by bare specifier, and no compact-js entry can influence that —
which means the artifacts need a resolution scope of their own.

See [Running two eras in one process](dual-era.md).

## Further reading

- [`compact-js` README](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/README.md) —
  the library's own era notes.
- [CLI reference](../cli/index.md#global-options) — the `--ledger-era` option.
- [The contract configuration file](../contract-config.md#choosing-an-era) — the import that fixes
  the executable's era.
