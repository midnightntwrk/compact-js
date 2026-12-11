# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Compact.js is a monorepo containing three packages for working with smart contracts compiled with the Compact language:

- **`compact-js`**: Core TypeScript-based execution environment that runs contracts compiled by `compactc`
- **`compact-js-node`**: Node.js-specific implementations of Compact.js service types (e.g., `ZKFileConfiguration` for file system ZK assets)
- **`compact-js-command`**: CLI utilities that provide an opinionated command line interface for executing compiled contracts

The project heavily uses the Effect library for dependency injection, error handling, and concurrency.

## Build & Development

### Environment
- **Node version**: >= 22
- **Package manager**: Yarn 4.10.3
- **Build orchestration**: Turbo (manages tasks and caching)

### Key Commands

**Build**:
```bash
yarn build              # Build all packages
yarn build:turbo        # Using turbo directly (shows cached state)
cd <package> && yarn build  # Build specific package
```

**Testing**:
```bash
yarn test               # Run all tests
cd <package> && yarn test   # Test specific package
yarn test -- --ui      # Run tests with UI dashboard
yarn test -- --coverage # Run with coverage report
```

**Linting & Formatting**:
```bash
yarn lint               # Run ESLint across monorepo
yarn lint --fix         # Fix lint issues automatically
```

**Clean**:
```bash
yarn clean              # Remove all build artifacts
yarn clean-build        # Clean and rebuild
```

**Packaging**:
```bash
yarn package            # Package all workspaces for distribution
```

### Project Structure

```
compact-js/
├── compact-js/          # Core execution environment
├── compact-js-node/     # Node.js platform implementations
├── compact-js-command/  # CLI utilities
├── eslint.config.mjs    # Shared ESLint config
├── vitest.config.ts     # Root test config (projects per package)
├── turbo.json           # Turbo task definitions
└── tsconfig.base.json   # Base TypeScript config
```

Each package has:
- `src/` - Source code (exports main and `/effect` subpaths)
- `test/` - Test files (`*.test.ts`) and shared test helpers
- `vitest.config.ts` - Package-specific test config
- `tsconfig.json` - Package-specific TypeScript config

## Testing

- **Framework**: Vitest (globals enabled)
- **Test location**: Each package's `test/` directory as `*.test.ts` (e.g. `test/effect/`)
- **Coverage reporting**: HTML, LCOV, JSON formats to `coverage/` directory
- **Test timeout**: 180 seconds
- **Environment**: Node.js
- **Running tests**:
  ```bash
  yarn test               # All tests
  yarn test -- path/to/file.test.ts  # Specific test file
  yarn test -- --ui       # Interactive UI
  ```

## Code Quality Standards

### ESLint Rules
- TypeScript-ESLint recommended + stylistic rules
- Simple import sort (imports grouped: external, parent, sibling, index)
- Unused imports detection and removal
- Import-x resolver with TypeScript support

### Comment Budget

> [!IMPORTANT]
> **Comments must not exceed roughly 30% of the lines of code a change adds, and the code must
> carry the explanation.** Measured per change, over the whole diff, counting **every** comment
> line — JSDoc and `@remarks` included, not just inline `//`.

A change that adds 30 lines of code has a budget of about 9 comment lines. 30% is a **ceiling, not
a quota**: being well under it is a good sign, and no comment should ever be added to reach it.

Make the code explanatory first, and reach for a comment only for what a name cannot carry:

- Name the thing instead of captioning it. A named type, a named constant, or an extracted helper
  with a precise name removes the comment that would have described it.
- Spend the budget on **why** — the constraint, the upstream quirk, the "do not 'fix' this"
  warning. Never on *what* the next line does; the code already says that.
- Keep the design journal out of the source. "What this used to do", rejected alternatives,
  investigation notes and issue narratives belong in the PR description or the commit message,
  where they are dated and searchable. A type test pins a rejected spelling far better than a
  comment asking the next reader not to retry it.
- Prune as you go: a stale comment in code you are already touching is a defect, not a leftover.

This is a budget, not a ban — one dense declaration may still deserve a real `@remarks` block, and
every exported declaration in a package's public API still carries a TSDoc block with a `@category`
tag, which is what groups it in the generated documentation. It is the **prose-to-code ratio across
the change** that has to land near 30%, so an expensive block on one declaration has to be paid for
by restraint elsewhere.

### The `@category` set

`@category` is a **closed set**. It is what sections the generated API reference, so an invented
value does not fail anything — it silently creates a one-item section, which is how `models` (one
use) came to sit beside `model` (twenty-three).

| Category | For |
| --- | --- |
| `constructors` | Functions building a value of the module's type |
| `combinators` | Functions transforming such a value, usually in a `pipe` |
| `accessors` | Functions reading a value out of one |
| `conversions` | Converting between representations — encode, decode, era conversions |
| `composition` | The ledger composition surface: intents, transactions, offers |
| `execution` | Running a constructor or a circuit |
| `commands` | The CLI commands |
| `services` | Effect `Context` tags |
| `layers` | Effect `Layer`s providing those services |
| `guards` | Type guards and validators |
| `errors` | Error types and their constructors |
| `model` | Types and interfaces describing data — **singular** |
| `era` | Era descriptors and era-varying bindings |

Adding a category means adding it here *and* to `categoryOrder` in `typedoc.json`. Prefer an
existing one: a category with a single member is usually a naming disagreement, not a new concept.

### Formatting
- Prettier (via eslint-plugin-prettier)
- Config in `.prettierrc.json`

### Ignored Patterns
- Build output: `dist/`, `build/`, `*.d.ts`
- Generated code: `gen/`, `generated/`, `managed/`
- Dependencies: `node_modules/`, `.yarn/`
- Coverage: `coverage/`, `reports/`

## Architecture Notes

### Monorepo Structure (Turbo)
- `turbo.json` defines task dependencies and caching strategy
- Build tasks cache outputs in `dist/`, `build/`, `src/**/managed/`
- Test tasks depend on prior `^build` (packages must build before testing)
- Parallel execution within task boundaries

### Effect Library Usage
The codebase heavily leverages Effect for:
- Typed error handling (Result/Either-like patterns)
- Dependency injection (Context)
- Async operations (Effect monad)
- Resource management

Exports use both direct paths (`.`) and `/effect` subpaths for Effect-integrated APIs.

> [!IMPORTANT]
> **Use the `effect-ts` skill when writing, modifying, or reviewing any Effect code.**
> This repo is written in Effect and idiomatic usage matters. Before touching `.ts` files
> that import from `effect`, `@effect/*`, or the `/effect` subpaths, invoke the skill (`/effect-ts`,
> located at `.claude/skills/effect-ts/` in the repo root) and follow its guidance.
>
> In particular:
> - Prefer `Effect.gen` for sequencing and typed `Data.TaggedError` / `Schema.TaggedError` for
>   domain failures over `Effect.die` or plain `Error`.
> - Compose `Layer`s at the composition root; effects should declare requirements via `Context`,
>   not provide layers inside business logic.
> - Use bounded concurrency, `Ref` for shared state, and `Effect.acquireRelease`/scopes for resources.
> - **Consult `.claude/skills/effect-ts/references/anti-patterns.md` and avoid the listed
>   non-idiomatic patterns** — this is the reference to check when a change "works" but doesn't
>   look like the surrounding Effect code.
>
> When unsure which reference applies, start from `SKILL.md`'s "Reference Documents" index.

### Contract Configuration
Compact.js commands operate on contracts compiled by `compactc`. The workflow requires:
1. A `.compact` source file compiled to JavaScript runtime + TypeScript declarations + ZK assets
2. A TypeScript configuration file (`contract.config.ts`) that:
   - Imports the compiled contract executable
   - Defines private state types and initial values
   - Implements required Witnesses
   - Optionally provides default command configuration

### Key Concepts
- **Witnesses**: Contract implementations of required private functionality
- **ZK Assets**: Prover and verifier keys from compilation
- **Private State**: User-defined state separate from on-chain state
- **Runtime**: The JavaScript executable generated by `compactc` (distinct from `@midnight-ntwrk/compact-runtime`)

## Internal Dependencies

- Core Effect packages: `@effect/platform`, `@effect/platform-node`, `@effect/cli`
- Midnight libraries: `@midnight-ntwrk/compact-runtime`, `@midnightntwrk/ledger-v9` (reached only through the `Ledger` facade), `@midnightntwrk/platform-js`
- Dev: Vitest, TypeScript, ESLint, TypeScript-ESLint

## Era Seams (Ledger + Compact Runtime)

An era is a ledger generation *and* the compact-runtime line paired with it — they bump together
(ledger 9 ↔ runtime 0.22 ↔ onchain-runtime-v4). Each half has its own seam, and a swap always
touches both:

- **Ledger**: all ledger API is reached through the `Ledger` facade
  (`compact-js/src/effect/Ledger.ts`); only the era bindings under
  `compact-js/src/effect/internal/ledger/` may import a `@midnightntwrk/ledger-v<N>` package
  directly.
- **Runtime**: all compact-runtime API is reached through the `CompactRuntime` facade
  (`compact-js/src/effect/CompactRuntime.ts`); only the bindings under
  `compact-js/src/effect/internal/runtime/` may import `@midnight-ntwrk/compact-runtime`
  directly.

ESLint (`no-restricted-imports`) enforces both restrictions; tests are exempt. The shared era
model (`LedgerMajor`, `RuntimeLine`, the `Era` descriptor) lives above both seams in
`compact-js/src/effect/internal/era.ts`. Ledger calls that cross the WASM boundary go through
`Ledger.tryConvert` (the CLI knows it as `tryLedger`, from `makeIntents(ledger)` in
`internal/command.ts`) so a rejection surfaces as a typed `ContractRuntimeError` rather than a
defect.

**An era is an argument, not a module path.** The things that do era work — the state conversions
(`internal/ledger/conversions.ts`), contract execution (`internal/executable.ts`), the boundary
wrapper (`internal/boundary.ts`), and the CLI's four command handlers
(`compact-js-command/src/effect/internal/*Command.ts`) — take their bindings as parameters and live
above both seams. The facades are applications of those factories: `effect/Ledger.ts`,
`effect/CompactRuntime.ts` and `effect/ContractExecutable.ts` apply them to whatever `current.ts`
binds, and `internal/era/v<N>{Ledger,Runtime,Executable}.ts` apply them to a pinned pair, which is
what `/v8/effect` and `/v9/effect` export. So an era entry *selects* an era rather than labelling
the bound one, and both can be live in one process. Types follow the same rule: every era-varying
type in the public API is derived from the binding arguments rather than declared per era.

The CLI is the same pattern one package out. `compact-js-command/src/effect/internal/era/` holds the
contract the handlers are written against (`binding.ts` — `CommandLedger`, `CommandRuntime`,
`CommandExecutable`, `EraCapabilities`), one application per era (`v8.ts`, `v9.ts`, built from the
era-*pinned* library entries), the set of selectable eras (`eras.ts`, a leaf so `options.ts` can read
it without a cycle), and the lookup `--ledger-era` resolves through (`registry.ts`). `effect/index.ts`
is the only module that imports the registry, which is what keeps the era modules — they import the
command modules — out of a cycle with `internal/command.ts`.

An invocation's era is chosen **twice**: `--ledger-era` picks the era of the intents, conversions and
state files, and the import at the top of the user's `contract.config.ts` picks the executable's.
`invocationHandler` reconciles them against `ContractExecutable.era` and fails naming both. Neither
choice can make a *compiled artifact* resolve its own `@midnight-ntwrk/compact-runtime` — that is a
resolution-level fact about the project holding the artifacts, and the era 8 vitest projects model it
(the CLI's scopes the redirect to importers under `managed-v8`, because the CLI holds both lines at
once).

Two things deliberately stay era-free rather than era-parameterised. `Contract.ts` describes what
`compactc` generates and must fit a contract compiled for any era, so it does not name the runtime's
`CircuitContext` or `CircuitResults`, and it says circuits and `initialState` *settle to* their
result (`Contract.Awaitable`) because 0.31.1 generates a synchronous contract and 0.34 an
asynchronous one; the executable narrows to its own era at the call. And the contract-event modules
are era-*gated* rather than parameterised — ledger 8 cannot emit events at all, so they are absent
from that entry (`internal/contractEventsSurface.ts`). The CLI gates the same way: a capability an
era lacks is *absent* from its `EraCapabilities`, and the handler reads the absence to reject the
options that depend on it.

**To add a new era**, follow [`docs/contributing/adding-an-era.md`](docs/contributing/adding-an-era.md)
— the eleven-step checklist, worked as ledger 10 / runtime 0.23, including which steps are already
done and which are blocked on upstream. It lives there rather than here so contributors and agents
read the same copy; do not restate it in this file.

The human-facing explanation of everything above is
[`docs/contributing/architecture.md`](docs/contributing/architecture.md), and the test machinery
that holds it up is [`docs/contributing/testing.md`](docs/contributing/testing.md).

## Notes for Contributors

- Test files live under `test/`, outside the build task's `src/**` inputs, so they don't invalidate build caching
- Generated files in `managed/` and `managed-v*/` directories are gitignored, not checked in; the
  `build-compact*` scripts regenerate them, which is why `build` runs before the era test legs
- Coverage excludes `test/**` (test files and helpers are not counted toward coverage)
- New packages must follow the same structure and export pattern
