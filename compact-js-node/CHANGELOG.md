# @midnightntwrk/compact-js-node

## 6.2.0-rc.0

### Minor Changes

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

- [#127](https://github.com/midnightntwrk/compact-js/pull/127) [`f6b849a`](https://github.com/midnightntwrk/compact-js/commit/f6b849a9c63589c5614b51a5c8f671f8d7202ead) Thanks [@jtsang586](https://github.com/jtsang586)! - fix(compact-js-node): report a malformed `contract-info.json` as a `ZKConfigurationReadError`

  `ZKFileConfiguration` parsed the compiler's `contract-info.json` with an unguarded `JSON.parse` and assumed a
  `circuits` array, so a truncated or hand-edited manifest died with a defect instead of failing in the reader's typed
  channel. The manifest is now decoded with a schema, and either fault fails with `ZKConfigurationReadError` naming the
  circuit being read.

  The decode is strict: a circuit entry whose `proof` is missing or not a boolean is now also a
  `ZKConfigurationReadError`, where it used to be read by its truthiness. compactc always writes it as a boolean.

  A reader now reads the manifest once and shares the result between concurrent `getVerifierKeys` lookups. That includes a
  failed read: create a new reader to retry after fixing the file.

- Updated dependencies [[`cb1a324`](https://github.com/midnightntwrk/compact-js/commit/cb1a324d73aa0841014aeee8b67736d356646352), [`77c6918`](https://github.com/midnightntwrk/compact-js/commit/77c691868c59133b947b3aedc3f03df753dcccfd), [`4911a39`](https://github.com/midnightntwrk/compact-js/commit/4911a3998e7344b3a188aa2b77ce5d01a4f344de), [`3551d02`](https://github.com/midnightntwrk/compact-js/commit/3551d0284998cdfa5051e8bfd378d6bb92efc2aa), [`d1db038`](https://github.com/midnightntwrk/compact-js/commit/d1db038a83b58c4b1c163dd4268e38331e4585bd), [`3c8762c`](https://github.com/midnightntwrk/compact-js/commit/3c8762c5a87b572c84f93d39ae97c9814c94496c), [`61808e8`](https://github.com/midnightntwrk/compact-js/commit/61808e838da3ce493ed4e36f3017a387c711e082), [`0c194d3`](https://github.com/midnightntwrk/compact-js/commit/0c194d3fb1aaaa5493f63fdeb987e6cb66e1f432)]:
  - @midnightntwrk/compact-js@6.2.0-rc.0

## 6.1.0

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

- Updated dependencies [[`a10b233`](https://github.com/midnightntwrk/compact-js/commit/a10b23372b464cba0e27cc78d7148c2fe271d99b), [`bbbe206`](https://github.com/midnightntwrk/compact-js/commit/bbbe20662c33eb0341898914c61c9d86b1cc097a), [`89064f0`](https://github.com/midnightntwrk/compact-js/commit/89064f01e427edca0fea43e9a75bc80047ff4868)]:
  - @midnightntwrk/compact-js@6.0.0

## 5.0.0

### Patch Changes

- Updated dependencies [[`185d9f0`](https://github.com/midnightntwrk/compact-js/commit/185d9f04e2752ab321cb28cc507f94953550c40e), [`0fbdf13`](https://github.com/midnightntwrk/compact-js/commit/0fbdf13310b6368265c25bc93dd95fa96d6e793e), [`ce74075`](https://github.com/midnightntwrk/compact-js/commit/ce74075139afc4544a76b2cc022f3bb3e943f897)]:
  - @midnightntwrk/compact-js@5.0.0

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

### Patch Changes

- Updated dependencies [[`74c41c4`](https://github.com/midnightntwrk/compact-js/commit/74c41c46525ecd122832e5aa36a49c21ff4d50c1), [`6e2c2db`](https://github.com/midnightntwrk/compact-js/commit/6e2c2db6842bc7726e37c590ee439058e6d7a308), [`6e2c2db`](https://github.com/midnightntwrk/compact-js/commit/6e2c2db6842bc7726e37c590ee439058e6d7a308)]:
  - @midnightntwrk/compact-js@4.0.0
