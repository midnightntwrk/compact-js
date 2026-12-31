# Compact.js (Command Line Utilities)

> [!IMPORTANT]
> **Renamed at 4.0.0.** This package was `@midnight-ntwrk/compact-js-command` and is now
> `@midnightntwrk/compact-js-command` — note the missing hyphen — published to npmjs rather
> than GitHub Packages. Update the dependency and every import, including the one at the top
> of your `contract.config.ts`: upgrading the CLI while a config still imports
> `@midnight-ntwrk/compact-js` loads two copies of the library with no warning.

## Introduction

Provides an opinionated command line interface for Compact.js, allowing `compactc` compiled contracts to be
executed from the command line. The package exports commands that can be used programmatically within other
command line tools, or executed directly in its own process through its own CLI.

## Commands

### Prerequisites & Configuration

Since Compact.js commands operate over Compact compiled contracts, we need the following prerequisites in order
to execute them:

1. A `.compact` contract that has been compiled using the `compactc` compiler.  
The Compact compiler generates a JavaScript based _contract executable_ that will be the target of the invocations
made by the commands present in Compact.js. It also generates other assets that are required in order to fulfill
contract deployment and execution. Specifically, these are the TypeScript declaration file that describes the
contract, and the ZK file assets including prover and verifier keys.
2. With the above in place, we also need a configuration file (written in TypeScript), that:
   * Imports the _contract executable_ and makes it invocable via the `CompiledContract` and `ContractExecutable`
   types present in Compact.js,
   * Provides a type for private state, and a function that creates its initial value,
   * Provides the implementation of the Witnesses required by the contract, and,
   * Optionally provides some default configuration that can be set for all Compact.js commands.

An example configuration file for the canonical "Counter" contract is shown below:

```ts
import { CompiledContract, type Contract, ContractExecutable } from '@midnightntwrk/compact-js/effect';
// `compactc` emits `contract/index.js`. The extension is required: Compact.js transpiles this file
// and then imports the result with plain Node ESM, which does no extension guessing for relative
// specifiers.
import { Contract as C_ } from './<path>/managed/counter/contract/index.js';

// The type of private state to use in contract execution.
type PrivateState = {
  count: number;
};

type CounterContract = C_<PrivateState>;
const CounterContract = C_;

// An implementation of the required Witnesses.
const witnesses: Contract.Contract.Witnesses<CounterContract> = {
  private_increment: ({ privateState }) => [{ count: privateState.count + 1 }, []]
}

// A function that creates the initial private state given to the contract when an instance is
// being deployed.
const createInitialPrivateState: () => PrivateState = () => ({
  count: 0
});

// The default export that describes the binding to the Contract.
export default {
  // Creates an executable from the imported contract, along with the assets it will require at runtime.
  contractExecutable: CompiledContract.make<CounterContract>('CounterContract', CounterContract).pipe(
    CompiledContract.withWitnesses(witnesses),
    CompiledContract.withCompiledFileAssets('./<path>/managed/counter'),
    ContractExecutable.make
  ),
  createInitialPrivateState,
  config: {
    keys: {
      coinPublic: '...',
      signing: '...',
      signingKind: 'schnorr'
    }
  }
}
```
**Note**: The `config` property is entirely optional along with its keys. The values can also be provided (or
overridden via precedence), via environment variables, or through the command line options documented below.

### Global Options

The following options can be used with all commands:

- `-c | --config pathToConfig`. The file path to the previously mentioned Contract Configuration file.  
Defaults to `'contract.config.ts'` in the current working folder.
- `-p | --coin-public key`. The user public key capable of receiving Zswap coins.  
The string can be hex or Bech32m encoded. Its value can also be specified using an environment variable named
`KEYS_COIN_PUBLIC`.
A hex key must be 32 bytes long (64 hex digits), however it is supplied.
- `--ledger-era era`. The ledger era the invocation targets, one of `8`, `9` or `10`.  
Defaults to `9`, the era this build binds. See [Ledger eras](#ledger-eras) below — this option decides the format of
every state file the command reads and writes, so it is worth understanding before you use it.

### Ledger eras

Every invocation has an era, and it is chosen **twice** — once by the command line, once by your
configuration file. They have to agree.

1. **`--ledger-era` picks the era of the invocation**: the intents the command builds, the state
   conversions it applies, and the encoding of every `--input*` and `--output*` state file.
2. **The import at the top of your `contract.config.ts` picks the era of the executable.**
   `@midnightntwrk/compact-js/effect` is the build's bound era, ledger 9 today;
   `@midnightntwrk/compact-js/v9/effect` pins ledger 9 explicitly, and `/v10/effect` pins ledger 10.

When the two disagree the command fails up front, naming both, rather than letting the mismatch
surface later as a rejection from inside WASM. An era this build has no facade for is rejected while
the command line is still being parsed.

Running a **ledger 8** executable needs more than the flag. A contract compiled by `compactc`
resolves `@midnight-ntwrk/compact-runtime` by bare specifier from its own location, so its era is
decided by where its files live — not by what your configuration imports. See
[Running both eras in one process](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/README.md#running-both-eras-in-one-process)
for how to give an era its own resolution scope.

A **ledger 10** executable must be compiled with `compactc --feature-ledger-10` (0.38 or later);
without the flag compactc 0.38 still targets ledger 9, and a `/v10/effect` configuration over such an
artifact fails at deployment. A ledger 10 artifact needs no resolution *recipe* — it imports
`@midnightntwrk/compact-runtime-v2` by name rather than the bare specifier era 8 has to be redirected
away from — but the package still has to resolve from where the artifact lives. Under npm or Yarn's
`node-modules` linker it is hoisted there as a transitive dependency of `@midnightntwrk/compact-js`;
under Yarn PnP or pnpm, declare it in your own `package.json`.

Ledger 10 also changes the `--input-zswap` / `--output-zswap` file format: the runtime no longer records
tree positions, so the file has no `currentIndex` and its inputs carry no `mt_index`.

Ledger 8 cannot do two things at all, and the commands reject the relevant options by name rather
than silently writing an empty result:

| Option | Why ledger 8 rejects it |
| --- | --- |
| `--contract-states-dir`, `--contract-modules-dir`, `--output-contract-states-dir` | Ledger 8 has no cross-contract calls |
| `--output-events` | Ledger 8 cannot emit contract log events |
| `--signing-kind ecdsa` | Ledger 8 admits `schnorr` only for a maintenance authority |

### `deploy` Command

```
<binName> deploy [-c ...]
                 [-p ...]
                 [--ledger-era ...]
                 [-s | --signing ...]
                 [--signing-kind ...]
                 [-o | --output ...]
                 [--output-oc ...]
                 [--output-ps ...]
                 [--output-zswap ...]
                 ...args
```

This command executes the contract constructor and generates a serialized `Intent` describing a contract deployment.
The constructor is executed with the given `...args`, and the serialized `Intent` is written to the `--output` file
path. The private state and Zswap local state is written to the `--output-ps` and `--output-zswap` file paths
respectively, both formatted as JSON.

`--output-oc` is how a deployment feeds the next command: it writes the contract's *initial* on-chain state in the
same ledger-serialized format the `circuit` command expects for its `--input`. Without it the deployed state exists
only inside the intent, and you have nothing local to call a circuit against.

#### Options

- `-s | --signing key`. An optional **secret** signing key, hex encoded, 32 bytes in length.  
This is the key the Contract Maintenance Authority (CMA) is derived from, and the one you will need to sign later
maintenance operations, so keep it secret and keep it. If not provided, a sample signing key is used in order to
create a valid CMA but it will not be available for use in future maintenance operations. Its value can also be
specified using an environment variable named `KEYS_SIGNING`.
- `--signing-kind schnorr|ecdsa`. The signature scheme the `--signing` key is used with.  
Defaults to `'schnorr'`. Its value can also be specified using an environment variable named `KEYS_SIGNING_KIND`, or
as `keys.signingKind` in the Contract Configuration file; the command line option takes precedence over both. Ledger 9
accepts either scheme for a maintenance authority, ledger 8 accepts `schnorr` only and rejects `ecdsa` by name. The
scheme applies to a key you supply: with no `--signing` key at all, the sampled key uses the selected era's default
scheme regardless of this option.
- `-o | --output pathToStateOutput`. The file path to where the serialized `Intent` data should be written.  
Defaults to `'output.bin'` in the current working folder.
- `--output-oc pathToOnChainStateOutput`. The file path to where the contract's initial on-chain state should be
written, ledger-serialized.  
Not written unless the option is given. This is the file you pass to `circuit --input`.
- `--output-ps pathToPrivateStateOutput`. The file path to where the private state data should be written.  
Defaults to `'output.ps.json'` in the current working folder.
- `--output-zswap pathToZswapLocalStateOutput`. The file path to where the the local Zswap  state data should be written.  
Defaults to `'zswap.json'` in the current working folder.

### `circuit` Command

```
<binName> circuit [-c ...]
                  [-p ...]
                  [--ledger-era ...]
                  -i | --input ...
                  --input-ps ...
                  [--input-zswap ...]
                  [--input-ledger-params ...]
                  [--contract-states-dir ... --contract-modules-dir ...]
                  [-o | --output ...]
                  [--output-oc ...]
                  [--output-ps ...]
                  [--output-zswap ...]
                  [--output-zswap-calls ...]
                  [--output-result ...]
                  [--output-events ...]
                  [--output-contract-states-dir ...]
                  contractAddress,
                  circuitId,
                  ...args
```

Executes a circuit on the contract and generates a serialized `Intent` describing a contract call. The circuit is
executed with the given `...args` in the context of some prior state provided by the `--input` file path, and private
state found in the `--input-ps` file path. Optionally, Zswap data describing coins can be provided via a JSON file
via the `--input-zswap` file path.

As with the previously described `'deploy'` command, the `--output-*` options provide file paths to the outputs in
the same way.

The circuit's return value is printed to standard output and also written to `--output-result`, which — unlike the
other optional outputs — has a default, so a file is always written. `--output-oc` writes the contract's *updated*
on-chain state, which is what you feed back as `--input` on the next call.

#### Options

- `-i | --input pathToStateInput`. The required file path to the serialized state data.  
The state data is provided as part of the context given to the executing circuit.
- `--input-ps pathToPrivateStateInput`. The required file path to the private state data.  
Private state is provided to the associated Witness implementations. A file holding JSON `null` is accepted only
when the contract's own initial private state is `null` or `undefined`; for any other contract it is rejected, rather
than silently running the circuit against an invented state.
- `--input-zswap pathToZswapLocalStateInput`. The file path to the the local Zswap state data.  
If not provided, then empty Zswap local state data will be provided to the circuit.
- `--input-ledger-params pathToLedgerParamsInput`. The file path to serialized ledger parameters.  
If not provided, the circuit executes with the runtime's own defaults.
- `-o | --output pathToStateOutput`. The file path to where the serialized `Intent` data should be written.  
Defaults to `'output.bin'` in the current working folder.
- `--output-oc pathToOnChainStateOutput`. The file path to where the contract's updated on-chain state should be
written, ledger-serialized.  
Not written unless the option is given. This covers the contract named by `contractAddress` only; the updated state
of any cross-contract callee goes to `--output-contract-states-dir`.
- `--output-ps pathToPrivateStateOutput`. The file path to where the private state data should be written.  
Defaults to `'output.ps.json'` in the current working folder.
- `--output-zswap pathToZswapLocalStateOutput`. The file path to where the the local Zswap state data should be written.  
Defaults to `'zswap.json'` in the current working folder.
- `--output-result pathToResultOutput`. The file path to where the circuit's return value should be written as JSON.  
Defaults to `'result.json'` in the current working folder. The same value is printed to standard output.
- `--output-events pathToEventsOutput`. The file path to where the contract log events emitted during execution should
be written as JSON.  
Not written unless the option is given. Rejected on ledger 8, which cannot emit events at all.

#### Cross-contract calls

A circuit that calls other contracts needs each callee's state and its compiled code, so `--contract-states-dir` and
`--contract-modules-dir` are given together. `--contract-states-dir` alone was enough before dynamic cross-contract
calls, because a caller's generated code imported its callees, but it no longer does.

- `--contract-states-dir pathToStatesDir`. A directory of ledger-serialized contract states, each file named by its
contract address.
- `--contract-modules-dir pathToModulesDir`. A directory of compiled contract directories, each named by its contract
address. Node resolves each module's imports from its real location, so keep the directory inside the project, or fill
it with symlinks to compiled directories there.
- `--output-contract-states-dir pathToStatesOutputDir`. The directory where the updated state of each called contract
is written, named by its address.
- `--output-zswap-calls pathToZswapCallsOutput`. The file path to where the local Zswap state of every call is written
as JSON, callees first and the root last. A callee's shielded coins appear only here, because `--output-zswap` holds
the root's. A contract called more than once appears once per call, each time with all of its coins so far.

### `maintain contract` Command

```
<binName> maintain contract [-c ...]
                            [-p ...]
                            [--ledger-era ...]
                            [-s | --signing ...]
                            [--signing-kind ...]
                            [--new-signing-kind ...]
                            -i | --input ...
                            [-o | --output ...]
                            contractAddress,
                            newSigningKey
```

This command replaces a contract's Contract Maintenance Authority with one derived from `newSigningKey`, and writes
the resulting signed maintenance update to the `--output` file path as a serialized `Intent`.

A rotation names two keys, and they need not use the same signature scheme. `--signing` is the **current** authority
key, which signs the update; `newSigningKey` is the **new** authority key being installed.

#### Options

- `-s | --signing key` and `--signing-kind schnorr|ecdsa`. The current authority's secret signing key and its scheme,
as described for the `deploy` command. Unlike `deploy` there is no sampled fallback, so an invocation that configures
no key at all fails with `Signing key required to authorize contract maintenance update`.
- `--new-signing-kind schnorr|ecdsa`. The signature scheme the new authority key is used with.  
Defaults to the selected ledger era's own default, which is `'schnorr'` for every era this build selects. Note that
nothing validates that the key really is one of the named scheme — both schemes use 32-byte scalars, and a valid
verifying key can be derived from the same bytes under either — so naming the wrong scheme installs an authority that
your signer cannot later maintain the contract with.
- `-i | --input pathToStateInput`. The required file path to the serialized state data of the contract being maintained.
- `-o | --output pathToStateOutput`. The file path to where the serialized `Intent` data should be written.  
Defaults to `'output.bin'` in the current working folder.

### `maintain circuit` Command

```
<binName> maintain circuit [-c ...]
                           [-p ...]
                           [--ledger-era ...]
                           [-s | --signing ...]
                           [--signing-kind ...]
                           -i | --input ...
                           [-o | --output ...]
                           contractAddress,
                           circuitId,
                           [vkPath]
```

This command changes which circuits a deployed contract exposes, and writes the resulting signed maintenance update to
the `--output` file path as a serialized `Intent`. The contract's current state is read from `--input`.

**The final argument decides which of two opposite things happens.**

- **With `vkPath`** — a path to a verifier key — the circuit named by `circuitId` is **added, or replaced** if the
  contract already exposes it. This is how a recompiled circuit is rolled out to a deployed contract.
- **Without `vkPath`** the circuit named by `circuitId` is **removed**. Calls to it against the updated state will no
  longer resolve.

Removal is not reversible by this command alone: restoring the circuit means issuing a second update with the verifier
key, signed by the authority again. Check the argument before you run it.

#### Options

- `-s | --signing key` and `--signing-kind schnorr|ecdsa`. The authority's secret signing key and its scheme, exactly
as for `maintain contract` — this command signs an update, so a key is required and there is no sampled fallback.
- `-i | --input pathToStateInput`. The required file path to the serialized state data of the contract being maintained.
- `-o | --output pathToStateOutput`. The file path to where the serialized `Intent` data should be written.  
Defaults to `'output.bin'` in the current working folder.

#### Arguments

- `contractAddress`. The address of the contract being maintained, hex-encoded.
- `circuitId`. The identifier of the circuit being added, replaced or removed.
- `vkPath`. An optional path to the verifier key to install for `circuitId`. Its absence means removal; see above.

### Contract Arguments

Compact allows contract constructors and circuits to receive arguments. As described in the
[Compact Language Reference](https://github.com/midnightntwrk/compactc/blob/main/doc/lang-ref.mdx#representations-in-typescript)
Compact types are mapped to TypeScript equivalents, and each command attempts to process its `...args` based on
the associated TypeScript type. Internally, the previously mentioned TypeScript declaration file (generated by
`compactc`), is reflected over to determine the required TypeScript argument types. Each argument provided in
`...args` is then parsed according to its TypeScript type before being presented to the Compact runtime.

#### Tuples & Objects

Tuples and object literals (Compact structs) can be written by enclosing them in quotes:
- `... "[100n, 200n, true]" ...`
- `... "{a: 100n, b: 200n, c: false}" ...`

Nested tuples and nested object literals are supported:
- `... "[100n, [200n, 300n], true]" ...`
- `... "{a: 100n, b: {bx: true, by: false}, c: false}" ...`
- `... "[100n, {a: 200n, b: false}, true]" ...`
- `... "{a: 100n, b: [true, false], c: false}" ...`

#### Strings

Since command line arguments are implicitly string types, you can pass them as is. Obviously, if the string has to
contain whitespace then it should be enclosed in quotes as it would for any command line argument:
- `... AString ...`
- `... "A longer string" ...`

When used in Tuple types or object literals, since the enclosing type requires enclosing quotes, strings should be
enclosed in single quotes:
- `... "[100n, 'AString']" ...`
- `... "[100n, 'A longer string']" ...`
- `... "{a: 100n, b: 'AString'}" ...`
- `... "{a: 100n, b: 'A longer string'}" ...`