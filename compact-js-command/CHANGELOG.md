# @midnightntwrk/compact-js-command

## 6.1.1

### Patch Changes

- Updated dependencies [[`cb1a324`](https://github.com/midnightntwrk/compact-js/commit/cb1a324d73aa0841014aeee8b67736d356646352), [`f6b849a`](https://github.com/midnightntwrk/compact-js/commit/f6b849a9c63589c5614b51a5c8f671f8d7202ead)]:
  - @midnightntwrk/compact-js@6.1.1
  - @midnightntwrk/compact-js-node@6.1.1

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
