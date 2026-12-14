# Running two eras in one process

This works, and it is mostly **not** a compact-js concern — which is the important thing to
understand before designing around it.

> [!NOTE]
> **From compactc 0.38 this is only a ledger 8 problem.** Newer artifacts name their runtime's
> package major directly, so they resolve their own era with no scope at all. Read on if you are
> running ledger 8 contracts, or artifacts built by an older compiler.

## Why an entry point cannot decide a contract's era

Every contract `compactc` emits begins with two lines naming the runtime it was built against. A
ledger 8 artifact opens with:

```js
import * as __compactRuntime from '@midnight-ntwrk/compact-runtime';
__compactRuntime.checkRuntimeVersion('0.16.0');
```

From compactc 0.38 the specifier carries the runtime's **package major** instead —
`@midnightntwrk/compact-runtime-v1` for ledger 9, `-v2` for ledger 10 — which is exactly what
removes the need for a scope on those eras: each artifact asks for its own runtime by name, and
resolves it like any other dependency.

Either way it is a **bare specifier in generated code**, and `checkRuntimeVersion` refuses any other
minor version. So a contract's era is decided by *how that specifier resolves where the contract
file lives* — not by which compact-js entry your application imported. Importing `/v8/effect` cannot
change it, because an entry point has no reach into generated code's imports.

This is why [`/v8/effect`](eras.md#choosing-one) is necessary but not sufficient for executing a
ledger 8 contract.

## The pattern

This is what **ledger 8** needs, because its compactc emits the unsuffixed name. Give those
contracts a **resolution scope** whose `@midnight-ntwrk/compact-runtime` is the 0.16 line. Any of
these does it:

- a nested `node_modules` beside that era's artifacts — Node resolves bare specifiers by walking up
  from the importing file;
- a bundler alias scoped to that directory;
- a separate workspace or package per era, each pinning its own runtime.

Pin `@midnightntwrk/compact-js` the same way inside that scope if you want the full executable
surface for that era.

A scope is **additive**: it redirects only what resolves from inside it, leaving your application's
own runtime untouched.

## Two things that are easy to get wrong

> [!IMPORTANT]
> **Copy the artifacts into the scope; do not symlink them.** Node resolves a module to its real
> path before resolving *its* imports, so a symlinked artifact resolves its runtime from the
> original location and fails the version check.

> [!IMPORTANT]
> **The scope needs its own `package.json` with `"type": "module"`**, or the emitted ESM is parsed
> as CommonJS.

Note that this is the opposite of the advice for
[`--contract-modules-dir`](cross-contract-calls.md#the-symlink-rule), where symlinks are what you
want. The difference is which direction you need resolution to go: a resolution scope exists to
*change* what a module's imports resolve to, so a symlink defeats it; a modules directory needs the
callee to keep resolving its runtime from the project, so a symlink is what preserves it.

## Verified, not asserted

`compact-js/test/effect/DualEraResolution.test.ts` builds such a scope and executes a circuit on
every era the build knows, in one process. Read it as the executable version of this page — and
note that only era 8 needs the scope it builds.

The repo itself is an existence proof at a larger scale: the CLI holds both lines at once, and its
era 8 vitest project scopes the runtime redirect to importers under `managed-v8`.
