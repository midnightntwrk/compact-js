# @midnightntwrk/compact-js-command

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
