# Concepts

The vocabulary the rest of the documentation assumes. Read this once and the CLI reference and the
configuration guide stop needing parenthetical explanations.

## The shape of the problem

A Compact contract is **compiled**, not interpreted. `compactc` turns a `.compact` source file into a
directory of artifacts, and Compact.js is the TypeScript environment that executes those artifacts
and turns the results into something you can put in a transaction.

Compact.js does **not** talk to a node, submit transactions, or manage a wallet. It executes a
circuit locally and hands you a serialized `Intent`. Getting that intent on chain is someone else's
job — Midnight.js, say.

## Compiler output

Running `compactc` over a contract produces a *managed* directory laid out like this:

```
managed/counter/
  compiler/
    contract-info.json      # The circuit manifest: every circuit, and whether it needs a proof
    contract-manifest.json
  contract/
    index.js                # The contract executable — the JavaScript compactc generated
    index.d.ts              # Its TypeScript declarations
  keys/
    increment.prover        # Per-circuit proving key
    increment.verifier      # Per-circuit verifying key
  zkir/                     # The ZK intermediate representation
```

Three of those matter to you directly.

### Contract executable

`contract/index.js` — the JavaScript `compactc` generated. It holds the execution logic for each
circuit, the logic that builds the contract's initial state, and helpers for reading on-chain state
into JavaScript. Compact.js loads this file and calls into it.

> [!IMPORTANT]
> **"Runtime" means two different things in this project, and the distinction matters.**
> The *contract executable* above is often loosely called the contract's "runtime". It is not the
> package `@midnight-ntwrk/compact-runtime`, which is the shared library every generated executable
> imports. When this documentation says "runtime line" or "compact-runtime 0.22", it means the
> package.

### ZK assets

The `keys/` and `compiler/` directories. A **proving key** (`.prover`) is what generates a proof for
a circuit; a **verifying key** (`.verifier`) is what checks one, and is what gets stored on chain so
the ledger can verify calls. `contract-info.json` lists which circuits need proofs at all — a circuit
that doesn't has no verifier key, and that absence is expected rather than an error.

### TypeScript declarations

`contract/index.d.ts`. Compact.js reflects over these at compile time to map Compact's types onto
TypeScript ones, which is how the CLI knows how to parse the arguments you type on the command line.

## Contract state

A contract has two kinds of state, and keeping them apart is the single most important idea here.

**On-chain state** (also "public state", or "ledger state") is the contract's state as the ledger
holds it. It is what a circuit reads and updates, and what everyone can see. The CLI reads it from
`--input` and writes it to `--output-oc`, ledger-serialized.

**Private state** never leaves your machine. It is yours — Compact.js has no opinion about its
shape, because *you* declare its type in your configuration and write the function that creates its
initial value. The CLI reads it from `--input-ps` and writes it to `--output-ps`, as JSON.

A contract whose private state is `undefined` is normal, and is what you get from
`CompiledContract.withVacantWitnesses`.

## Witnesses

A **witness** is a function the contract declares but does not implement. The Compact source says
only that it exists and what its type is:

```compact
witness private_increment(): [];
```

You supply the implementation in your configuration file. A witness receives the current private
state and returns a pair: the new private state, and the value the circuit sees.

```ts
const witnesses = {
  private_increment: ({ privateState }) => [{ count: privateState.count + 1 }, []]
};
```

This is the seam where private data enters a circuit. The circuit gets the returned value; the
returned private state is threaded on to the next call. Whatever the witness reads to produce that
value — a local file, a key, a password — stays on your machine.

## Circuits

A **circuit** is an exported entry point on the contract — the Compact equivalent of a method. Each
one is proved and verified independently, which is why keys are per-circuit rather than per-contract.

Executing a circuit produces a **call result**: the circuit's return value, the updated on-chain
state, the updated private state, the Zswap local state, any emitted events, and the transcripts a
proof is built from.

## Intents

An **intent** is the ledger-level object that describes what you want to happen. Every command in
this project ends by writing one, serialized, to `--output`:

| Command | Intent contains |
| --- | --- |
| `deploy` | A contract deployment |
| `circuit` | A contract call — one per call in the trace, callees first |
| `maintain contract`, `maintain circuit` | A signed maintenance update |

An intent is not a transaction and is not submitted by these tools.

## Contract Maintenance Authority

The **CMA** is the authority permitted to change a deployed contract: rotating the authority itself
(`maintain contract`) or changing which circuits the contract exposes (`maintain circuit`). It is
derived from a signing key you supply at deploy time.

If you deploy without supplying one, a key is sampled so that the contract has a valid CMA — but you
will not have it, and **the contract can never be maintained**. Supply `--signing` on any deployment
you intend to maintain later, and keep that key.

## Zswap local state

The shielded-coin state belonging to your side of an execution — which coins were spent and created.
The CLI threads it through `--input-zswap` and `--output-zswap` as JSON, and for cross-contract calls
`--output-zswap-calls` records it per call.

## Contract events

Contracts emit typed log events through Compact's `emit` expression (MIP-0002). They are
non-consensus output: useful for indexing and observation, not part of what the ledger agrees on.
`ContractLog` decodes them and `ContractEventStore` accumulates and queries them; the CLI writes raw
events to `--output-events`.

**Ledger 8 cannot emit events at all** — see below.

## Eras

An **era** is a ledger generation paired with the compact-runtime line that goes with it. They move
together:

| Era | Ledger | compact-runtime | Contract events | Cross-contract calls |
| --- | --- | --- | --- | --- |
| 8 | ledger 8 | 0.16 | No | No |
| 9 | ledger 9 | 0.22 | Yes | Yes |

An era decides how state is encoded, what an intent looks like, and which features exist at all.
Every invocation has one, and — this is the part that surprises people — **it is chosen twice**:
once by `--ledger-era` on the command line, and once by the import at the top of your
`contract.config.ts`. The two must agree, and the commands check.

A capability an era lacks is *absent* rather than present and failing, so ledger 8 rejects
`--output-events` and the cross-contract options by name instead of quietly writing nothing.

See [the CLI's Ledger eras section][cli-eras] and [the library's era
documentation][lib-eras] for the full picture.

[cli-eras]: https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/README.md#ledger-eras
[lib-eras]: https://github.com/midnightntwrk/compact-js/blob/main/compact-js/README.md#ledger-eras

## Where each package sits

| Package | Role |
| --- | --- |
| `@midnightntwrk/compact-js` | The execution environment. Loads executables, runs circuits, converts state. |
| `@midnightntwrk/compact-js-node` | Node-specific services: ZK assets and cross-contract resolution from the file system. |
| `@midnightntwrk/compact-js-command` | The commands, and the configuration file format they read. |

## Next

- [Getting started](getting-started.md) — do all of this once, end to end.
- [The contract configuration file](contract-config.md) — every field, and how settings resolve.
