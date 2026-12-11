# Compact.js

A TypeScript execution environment for smart contracts compiled with the
[Compact](https://docs.midnight.network/develop/reference/compact/) language.

`compactc` compiles a `.compact` contract into a JavaScript executable, TypeScript declarations and
ZK assets. Compact.js runs that executable, threads your private state through it, and turns each
circuit call into a serialized `Intent` — ready for a higher-level tool such as Midnight.js to put on
chain.

> [!NOTE]
> The JavaScript executable `compactc` emits is often called the contract's *runtime*. That is not
> the package `@midnight-ntwrk/compact-runtime`, which is the shared library every such executable
> imports.

## Packages

| Package | What it is |
| --- | --- |
| [`@midnightntwrk/compact-js`](compact-js) | The execution environment: loads executables, runs circuits, converts state |
| [`@midnightntwrk/compact-js-node`](compact-js-node) | Node-specific services — ZK assets and cross-contract resolution from the file system |
| [`@midnightntwrk/compact-js-command`](compact-js-command) | The `deploy`, `circuit` and `maintain` commands, and the configuration file they read |

All three publish at the same version.

## Install

```bash
npm install @midnightntwrk/compact-js @midnightntwrk/compact-js-node @midnightntwrk/compact-js-command
```

> [!IMPORTANT]
> The scope is `@midnightntwrk` — no hyphen after `midnight`. The older `@midnight-ntwrk/compact-js*`
> packages stop at `3.0.2` and are different packages; using both in one project loads two copies of
> the library with no warning.

## A taste

Bind a compiled contract to your private state and witness implementations in a
`contract.config.ts`:

```ts
import { CompiledContract, type Contract, ContractExecutable } from '@midnightntwrk/compact-js/effect';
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

Then deploy it and call a circuit:

```bash
cptexec deploy --output-oc state.bin --output-ps counter.ps.json
cptexec circuit --input state.bin --input-ps counter.ps.json <address> increment
```

[Getting started](docs/getting-started.md) walks through all of that, including how to make
`cptexec` exist.

## Documentation

**Using it**

- [Getting started](docs/getting-started.md) — compile, configure, deploy, call. Start here.
- [Concepts](docs/concepts.md) — witnesses, private state, intents, eras, ZK assets.
- [The contract configuration file](docs/contract-config.md) — every field, and how settings resolve.
- [CLI reference](docs/cli/index.md) — [`deploy`](docs/cli/deploy.md),
  [`circuit`](docs/cli/circuit.md), [`maintain`](docs/cli/maintain.md),
  [contract arguments](docs/cli/arguments.md).

- [API reference](docs/api/) — generated from the source TSDoc. Run `yarn docs` to rebuild.

**Guides**

- [Eras](docs/guides/eras.md) — what an era decides, and why an invocation's is chosen twice.
- [Running two eras in one process](docs/guides/dual-era.md) — resolution scopes.
- [Cross-contract calls](docs/guides/cross-contract-calls.md) — the two directories, and the symlink rule.
- [Contract events](docs/guides/contract-events.md) — decoding, filtering, the live feed.
- [Errors](docs/guides/errors.md) — the typed error surface, and what each failure means.

**Contributing**

- [Contributing](CONTRIBUTING.md) — DCO sign-off, PR process, coding standards.
- [Architecture: the era seams](docs/contributing/architecture.md) — read before changing anything
  under `internal/`.
- [Adding a new era](docs/contributing/adding-an-era.md) — the step-by-step.
- [Testing](docs/contributing/testing.md) — the era legs, type tests, conformance, fixtures.
- [Writing documentation](docs/contributing/docs.md) — where things go and what verifies them.
- [Releasing](docs/releasing.md) — how a change becomes a published version.
- [Documentation plan](docs/documentation-plan.md) — what is written, what is planned, and why.

## Releases

Releases are driven by [Changesets](https://github.com/changesets/changesets). Every PR that ships a
change carries one (`yarn changeset`); merging the generated "Version Packages" PR publishes.

Full detail, including the release-candidate and canary channels, is in
[`docs/releasing.md`](docs/releasing.md).

## Building from source

Requires Node.js >= 22 and Yarn 4.

```bash
yarn install
yarn build
yarn test
```

## License

[Apache 2.0](LICENSE).
