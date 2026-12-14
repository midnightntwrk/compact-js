# Cross-contract calls

A circuit can call circuits on other contracts. To execute one locally, Compact.js needs each
callee's **state** and its **compiled code** — so the two are always supplied together.

Ledger 9 and later only; [ledger 8 has no cross-contract calls](eras.md#what-ledger-8-cannot-do) and
rejects the options by name.

## Why two directories

Before dynamic cross-contract calls, a caller's generated code imported its callees directly, so
their state was all you had to supply. It no longer does — the callee is resolved at run time, by
address — so the code has to be resolvable too.

| Option | Supplies |
| --- | --- |
| `--contract-states-dir` | Ledger-serialized state, one file per callee, named by contract address |
| `--contract-modules-dir` | Compiled contract directories, one per callee, named by contract address |

Giving one without the other fails immediately. Either alone would otherwise surface much later as
a resolution failure that does not name the option left out.

## Directory layout

Both directories are keyed by contract address. The modules directory holds the *managed* directory
`compactc` produced, so the executable lands at `<address>/contract/index.js`:

```
contract-states-in/
  0a2d0e34…811a            # ledger-serialized state of the callee

contract-modules-in/
  0a2d0e34…811a/           # the callee's managed directory
    compiler/contract-info.json
    contract/index.js
    keys/
```

## The symlink rule

> [!IMPORTANT]
> A generated module imports `@midnight-ntwrk/compact-runtime` by bare specifier, and Node resolves
> that from the module's **real** path.

Two consequences, and they are the single most common way this goes wrong:

- A module **copied outside the project** has no `@midnight-ntwrk/compact-runtime` above it to
  resolve, and cannot load.
- A module inside *another* project loads that project's copy of the runtime — a second copy, with
  no warning.

So either keep the modules directory inside your project, or fill it with **symlinks** to compiled
directories that are:

```bash
mkdir -p contract-modules-in
ln -s "$PWD/managed/cccInner" "contract-modules-in/0a2d0e34…811a"
```

This is the reverse of the rule for [era resolution scopes](dual-era.md#two-things-that-are-easy-to-get-wrong),
where symlinking defeats the purpose. Here a symlink is what *preserves* resolution from the
project; there it is what *escapes* the scope you built.

## Resolution is lazy

Neither directory is scanned up front. A callee's state is read, and its module imported, only when
a call actually reaches that address:

- A directory may hold more contracts than any one execution touches, and nothing is paid for until
  it is called.
- You do not need to know the call set in advance.
- The circuit does not need to be executed twice to discover it.

An address with nothing on disk resolves to `undefined`, which the runtime reports as an unresolved
call. A module that *is* there but cannot be loaded — a symlink whose target was removed, say —
fails the load instead, naming the path. The two are deliberately distinguished.

## Outputs

A call tree produces more state than a single call does.

- `--output-oc` — the **root** contract's updated state. Just the one named by `contractAddress`.
- `--output-contract-states-dir` — the updated state of **each callee**, named by its address. The
  directory is created if absent. The root is deliberately excluded, mirroring how the root's input
  comes from `--input` rather than from the states directory.
- `--output-zswap` — the root's local Zswap state.
- `--output-zswap-calls` — the local Zswap state of **every** call, as JSON, callees first and the
  root last. A callee's shielded coins appear only here. A contract called more than once appears
  once per call, each time with all of its coins so far.

The resulting intent includes one call per call in the trace, callees first.

## Threading state across calls

Because callee state comes out in the same shape it went in, a sequence of calls can be threaded
without applying a transaction: feed `--output-contract-states-dir` back as the next invocation's
`--contract-states-dir`, and the root's `--output-oc` back as its `--input`.

```bash
<binName> circuit \
  --input state.bin \
  --input-ps ps.json \
  --contract-states-dir contract-states-in \
  --contract-modules-dir contract-modules-in \
  --output-contract-states-dir contract-states-out \
  --output-oc state.next.bin \
  --output call.intent.bin \
  <rootAddress> getThroughMiddle
```

Next call: `--input state.next.bin`, `--contract-states-dir contract-states-out`.

Call trees nest arbitrarily — the repo's fixtures exercise a three-level
`cccOuter → cccMiddle → cccInner` chain, and a contract calling itself.

## Using the providers directly

Executing circuits through the library rather than the CLI, the same two directories are backed by
`FileSystemContractStateProvider` and `FileSystemContractModuleProvider` from
`@midnightntwrk/compact-js-node`:

```ts
import {
  FileSystemContractModuleProvider,
  FileSystemContractStateProvider
} from '@midnightntwrk/compact-js-node';

const stateProvider = FileSystemContractStateProvider.make('./contract-states-in');
const moduleProvider = FileSystemContractModuleProvider.make('./contract-modules-in');
```

Each takes an optional second argument carrying the on-disk layout and the era whose conversions
decode the files. Both default to the era the build binds; pass an era-pinned facade to tie a
provider to that era explicitly. A provider joins a circuit context that already belongs to an era,
so the two must match.

See the [`compact-js-node` README][node-readme].

[node-readme]: https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/README.md#cross-contract-calls
