# @midnightntwrk/compact-js-node

## 6.1.1

### Patch Changes

- [#127](https://github.com/midnightntwrk/compact-js/pull/127) [`f6b849a`](https://github.com/midnightntwrk/compact-js/commit/f6b849a9c63589c5614b51a5c8f671f8d7202ead) Thanks [@jtsang586](https://github.com/jtsang586)! - fix(compact-js-node): report a malformed `contract-info.json` as a `ZKConfigurationReadError`

  `ZKFileConfiguration` parsed the compiler's `contract-info.json` with an unguarded `JSON.parse` and assumed a
  `circuits` array, so a truncated or hand-edited manifest died with a defect instead of failing in the reader's typed
  channel. The manifest is now decoded with a schema, and either fault fails with `ZKConfigurationReadError` naming the
  circuit being read.

  The decode is strict: a circuit entry whose `proof` is missing or not a boolean is now also a
  `ZKConfigurationReadError`, where it used to be read by its truthiness. compactc always writes it as a boolean.

  A reader now reads the manifest once and shares the result between concurrent `getVerifierKeys` lookups. That includes a
  failed read: create a new reader to retry after fixing the file.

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
