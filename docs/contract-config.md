# The contract configuration file

Every command operates on a compiled contract through a TypeScript configuration file. It is where
you bind the generated executable, declare your private state, implement the witnesses, and
optionally set defaults.

Defaults to `contract.config.ts` in the current working directory; `-c | --config` points at another.

## A complete example

```ts
import { CompiledContract, type Contract, ContractExecutable } from '@midnightntwrk/compact-js/effect';

// The `.js` extension is required — see "The import extension" below.
import { Contract as C_ } from './managed/counter/contract/index.js';

// Your private state. Compact.js has no opinion about its shape.
type PrivateState = {
  count: number;
};

type CounterContract = C_<PrivateState>;
const CounterContract = C_;

// Implementations of the witnesses the contract declares.
const witnesses: Contract.Contract.Witnesses<CounterContract> = {
  private_increment: ({ privateState }) => [{ count: privateState.count + 1 }, []]
};

// The private state a contract gets when it is first deployed.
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

## The default export

Three properties, two of them required.

| Property | Required | Purpose |
| --- | --- | --- |
| `contractExecutable` | yes | The bound, executable contract |
| `createInitialPrivateState` | yes | Produces the private state a fresh deployment starts from |
| `config` | no | Default settings, overridable by environment and command line |

### `contractExecutable`

Built by piping a `CompiledContract` through combinators and finishing with `ContractExecutable.make`:

- **`CompiledContract.make<C>(tag, ctor)`** — binds the `Contract` class imported from the generated
  module. `tag` is a label used in error messages.
- **`CompiledContract.withWitnesses(witnesses)`** — supplies the witness implementations. Use
  **`CompiledContract.withVacantWitnesses`** instead for a contract that declares none.
- **`CompiledContract.withCompiledFileAssets(path)`** — where the ZK assets live. This is the
  *managed* directory itself, the one holding `compiler/`, `keys/` and `contract/`.
- **`ContractExecutable.make`** — makes the bound contract executable.

### `createInitialPrivateState`

Called when a deployment needs a starting private state. It is also what the `circuit` command
consults when `--input-ps` holds JSON `null`, to tell "this contract genuinely has no private state"
apart from "this file lost the state it was meant to carry". Returning `undefined` or `null` from it
is legitimate — a contract with vacant witnesses has no private state to speak of.

### `config`

Optional defaults. Every key is also settable by environment variable and by command-line option;
see [Precedence](#precedence).

| Key | Required | Notes |
| --- | --- | --- |
| `keys.coinPublic` | **yes**, from some source | A Zswap public key, hex or Bech32m |
| `keys.signing` | no | The secret signing key the CMA derives from, hex |
| `keys.signingKind` | no | `'schnorr'` or `'ecdsa'`; defaults to `'schnorr'` |

`keys.coinPublic` is required in the sense that *some* source must supply it. An invocation that
configures it nowhere fails with a configuration error before the contract runs.

> [!WARNING]
> **`config` is typed `Record<string, any>`, so unrecognised keys are silently ignored.** A typo, or
> a key that was meaningful in an older version, type-checks and then does nothing at all. There is
> no warning. Check against the table above rather than against memory.

## Precedence

Three sources, highest first:

1. **Command-line options** — `--coin-public`, `--signing`, `--signing-kind`
2. **Environment variables** — `KEYS_COIN_PUBLIC`, `KEYS_SIGNING`, `KEYS_SIGNING_KIND`
3. **The `config` object** in this file

Environment variable names are the configuration path in constant case, with `_` between segments:
`keys.coinPublic` becomes `KEYS_COIN_PUBLIC`.

So the config file is a *default*, not an override — which is what makes it safe to commit a config
with a development key in it and supply the real one from the environment in CI.

```bash
# config file supplies coinPublic; the environment overrides it; the flag beats both
KEYS_COIN_PUBLIC=<key> <cli> deploy --coin-public <other-key>   # --coin-public wins
```

`--signing-kind` is deliberately *not* defaulted at the command line. Leaving it off lets
`KEYS_SIGNING_KIND` and the config file be consulted; a command-line default would silently outrank
both.

## The import extension

```ts
import { Contract as C_ } from './managed/counter/contract/index.js';
//                                                            ^^^^^^^ required
```

This file is transpiled and the result is imported with plain Node ESM, which does **no extension
guessing** for relative specifiers. Some bundlers and test runners resolve the extensionless form,
so dropping `.js` can produce a configuration that works in your editor and in a test and fails for
every real invocation.

## How paths resolve

Your configuration is transpiled to a `.js` file **beside it** — `contract.config.ts` becomes
`contract.config.js` in the same directory — and that is what gets imported.

Two consequences:

- **Relative paths resolve from the configuration file's own directory**, not from your current
  working directory. `withCompiledFileAssets('./managed/counter')` in
  `/project/contract.config.ts` means `/project/managed/counter`, wherever you run the command from.
- **A `contract.config.js` appears next to your source file.** It is a build artifact. Add it to
  `.gitignore`. It is regenerated whenever the `.ts` file is newer than it.

## Choosing an era

The import at the top of this file fixes the era of the executable:

```ts
// The build's bound era — ledger 9 today
import { ... } from '@midnightntwrk/compact-js/effect';

// Pinned to ledger 9, whatever the build binds
import { ... } from '@midnightntwrk/compact-js/v9/effect';

// Pinned to ledger 8
import { ... } from '@midnightntwrk/compact-js/v8/effect';
```

That is only half of an invocation's era — `--ledger-era` picks the other half. When they disagree
the command fails up front naming both, and tells you which of the two to change:

```
The contract configuration 'contract.config.ts' builds its executable against ledger era 8,
but --ledger-era selected 9. Import '@midnightntwrk/compact-js/v9/effect' in the
configuration, or run with --ledger-era 8.
```

A ledger 8 configuration also needs its *artifacts* compiled for ledger 8, and those artifacts have
to resolve `@midnight-ntwrk/compact-runtime` to the 0.16 line themselves — the import above cannot
do it for them. See [Running both eras in one process][dual-era].

[dual-era]: https://github.com/midnightntwrk/compact-js/blob/main/compact-js/README.md#running-both-eras-in-one-process

## Troubleshooting

**`Missing data at path 'keys,coinPublic'`** — no source supplied a coin public key. Set it in
`config.keys.coinPublic`, `KEYS_COIN_PUBLIC`, or `--coin-public`.

**`Signing key required to authorize contract maintenance update`** — a `maintain` command found no
signing key. Unlike `deploy`, there is no sampled fallback.

**A TypeScript error in your configuration** is reported with the compiler's own diagnostics. The
file is compiled in its own directory, so its relative imports and its `tsconfig` resolve the way
they would if you compiled it yourself.

**A setting appears to do nothing** — check it is in the table above. Unrecognised `config` keys are
ignored without comment.
