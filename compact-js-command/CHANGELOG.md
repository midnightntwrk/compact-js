# @midnightntwrk/compact-js-command

## 6.2.0-rc.0

### Minor Changes

- [#168](https://github.com/midnightntwrk/compact-js/pull/168) [`3161f09`](https://github.com/midnightntwrk/compact-js/commit/3161f093559710af1d3ef0396c1e865e3408f22a) Thanks [@whankinsiv](https://github.com/whankinsiv)! - feat(compact-js-command): `--ledger-era 10` drives every command on ledger 10, through
  `@midnightntwrk/compact-js/v10/effect`. Use it with a `contract.config.ts` that imports `/v10/effect`
  and a contract compiled with `compactc --feature-ledger-10` (0.38 or later; without the flag compactc
  still targets ledger 9). As with the other eras, a configuration built for a different era is refused,
  naming both.

  Ledger 10's zswap state files differ from ledger 8 and 9's: the runtime no longer records tree
  positions, so `--output-zswap` writes no `currentIndex` and no per-input `mt_index`, and
  `--input-zswap` reads that shape. The default era is still 9.

  The era registry now reaches each era through `import()` rather than a static import, so an
  invocation compiles the WASM of the era it selected plus the bound one, instead of all three. A
  third era would otherwise have made every `--ledger-era 9` invocation pay ~12.5 MB of eager
  compilation for an era it never asked for. `EraLaziness.test.ts` measures it, in the CLI as in the
  library.

- [#165](https://github.com/midnightntwrk/compact-js/pull/165) [`d1db038`](https://github.com/midnightntwrk/compact-js/commit/d1db038a83b58c4b1c163dd4268e38331e4585bd) Thanks [@VanessaPC](https://github.com/VanessaPC)! - feat: carry ledger 10 inner proofs from execution through to the assembled call

  A circuit can verify a proof in-circuit on ledger 10, and compact-runtime-v2 reports those proofs on
  its call proof data. Neither package surfaced them, so a call built for such a circuit was missing
  them — and because the ledger's parameter is optional, it was missing them _silently_: the call
  assembled cleanly and failed only on chain. Circuits that do not use `inner_proof` were unaffected,
  which is why the gap was easy to miss.

  - `@midnightntwrk/compact-js` exposes them on `ContractCallPrivate` as `innerProofs`, for every call
    in the tree rather than only the root — a callee's circuit can verify a proof too.
  - `@midnightntwrk/compact-js-command`'s `circuit` command forwards them to `ContractCallPrototype`.

  `innerProofs` is a plain `readonly Uint8Array[]` and is **not** optional. A line with no
  `inner_proof` instruction reports none, and that is normalised to an empty array, so consumers can
  read it without first testing which era produced the call.

  The list is never filtered. An `inner_proof` whose guard was false still contributes an entry, which
  may be empty, and the ledger matches entries to instructions by position — so dropping the empty one
  would shift every later proof onto the wrong instruction.

  Ledger 8 and 9 are untouched in practice: their `ContractCallPrototype` takes ten arguments and
  ledger 10's takes eleven, so the eleventh is supplied only when there is something to supply, and
  those eras' calls are built exactly as they were before.

  The commands drive ledger 10 through `--ledger-era 10`, and a ledger 10 test contract that verifies
  an inner proof shows the proof its witness supplied reaching the call `circuit` writes. The runtime
  checks that proof against the circuit's key and public input as it runs, so one that does not hold
  fails the call before anything is written; the test pins that too. Also covered: compile-time
  conformance pinning which runtime lines report inner proofs, type tests on the public shape, a real
  era 9 execution showing the empty normalisation on every call in a tree, and unit tests on the
  argument the command appends.

- [#166](https://github.com/midnightntwrk/compact-js/pull/166) [`61808e8`](https://github.com/midnightntwrk/compact-js/commit/61808e838da3ce493ed4e36f3017a387c711e082) Thanks [@VanessaPC](https://github.com/VanessaPC)! - feat: move ledger 9 to `@midnightntwrk/compact-runtime-v1` (line 0.23)

  Ledger 9 bound `@midnight-ntwrk/compact-runtime@0.22`. It now binds `@midnightntwrk/compact-runtime-v1@0.23.0`,
  the same runtime republished under a versioned name. This moves the **bound** era, so the unsuffixed
  `@midnightntwrk/compact-js/effect` entry and `/v9` both follow it.

  **This completes the change the `runtimePackage` lookup was added for.** When `/v10` shipped, that
  lookup guarded a collision that did not yet exist: ledger 9 was on `'0.22'` and ledger 10 on
  `'0.23'`, so the line alone still discriminated and the pairing assertion in `CompactRuntime.test.ts`
  could not fail. Two eras now genuinely share line `'0.23'` and only `Ledger.era.runtimePackage` tells
  them apart. `Ledger.Era['runtime']` is correspondingly `'0.16' | '0.23'` — three bound majors, two
  lines — which the type tests now assert, so the line cannot quietly be mistaken for an identity again.

  Consumers reading `Ledger.era.runtime` will see `'0.23'` where they saw `'0.22'`. Anything that needs
  to tell the two 0.23 lines apart must read `runtimePackage`.

  **Contracts compiled for ledger 9 must be recompiled.** Not because the new runtime rejects them —
  it never sees them. An artifact emitted by compactc 0.37 opens with
  `@midnight-ntwrk/compact-runtime`, and compact-js no longer installs or binds that package, so the
  artifact resolves whatever copy the consumer's own project happens to have, or fails to resolve at
  all. Where one is present it may well execute, and then diverge from the facade: the two are
  separate module instances, and a tree holding a second `onchain-runtime-v4` surfaces that as
  `ContractConfigurationError: Failed to set the maintenance authority on the given contract state`.

  compactc 0.38 emits `@midnightntwrk/compact-runtime-v1` and asserts `0.23.0-rc.0`, which the GA
  runtime accepts. The repository's own ledger 9 fixtures are rebuilt on 0.38.0-rc.0, and
  `COMPACTC_VERSION` moves with them.

  Verifier keys are unaffected: 0.38 still emits `verifier-key[v7]` for ledger 9, so the era's
  operation version stays `'v4'` and existing deployments keep resolving.

  **Why major rather than minor.** Three things break for an existing consumer: ledger 9 artifacts
  have to be recompiled, `Ledger.era.runtime` changes value from `'0.22'` to `'0.23'`, and
  `@midnight-ntwrk/compact-runtime` is no longer installed — so anything that reached it transitively
  through compact-js loses it.

  **Era 10's CI leg is switched on.** It was scaffolded and excluded from the matrix because no
  compactc targeted the era; 0.38's `--feature-ledger-10` does, and this change brings that compiler
  in. The leg builds the era's fixtures and runs a ledger 10 contract end to end through
  `/v10/effect` — deploy, circuit, and the state conversions — rather than only checking the
  artifacts exist. It needs **no resolution scope**, because a ledger 10 artifact names
  `@midnightntwrk/compact-runtime-v2` itself; that answers [#60](https://github.com/midnightntwrk/compact-js/issues/60), which had been left open pending
  evidence.

  The old `@midnight-ntwrk/compact-runtime` dependency is dropped from all three packages. Era 8 is
  untouched — it keeps its own 0.16 line under the `compact-runtime-ledger8` alias, and its compactc
  still emits the unsuffixed specifier, so the resolution-scope recipe for ledger 8 is unchanged.

### Patch Changes

- [#144](https://github.com/midnightntwrk/compact-js/pull/144) [`6c36989`](https://github.com/midnightntwrk/compact-js/commit/6c369892c0b4c4ed00646e514c50404670eb2103) Thanks [@VanessaPC](https://github.com/VanessaPC)! - fix(compact-js-command): take the `wallet-sdk-address-format` build that drops `@subsquid/scale-codec`

  `@subsquid/scale-codec` and its two `util-internal-*` dependencies declare `GPL-3.0-or-later` in their own
  manifests. Nothing here chose them: `compact-js-command` depends on `@midnightntwrk/wallet-sdk-address-format`
  for one call — `parseBech32mToHex` in `compiledContractReflection.ts` — and every published 3.x and 4.0.x
  release of that package pulls scale-codec in turn. An Apache-2.0 CLI should not be shipping a GPL dependency,
  and the scan gate started saying so once it grew a licence allowlist.

  Upstream has replaced scale-codec with its own `ScaleBigInt`, so the fix is to take that build:
  `4.0.2-canary.20261208123423-38c7ac3`. The API `parseBech32mToHex` uses is unchanged — `MidnightBech32m.parse`,
  its `network`, and `UnshieldedAddress.codec.decode(…).hexString` — and `UserAddress` is a plain `string` alias
  on ledger 9, so the call site does not move. A root `resolutions` entry collapses the copy that
  `@midnight-ntwrk/midnight-js-utils` asks for onto the same build, since the dev toolchain reached the same GPL
  packages by its own path.

  It is a canary because no stable release carries the fix yet; replace the pin, in both places, with `4.0.2`
  when one ships.

  Two duplicates fall out with it: the hyphen-scoped `@midnight-ntwrk/ledger-v8`, which only the 3.1.2 address
  format wanted and which was a second copy of an era-8 ledger the repository already binds as
  `@midnightntwrk/ledger-v8`, and a second `@midnightntwrk/ledger-v9`, now that one 1.0.2 serves both the exact
  and the caret range.

- [#141](https://github.com/midnightntwrk/compact-js/pull/141) [`20c9300`](https://github.com/midnightntwrk/compact-js/commit/20c930049a978b8039bca022e8c708c636f1448e) Thanks [@jtsang586](https://github.com/jtsang586)! - fix(compact-js-command): print a `contract.config.ts` type error that TypeScript reports as a chain of messages as
  readable text, each message nested under the one it explains, instead of `[object Object]`.

- [#149](https://github.com/midnightntwrk/compact-js/pull/149) [`f09020b`](https://github.com/midnightntwrk/compact-js/commit/f09020b86e2e953890c32443e84cb5e5713e1a96) Thanks [@VanessaPC](https://github.com/VanessaPC)! - docs: correct the CLI reference and document the file-system providers

  The CLI reference documented a `-n | --network` global option, and showed `network: 'undeployed'` in the sample
  `contract.config.ts`. Neither has existed for some time — `network` appears nowhere in either package's source.
  Because a configuration's `config` property is typed `Record<string, any>`, the sample's key type-checked and was
  then ignored, so following the README produced a setting that silently did nothing.

  Also undocumented, and now covered:

  - **`maintain circuit`**, an entire shipped command. Its final `vkPath` argument decides between two opposite
    outcomes — supplied, the circuit is added or replaced; omitted, the circuit is **removed** — which is worth
    knowing before running it against deployed state.
  - **`--ledger-era`**, with a new section on the fact that an invocation's era is chosen twice (by this option and
    by the import at the top of `contract.config.ts`), that the two are reconciled and the command fails naming
    both when they disagree, and which options ledger 8 rejects outright.
  - **`--output-oc`**, which is how `deploy` hands a contract's initial on-chain state to `circuit --input`, and
    how `circuit` writes the updated state for the next call. Without it a deployment leaves nothing local to call
    against.
  - `--output-result`, `--output-events`, `--input-ledger-params`, and the `-o`/`-i` aliases.

  Two further corrections found while editing: `--input-zswap` was described as being supplied via `--input-ps`,
  and `--new-signing-kind` defaults to the selected ledger era's own default rather than a hardcoded `'schnorr'`.

  `compact-js-node` documented one of its three services. `FileSystemContractStateProvider` and
  `FileSystemContractModuleProvider` — the two that back the `circuit` command's `--contract-states-dir` and
  `--contract-modules-dir`, and what you use when executing circuits through the library — are now documented,
  including their lazy resolution, the era argument, and the bare-specifier constraint that makes a modules
  directory outside the project unloadable.

- [#147](https://github.com/midnightntwrk/compact-js/pull/147) [`2e4ce18`](https://github.com/midnightntwrk/compact-js/commit/2e4ce183ac338dfe0f9aa1e946b4c5fc706abc10) Thanks [@VanessaPC](https://github.com/VanessaPC)! - fix(compact-js-command): write an undefined private state to `--output-ps` as JSON `null`

  `deploy` and `circuit` wrote an empty `--output-ps` for every contract whose private state is `undefined`, and
  `circuit --input-ps <that file>` then rejected it as malformed JSON — so the deploy → circuit and circuit →
  circuit round trips were impossible for all of them. Anything built with `CompiledContract.withVacantWitnesses`
  has that shape.

  `JSON.stringify(undefined)` returns `undefined`, not a string, and TypeScript types the return as `string`, so
  both call sites compiled. At runtime `writeFileString` encodes through `new TextEncoder().encode(data)`, whose
  WebIDL argument is `optional USVString input = ""` — passing `undefined` selects the default, so the file lands
  at 0 bytes rather than holding the text `undefined`. Reading it back, `JSON.parse('')` throws and the failure
  names the file rather than the command that wrote it. `--output-ps` has a default, so this happened on every
  successful invocation, not only when the file was asked for.

  Both write sites now serialize through one helper that falls back to `null`: JSON's only encoding for "no
  private state", and the one the read side already resolves through `createInitialPrivateState()`. This is the
  write side of the round trip whose read side was fixed earlier; an empty `--input-ps` still fails, because a
  truncated file from an interrupted run must stay distinguishable from a deliberate one.

- Updated dependencies [[`f09020b`](https://github.com/midnightntwrk/compact-js/commit/f09020b86e2e953890c32443e84cb5e5713e1a96), [`cb1a324`](https://github.com/midnightntwrk/compact-js/commit/cb1a324d73aa0841014aeee8b67736d356646352), [`77c6918`](https://github.com/midnightntwrk/compact-js/commit/77c691868c59133b947b3aedc3f03df753dcccfd), [`4911a39`](https://github.com/midnightntwrk/compact-js/commit/4911a3998e7344b3a188aa2b77ce5d01a4f344de), [`3551d02`](https://github.com/midnightntwrk/compact-js/commit/3551d0284998cdfa5051e8bfd378d6bb92efc2aa), [`d1db038`](https://github.com/midnightntwrk/compact-js/commit/d1db038a83b58c4b1c163dd4268e38331e4585bd), [`3c8762c`](https://github.com/midnightntwrk/compact-js/commit/3c8762c5a87b572c84f93d39ae97c9814c94496c), [`61808e8`](https://github.com/midnightntwrk/compact-js/commit/61808e838da3ce493ed4e36f3017a387c711e082), [`0c194d3`](https://github.com/midnightntwrk/compact-js/commit/0c194d3fb1aaaa5493f63fdeb987e6cb66e1f432), [`f6b849a`](https://github.com/midnightntwrk/compact-js/commit/f6b849a9c63589c5614b51a5c8f671f8d7202ead)]:
  - @midnightntwrk/compact-js-node@6.2.0-rc.0
  - @midnightntwrk/compact-js@6.2.0-rc.0

## 6.1.0

### Minor Changes

- [#113](https://github.com/midnightntwrk/compact-js/pull/113) [`0fb3290`](https://github.com/midnightntwrk/compact-js/commit/0fb3290ba713764bdebcc5b10de2f3a358edeea3) Thanks [@VanessaPC](https://github.com/VanessaPC)! - Both packages now depend on `@midnightntwrk/platform-js@4.0.0` instead of the release candidate
  `4.0.0-rc.0`.

  No import specifier or call site in either package moved. The upstream diff is the package's own
  licence headers, a shipped `NOTICE` file, and the `Context.Tag` keys of the `Configuration`
  services, which took their final spelling:

  | service   | `4.0.0-rc.0`                                       | `4.0.0`                                                   |
  | --------- | -------------------------------------------------- | --------------------------------------------------------- |
  | `Keys`    | `@midnightntwrk/platform-js/Configuration#Keys`    | `@midnightntwrk/platform-js/effect/Configuration/Keys`    |
  | `Network` | `@midnightntwrk/platform-js/Configuration#Network` | `@midnightntwrk/platform-js/effect/Configuration/Network` |

  A key identifies the service, so anything still resolving platform-js at `4.0.0-rc.0` builds a
  `Configuration.layer` that does not provide the `Keys` in `ContractExecutable.Context`. Install
  `4.0.0` across the dependency graph and the requirement is met again.

  ```sh
  npm install @midnightntwrk/platform-js@4.0.0
  ```

### Patch Changes

- Updated dependencies [[`0fb3290`](https://github.com/midnightntwrk/compact-js/commit/0fb3290ba713764bdebcc5b10de2f3a358edeea3)]:
  - @midnightntwrk/compact-js@6.1.0
  - @midnightntwrk/compact-js-node@6.1.0

## 6.0.0

### Major Changes

- [#103](https://github.com/midnightntwrk/compact-js/pull/103) [`a10b233`](https://github.com/midnightntwrk/compact-js/commit/a10b23372b464cba0e27cc78d7148c2fe271d99b) Thanks [@whankinsiv](https://github.com/whankinsiv)! - **BREAKING CHANGE:** ledger 9 moves to compact-runtime 0.22 (compactc 0.37). The ledger 9 era now
  pairs with runtime line `0.22`, still over onchain-runtime-v4, so `Ledger.era.runtime` and
  `CompactRuntime.line` on the unsuffixed and `/v9` entries read `'0.22'`. The ledger 8 entry (`/v8`,
  runtime 0.16) is unchanged.

  To upgrade a ledger 9 project:

  - **Recompile with compactc 0.37.** Artifacts built by compactc 0.36 or earlier expect an older
    runtime line and fail runtime 0.22's version check on import.
  - **Move your own runtime pins to 0.22.** A compiled contract imports
    `@midnight-ntwrk/compact-runtime` from where its own file lives and accepts no other minor, so a
    recompiled contract fails on import wherever that still resolves to 0.21. Update any direct
    dependency on the runtime, and any scoped alias or nested `node_modules` that gives ledger 9
    artifacts their runtime ("Running both eras in one process" in the README).
  - **Compare verifier keys after recompiling.** compactc 0.37 can emit a different circuit for
    unchanged source, and with it a different verifier key; a circuit that calls `mintShieldedToken`
    is one example. A deployed contract still holds the key it was deployed with, so a cross-contract
    call to it fails with `ImplementationMismatch`. For each circuit whose key changed, replace the
    on-chain key with a maintenance update, or redeploy the contract.

  Runtime 0.22 lower-cases contract addresses and rejects an invalid one when the circuit context is
  built: `CompactRuntime.createCircuitContext` throws a `CompactError`, which
  `ContractExecutable.circuit` reports as a `ContractRuntimeError`. The addresses in
  `CallResult.calls` and in emitted events, and the keys of `CallResult.gasCosts`, are lower-case
  whatever spelling the caller supplied, so lower-case an address before comparing it with one the
  runtime reported or looking it up in `gasCosts`. The CLI lower-cases its `contract_address`
  argument, and accepts an upper-case contract address as before.

### Patch Changes

- [#109](https://github.com/midnightntwrk/compact-js/pull/109) [`8b629a4`](https://github.com/midnightntwrk/compact-js/commit/8b629a40035d0612e1f56bd4d433b7b459a56f07) Thanks [@VanessaPC](https://github.com/VanessaPC)! - `circuit` now accepts an `--input-ps` file holding JSON `null` when the contract's initial private
  state is `null`, and hands the circuit that `null` unchanged.

  JSON cannot encode `undefined`, so a `null` payload is ambiguous: it is either the faithful
  encoding of a contract with no private state, or a file that has lost the state it was meant to
  carry. `createInitialPrivateState()` is what tells the two apart, but the guard admitted only
  `undefined` — a contract whose initial private state is `null` was rejected by the very file
  `deploy` had just written for it, making the deploy → circuit round trip impossible. Two lines
  below, `rawPrivateState ?? undefined` then coerced a legitimate `null` to `undefined`, so even an
  admitted file reached the circuit as the wrong value.

  Contracts whose private state is `undefined` are unaffected: a `null` file still resolves to
  `undefined`, and every other contract still gets the same refusal rather than a well-formed intent
  built from an invented state.

  See midnightntwrk/compact-js#30.

- Updated dependencies [[`a10b233`](https://github.com/midnightntwrk/compact-js/commit/a10b23372b464cba0e27cc78d7148c2fe271d99b), [`bbbe206`](https://github.com/midnightntwrk/compact-js/commit/bbbe20662c33eb0341898914c61c9d86b1cc097a), [`89064f0`](https://github.com/midnightntwrk/compact-js/commit/89064f01e427edca0fea43e9a75bc80047ff4868)]:
  - @midnightntwrk/compact-js@6.0.0
  - @midnightntwrk/compact-js-node@6.0.0

## 5.0.0

### Major Changes

- [#100](https://github.com/midnightntwrk/compact-js/pull/100) [`0fbdf13`](https://github.com/midnightntwrk/compact-js/commit/0fbdf13310b6368265c25bc93dd95fa96d6e793e) Thanks [@VanessaPC](https://github.com/VanessaPC)! - **BREAKING CHANGE:** both packages now depend on `@midnightntwrk/platform-js@4.0.0-rc.0` — the npm
  scope without the dash — instead of `@midnight-ntwrk/platform-js@^3.0.0`. Versions up to `3.0.0`
  stay on npm under the old name and get no further releases.

  This reaches a consumer because platform-js types are part of `compact-js`'s public API. The
  `Context.Tag` keys of platform-js's `Configuration` services moved to the new scope with the
  package, so the two packages' `Keys` and `Network` services are now distinct services that happen
  to share a shape. `ContractExecutable.Context` is `ZKConfiguration | Configuration.Keys`, and a
  `Configuration.layer` built from `@midnight-ntwrk/platform-js@3` no longer provides the `Keys` this
  release requires — the effect stays unsatisfied, as a type error rather than a runtime surprise.
  Move every package in a dependency graph to the new scope together.

  ```sh
  npm uninstall @midnight-ntwrk/platform-js
  npm install @midnightntwrk/platform-js@4.0.0-rc.0
  ```

  ```ts
  // before
  import * as Configuration from '@midnight-ntwrk/platform-js/effect/Configuration';
  // after
  import * as Configuration from '@midnightntwrk/platform-js/effect/Configuration';
  ```

  Nothing else about the dependency changed: platform-js 4.0.0-rc.0's type surface is identical to
  3.0.0's, so no call site in either package moved beyond its import specifier. The release is also
  ESM-only now, built straight to `dist/` with the `effect/*/package.json` stub folders replaced by
  `typesVersions`. Both packages already resolve it under `moduleResolution: bundler`, which reads
  the `exports` conditions directly; a consumer on `node10` resolution gets the subpath types from
  `typesVersions`, and one on `Node16`/`NodeNext` needs TypeScript 5.8 or later if it is CommonJS.

### Patch Changes

- Updated dependencies [[`185d9f0`](https://github.com/midnightntwrk/compact-js/commit/185d9f04e2752ab321cb28cc507f94953550c40e), [`0fbdf13`](https://github.com/midnightntwrk/compact-js/commit/0fbdf13310b6368265c25bc93dd95fa96d6e793e), [`ce74075`](https://github.com/midnightntwrk/compact-js/commit/ce74075139afc4544a76b2cc022f3bb3e943f897)]:
  - @midnightntwrk/compact-js@5.0.0
  - @midnightntwrk/compact-js-node@5.0.0

## 4.0.0

### Major Changes

- [#78](https://github.com/midnightntwrk/compact-js/pull/78) [`6e2c2db`](https://github.com/midnightntwrk/compact-js/commit/6e2c2db6842bc7726e37c590ee439058e6d7a308) Thanks [@VanessaPC](https://github.com/VanessaPC)! - The published packages move from the `@midnight-ntwrk` scope to `@midnightntwrk`, and from GitHub Packages to npmjs.

  Update the dependency names and every import:

  ```diff
  -import { ContractExecutable } from '@midnight-ntwrk/compact-js/effect';
  +import { ContractExecutable } from '@midnightntwrk/compact-js/effect';
  ```

  This includes the import at the top of a `contract.config.ts`. Mixing the two scopes in one project loads two copies of the library with no warning.

  Installing no longer needs a GitHub Packages token, for these three packages or for anything they depend on. Upstream dependencies that are still published under `@midnight-ntwrk` — `compact-runtime`, `platform-js`, `midnight-js-*` — keep that scope but now resolve from npmjs, so a clean clone installs anonymously.

  `compact-js-command` follows the same rename in one of its own dependencies, `@midnight-ntwrk/wallet-sdk-address-format@3.1.0` to `@midnightntwrk/wallet-sdk-address-format@3.1.2`. Nothing from it is re-exported, so this is visible only to a project that pins or dedupes that package itself.

  `@midnight-ntwrk/compact-js`, `-node` and `-command` stop receiving updates at 3.0.2. There is no alias mirror under the old scope.

### Minor Changes

- [#78](https://github.com/midnightntwrk/compact-js/pull/78) [`6e2c2db`](https://github.com/midnightntwrk/compact-js/commit/6e2c2db6842bc7726e37c590ee439058e6d7a308) Thanks [@VanessaPC](https://github.com/VanessaPC)! - Let the CLI state a signing key's signature scheme, and stop interpolating the key into an error.

  `compact-js-command` gains `--signing-kind schnorr|ecdsa`, which feeds `keys.signingKind` and so
  takes precedence over `KEYS_SIGNING_KIND` and the contract configuration; omitting it leaves both
  in force. `maintain contract` gains `--new-signing-kind` for the new authority key, which
  previously always took platform-js's default and so installed a Schnorr authority for a caller
  rotating to ECDSA. The new key's scheme now defaults to the selected era's own, and `--signing` is
  documented as the secret key it is rather than "a public BIP-340 signing key". Choosing `ecdsa`
  under `--ledger-era 8` is refused by name, as it already was through the library.

  Neither option validates the key against the scheme: both schemes use 32-byte scalars and ledger 9
  derives a valid verifying key from the same bytes under either, so naming the scheme stops the CLI
  choosing silently — it cannot detect a caller who names it wrongly.

  In `compact-js`, the error raised when a signature verifying key cannot be derived named the whole
  signing key. It rendered as `[object Object]` only because platform-js tags keys; before that it
  printed the secret key verbatim. It now names the scheme and the key's byte length.

### Patch Changes

- Updated dependencies [[`74c41c4`](https://github.com/midnightntwrk/compact-js/commit/74c41c46525ecd122832e5aa36a49c21ff4d50c1), [`6e2c2db`](https://github.com/midnightntwrk/compact-js/commit/6e2c2db6842bc7726e37c590ee439058e6d7a308), [`6e2c2db`](https://github.com/midnightntwrk/compact-js/commit/6e2c2db6842bc7726e37c590ee439058e6d7a308)]:
  - @midnightntwrk/compact-js@4.0.0
  - @midnightntwrk/compact-js-node@4.0.0
