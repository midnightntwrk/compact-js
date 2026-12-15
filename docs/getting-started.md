# Getting started

Compile a contract, bind it to a configuration file, deploy it, and call a circuit — end to end. The
worked example is the canonical counter contract.

If the vocabulary here is unfamiliar — witness, private state, intent, era — read
[Concepts](concepts.md) first. It is short.

## Prerequisites

- **Node.js 22 or later.**
- **The Compact compiler**, `compactc`. See the [Compact developer
  tools](https://docs.midnight.network/develop/reference/compact/) for installation.

## 1. Install

```bash
npm install @midnightntwrk/compact-js @midnightntwrk/compact-js-node @midnightntwrk/compact-js-command
```

> [!IMPORTANT]
> The packages are `@midnightntwrk/*` — no hyphen after `midnight`. The older
> `@midnight-ntwrk/compact-js*` packages stop at `3.0.2` and are *different packages*: using both in
> one project loads two copies of the library with no warning.

## 2. Compile the contract

Our contract declares one witness and three circuits:

```compact
import CompactStandardLibrary;

export ledger round: Counter;

witness private_increment(): [];

export circuit increment(): [] {
  round.increment(1);
  private_increment();
}
```

Compile it with `compactc`, directing output at a managed directory:

```
managed/counter/
  compiler/contract-info.json
  contract/index.js
  contract/index.d.ts
  keys/increment.prover
  keys/increment.verifier
  zkir/
```

Everything from here on points at that directory.

## 3. Write `contract.config.ts`

This file binds the generated executable to your private state and witness implementations. Place it
in your project root.

```ts
import { CompiledContract, type Contract, ContractExecutable } from '@midnightntwrk/compact-js/effect';

// The `.js` extension is required — this file is transpiled and imported with plain Node ESM,
// which does no extension guessing.
import { Contract as C_ } from './managed/counter/contract/index.js';

type PrivateState = {
  count: number;
};

type CounterContract = C_<PrivateState>;
const CounterContract = C_;

// `private_increment` is declared by the contract and implemented here. It returns the new
// private state and the value the circuit sees.
const witnesses: Contract.Contract.Witnesses<CounterContract> = {
  private_increment: ({ privateState }) => [{ count: privateState.count + 1 }, []]
};

const createInitialPrivateState: () => PrivateState = () => ({
  count: 0
});

export default {
  contractExecutable: CompiledContract.make<CounterContract>('CounterContract', CounterContract).pipe(
    CompiledContract.withWitnesses(witnesses),
    CompiledContract.withCompiledFileAssets('./managed/counter'),
    ContractExecutable.make
  ),
  createInitialPrivateState,
  config: {
    keys: {
      coinPublic: 'd2dc8d175c0ef7d1f7e5b7f32bd9da5fcd4c60fa1b651f1d312986269c2d3c79'
    }
  }
};
```

A `contract.config.js` will appear beside it the first time you run a command. It is a build
artifact — add it to `.gitignore`.

See [The contract configuration file](contract-config.md) for every field and how settings resolve.

## 4. Make the commands runnable

> [!NOTE]
> **`@midnightntwrk/compact-js-command` does not install an executable.** The package declares no
> `bin`, so there is no `cptexec` on your `PATH` after installing it. You compose the commands into a
> CLI of your own — which is the package's intended use, and takes about ten lines.

Create `cli.ts` in your project:

```ts
import { CliConfig, Command } from '@effect/cli';
import { NodeContext, NodeRuntime } from '@effect/platform-node';
import {
  circuitCommand,
  ConfigCompiler,
  deployCommand,
  maintainCommand
} from '@midnightntwrk/compact-js-command/effect';
import { Effect, Layer, Logger, LogLevel } from 'effect';

const cli = Command.run(
  Command.make('cptexec').pipe(
    Command.withDescription('Executes Compact compiled contracts from the command line.'),
    Command.withSubcommands([deployCommand, circuitCommand, maintainCommand])
  ),
  { name: 'Compact Contract Execute', version: '1.0.0' }
);

cli(process.argv).pipe(
  Logger.withMinimumLogLevel(LogLevel.None),
  Effect.provide(
    Layer.mergeAll(
      ConfigCompiler.layer.pipe(Layer.provideMerge(NodeContext.layer)),
      CliConfig.layer({ showBuiltIns: false })
    )
  ),
  NodeRuntime.runMain({ disableErrorReporting: true })
);
```

Add a script for it, and `cptexec` below means that script:

```json
{
  "scripts": {
    "cptexec": "node --experimental-strip-types cli.ts"
  }
}
```

Run it however you already run TypeScript — Node's own type stripping as above, `tsx`, or compiling
`cli.ts` to `cli.js` first and running that. Nothing here depends on which you pick.

Picking only the commands you need is fine — each is an independent export.

## 5. Deploy

Run the constructor and produce a deployment intent:

```bash
cptexec deploy \
  --signing <your-32-byte-hex-signing-key> \
  --output deploy.intent.bin \
  --output-oc state.bin \
  --output-ps counter.ps.json \
  --output-zswap zswap.json
```

Four files land:

| File | What it is |
| --- | --- |
| `deploy.intent.bin` | The serialized deployment intent — submit this with Midnight.js |
| `state.bin` | The contract's initial on-chain state |
| `counter.ps.json` | The initial private state, from `createInitialPrivateState` |
| `zswap.json` | The initial Zswap local state |

> [!WARNING]
> **`--signing` is what makes the contract maintainable.** The key you pass becomes the Contract
> Maintenance Authority. Omit it and one is sampled so the contract still has a valid CMA — but you
> will not hold it, and the contract can never be maintained. Keep this key.

`--output-oc` is easy to skip and worth not skipping: without it the deployed state exists only
inside the intent, and step 6 has nothing to read.

## 6. Call a circuit

Deploying on chain gives the contract an address. With that address, call `increment`:

```bash
cptexec circuit \
  --input state.bin \
  --input-ps counter.ps.json \
  --output call.intent.bin \
  --output-oc state.next.bin \
  --output-ps counter.ps.json \
  --output-zswap zswap.json \
  0a2d0e34db258f640dc2ec410fb0e4eea9cd6f9661ba6a86f0c35a708e1b811a \
  increment
```

The two positional arguments are the contract address and the circuit id, in that order. Anything
after them is forwarded to the circuit — `decrement` takes a `Uint<16>`:

```bash
cptexec circuit ... <address> decrement 5n
```

See [Contract Arguments][args] for how Compact types are written on the command line, including
tuples and structs.

The circuit's return value is printed, and written to `result.json` unless you redirect it with
`--output-result`.

### Threading state between calls

Each call reads state and writes the next state. Feed the output of one call into the next:

```
state.bin ──(call 1)──> state.next.bin ──(call 2)──> state.next2.bin
```

The same goes for private state — note that the deploy above wrote `--output-ps counter.ps.json` and
the call reads *and* rewrites the same path, which is the normal pattern.

[args]: https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/README.md#contract-arguments

## What you have now

Two serialized intents. Compact.js executes circuits and produces intents; it does not submit them.
Putting them on chain is Midnight.js's job.

## Common first problems

**`Missing data at path 'keys,coinPublic'`** — nothing supplied a coin public key. Put it in
`config.keys.coinPublic`, or set `KEYS_COIN_PUBLIC`, or pass `--coin-public`.

**`Cannot find module './managed/counter/contract/index'`** — the `.js` extension is missing from
the import in your configuration file. It is required.

**A path that works from one directory and not another** — relative paths in the configuration
resolve from *the configuration file's* directory, not your working directory.

**`The contract configuration ... builds its executable against ledger era N, but --ledger-era
selected M`** — the import in your configuration and the `--ledger-era` flag disagree. The message
names both fixes; pick one.

## Next

- [The contract configuration file](contract-config.md) — every field, precedence, troubleshooting.
- [CLI reference][cli] — all four commands and every option.
- [Contract events][events] — decoding and accumulating what a contract emits.

[cli]: https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/README.md
[events]: https://github.com/midnightntwrk/compact-js/blob/main/compact-js/README.md#contract-log-events
