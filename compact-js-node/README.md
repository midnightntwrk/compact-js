# Compact.js (Node.js Platform)

> [!IMPORTANT]
> **Renamed at 4.0.0.** This package was `@midnight-ntwrk/compact-js-node` and is now
> `@midnightntwrk/compact-js-node` — note the missing hyphen — published to npmjs rather
> than GitHub Packages. Update the dependency and every import. The old name stops at
> `3.0.2`, and it must not be mixed with the new `@midnightntwrk/compact-js`: the two
> scopes are different packages, so the service types would not match.

## Introduction

Provides implementations of Compact.js service types that are specific to the Node.js runtime.

## Services Provided

- `ZKFileConfiguration`. An implementation of `ZKConfiguration` that reads ZK assets from the file system.
- `FileSystemContractStateProvider`. Resolves the on-chain state of cross-contract call targets from a directory of
  ledger-serialized state files, one per contract address.
- `FileSystemContractModuleProvider`. Resolves the compiled code of cross-contract call targets from a directory of
  `compactc` output directories, one per contract address.

### Cross-contract calls

The two providers are used together — a call needs both the callee's state and the code implementing it — and are
what back the `circuit` command's `--contract-states-dir` and `--contract-modules-dir` options. Use them directly when
you are executing circuits through the library rather than the CLI.

Both resolve **lazily**: a callee's state is read, and its module imported, only once a call actually reaches that
address. A directory may therefore hold more contracts than any one execution touches, and nothing is paid for until
it is called. You do not need to know the call set in advance, and the circuit does not run twice.

```ts
import {
  FileSystemContractModuleProvider,
  FileSystemContractStateProvider
} from '@midnightntwrk/compact-js-node';

const stateProvider = FileSystemContractStateProvider.make('./contract-states');
const moduleProvider = FileSystemContractModuleProvider.make('./contract-modules');
```

Each takes an optional second argument carrying the on-disk layout and the era whose conversions decode the files.
Both default to the era this build binds; pass an era-pinned facade (for example `Ledger` from
`@midnightntwrk/compact-js/v9/effect`) to tie a provider to that era explicitly. A provider joins a circuit context
that already belongs to an era, so the two must match.

> [!IMPORTANT]
> A module `compactc` generated imports its compact-runtime by bare specifier — which package depends on the
> compactc that emitted it — and Node resolves that
> from the module's **real** path. Keep the modules directory inside your project, or fill it with symlinks to
> compiled directories there — a module copied outside the project cannot load, and one inside another project loads a
> second copy of the runtime.

Resolution failures are deliberately distinguished. An address with nothing on disk resolves to `undefined`, which the
runtime reports as an unresolved call; a module that *is* there but cannot be loaded — a symlink whose target was
removed, say — fails the load instead, naming the path.

**📖 [Cross-contract calls][ccc]** — directory layout, threading state across a call tree, and the
corresponding CLI options.

[ccc]: https://github.com/midnightntwrk/compact-js/blob/main/docs/guides/cross-contract-calls.md
