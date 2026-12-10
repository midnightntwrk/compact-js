# Compact.js (Command Line Utilities)

> [!IMPORTANT]
> **Renamed at 4.0.0.** This package was `@midnight-ntwrk/compact-js-command` and is now
> `@midnightntwrk/compact-js-command` — note the missing hyphen — published to npmjs rather
> than GitHub Packages. Update the dependency and every import, including the one at the top
> of your `contract.config.ts`: upgrading the CLI while a config still imports
> `@midnight-ntwrk/compact-js` loads two copies of the library with no warning.

## Introduction

Provides an opinionated command line interface for Compact.js, allowing `compactc` compiled
contracts to be executed from the command line. The package exports commands that can be used
programmatically within other command line tools, or executed directly in its own process through
its own CLI.

## Commands

| Command | Produces |
| --- | --- |
| `deploy` | An intent describing a contract deployment |
| `circuit` | An intent describing a contract call |
| `maintain contract` | A signed update rotating the maintenance authority |
| `maintain circuit` | A signed update adding, replacing or removing a circuit |

Every command writes a serialized `Intent`. None of them submits anything — putting an intent on
chain is a higher-level tool's job.

**📖 [Full CLI reference][cli]** — every command, every option, and the file formats they read and
write.

## Getting started

Two things are needed before any command will run:

1. **A compiled contract.** `compactc` produces the contract executable, its TypeScript
   declarations, and the ZK assets (prover and verifier keys).
2. **A contract configuration file** — TypeScript — that binds that output to your private state and
   witness implementations:

```ts
import { CompiledContract, type Contract, ContractExecutable } from '@midnightntwrk/compact-js/effect';
// `compactc` emits `contract/index.js`. The extension is required: Compact.js transpiles this file
// and then imports the result with plain Node ESM, which does no extension guessing for relative
// specifiers.
import { Contract as C_ } from './managed/counter/contract/index.js';

type PrivateState = { count: number };
type CounterContract = C_<PrivateState>;

const witnesses: Contract.Contract.Witnesses<CounterContract> = {
  private_increment: ({ privateState }) => [{ count: privateState.count + 1 }, []]
};

export default {
  contractExecutable: CompiledContract.make<CounterContract>('CounterContract', C_).pipe(
    CompiledContract.withWitnesses(witnesses),
    CompiledContract.withCompiledFileAssets('./managed/counter'),
    ContractExecutable.make
  ),
  createInitialPrivateState: () => ({ count: 0 }),
  config: { keys: { coinPublic: '<your-zswap-public-key>' } }
};
```

`config` is optional, and every key in it can also be supplied by environment variable or
command-line option.

> [!NOTE]
> **This package declares no `bin`**, so installing it puts no executable on your `PATH`. You
> compose the exported commands into a CLI of your own — about ten lines, shown in
> [Getting started][getting-started].

## Documentation

- [Getting started][getting-started] — compile, configure, deploy, call a circuit.
- [CLI reference][cli] — all four commands and every option.
- [The contract configuration file][config] — every field, and how settings resolve.
- [Contract arguments][args] — writing Compact types on the command line.
- [Eras][eras] — what `--ledger-era` selects, and why an invocation's era is chosen twice.
- [Cross-contract calls][ccc] — the two directories `circuit` needs.
- [Errors][errors] — what each failure means.

[cli]: https://github.com/midnightntwrk/compact-js/blob/main/docs/cli/index.md
[getting-started]: https://github.com/midnightntwrk/compact-js/blob/main/docs/getting-started.md
[config]: https://github.com/midnightntwrk/compact-js/blob/main/docs/contract-config.md
[args]: https://github.com/midnightntwrk/compact-js/blob/main/docs/cli/arguments.md
[eras]: https://github.com/midnightntwrk/compact-js/blob/main/docs/guides/eras.md
[ccc]: https://github.com/midnightntwrk/compact-js/blob/main/docs/guides/cross-contract-calls.md
[errors]: https://github.com/midnightntwrk/compact-js/blob/main/docs/guides/errors.md
