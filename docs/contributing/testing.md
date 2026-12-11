# Testing

```bash
yarn test                    # everything: every era, every package
yarn test-ledger-era-9       # one era across the monorepo
yarn lint
```

Per package, `cd compact-js && yarn test`. A single file: `yarn test-unit -- path/to/file.test.ts`.

## Four kinds of check

`yarn test` is not one thing. For a given package and era it runs up to three separate tools, and a
fourth lives in the type system itself.

| Check | Tool | Script |
| --- | --- | --- |
| Unit and integration tests | Vitest | `test-unit` |
| Type tests | tstyche | `test-types` |
| Test-tree typecheck | `tsc -b tsconfig.test.json` | `test-typecheck` |
| Conformance | the compiler, on every build | — |

**Type tests** (`test/typetests/**/*.tst.ts`) assert things about types that no runtime test can —
that a mistyped circuit id is rejected, that an era's executable narrows correctly. They also pin
*rejected* spellings, which is why `CLAUDE.md` says a type test does that job better than a comment
asking the next reader not to retry something.

**The test-tree typecheck** is separate from the unit run because Vitest transpiles without
typechecking. Without it, a test file could be type-nonsense and still pass.

**Conformance** is not a test suite at all — `internal/{ledger,runtime,era}/conformance.ts` are
`import type` only and erased entirely, so they cost no bundle size and cannot instantiate a second
WASM module. They fail the **build**, not a test run. See
[the era seams](architecture.md#what-enforces-all-of-this).

## Eras are the unit of attribution

Each shipped era runs as its own CI leg: `Ledger era 8`, `Ledger era 9`.

`yarn test` covers both anyway, but as a single check — so a ledger 8 regression would read as
"compact-js tests failed", with the era buried in the log. The matrix makes the era the thing that
goes red. It also makes an omission visible: a new era added to `internal/era/eras.ts` without a CI
leg is a gap in a matrix rather than an invisible absence inside an aggregate script.

The matrix is `fail-fast: false`, so one era failing never hides another's state. Era 10 is listed
but `exclude:`d until its fixtures can be built.

A package with no surface for an era simply omits the script — turbo skips it, which is how
`compact-js-node` sits out era 8.

## Why era 8 needs its own vitest project

Not isolation for its own sake — module resolution.

A contract compiled by `compactc` opens with, verbatim:

```js
import * as __compactRuntime from '@midnight-ntwrk/compact-runtime';
__compactRuntime.checkRuntimeVersion('0.16.0');
```

That is a bare specifier in generated code compact-js does not own and cannot rewrite, and
`checkRuntimeVersion` hard-fails across minors while the major is 0. A ledger 8 fixture loaded in
the default project — whose `@midnight-ntwrk/compact-runtime` is 0.22 — throws before a single
assertion runs.

So `vitest.era8.config.ts` aliases that specifier to the 0.16 line **for those tests only**. The
alias target is the `compact-runtime-ledger8` npm alias, which resolves to the same file as the era
binding's own import, so module identity holds across the two names.

This is the same mechanism a *consumer* uses to hold both eras at once, which is why
[the dual-era guide](../guides/dual-era.md) is worth reading alongside: it is resolution-level, not
something an era-scoped subpath export can solve.

Era 8 tests live in `test/era8/` and are kept out of the default project's `include`, so a missing
fixture never breaks the ledger 9 suite.

## Fixtures are generated, not committed

`managed/` and `managed-v*/` are gitignored. The `build-compact*` scripts regenerate them, which is
why `build` runs before the era test legs — in CI and locally alike.

Two consequences:

- A fresh clone has no fixtures until `yarn build` has run. A test failing with a missing
  `managed/...` path usually means that, not a broken test.
- `compact-if-stale.mjs` skips recompilation when the output is newer than the source, so the cost
  is paid once.

`Fixtures.test.ts` in each era directory carries a coherence check that always runs, so an era
cannot be half-enabled: fixtures without a pinned compactc version, or a pinned version without
fixtures, both fail.

## The entry-cost suites

Two suites exist to stop an era-suffixed entry quietly costing a consumer *every* era. They are
easy to overlook because they test a property rather than a behaviour.

| Suite | Measures |
| --- | --- |
| `EraIsolation.test.ts` | The built ESM import graph — what a **bundler** would follow |
| `EraLaziness.test.ts` | `WebAssembly.Module` compilations in a child process — what a **process** actually pays |

Both need every era listed. The second also needs each era's ledger and onchain-runtime package
names, **including the scope spelling, which is not consistent across eras**.

Those measure what an entry costs. What it *offers* is checked by `internal/era/conformance.ts` and
`EraSurfaceParity.test.ts` — see [the era seams](architecture.md#what-enforces-all-of-this).

## Conventions

- Test files live under `test/`, deliberately outside the build task's `src/**` inputs, so they do
  not invalidate build caching.
- Coverage excludes `test/**` — test files and helpers do not count toward coverage.
- Test timeout is 180 seconds; circuit execution with real proving keys is genuinely slow.
- Vitest runs with `globals: true`, so `describe`/`it`/`expect` need no import.
- Effect code should use `@effect/vitest` — see the `effect-ts` skill's testing reference.

## Before opening a PR

```bash
yarn lint
yarn test
```

CI additionally runs both ledger-era legs separately, a changeset check, and a set of security
scanners. If you changed documentation, see [writing documentation](docs.md) for the checks that
apply there.
