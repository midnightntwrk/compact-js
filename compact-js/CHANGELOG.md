# @midnightntwrk/compact-js

## 6.2.0-rc.0

### Minor Changes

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

- [#161](https://github.com/midnightntwrk/compact-js/pull/161) [`3c8762c`](https://github.com/midnightntwrk/compact-js/commit/3c8762c5a87b572c84f93d39ae97c9814c94496c) Thanks [@VanessaPC](https://github.com/VanessaPC)! - feat(compact-js): adds `@midnightntwrk/compact-js/v10` and `/v10/effect`, era-pinned entries for
  ledger 10, bound to `@midnightntwrk/ledger-v10` and `@midnightntwrk/compact-runtime-v2`. They carry
  the same surface as every other era entry, contract events included, and like `/v8` and `/v9` they
  bind their era directly rather than following whichever era the build binds — so importing `/v10`
  means ledger 10 whatever the unsuffixed entry resolves to. The unsuffixed entry is unchanged and
  still speaks ledger 9.

  The compact-runtime republication is what made this possible and what shapes it. The runtime now
  ships under versioned names, and `compact-runtime-v1` (ledger 9, over onchain-runtime-v4) and
  `compact-runtime-v2` (ledger 10, over onchain-runtime-v5) are **both** version 0.23 — so a line
  number no longer says which runtime an era means. `Ledger.era` therefore gains a `runtimePackage`
  member alongside `runtime`, and that is what the two seams are now reconciled on. Code reading
  `Ledger.era.runtime` keeps working; code that needs to tell two 0.23 lines apart should read
  `runtimePackage`.

  For consumers compiling contracts, the practical change is that era no longer has to be arranged
  through module resolution. compactc 0.38 emits an import naming the runtime's package major, so a
  ledger 10 artifact asks for `@midnightntwrk/compact-runtime-v2` by name and resolves its own era
  wherever it sits. The nested-`node_modules` or bundler-alias recipe is still required for ledger 8,
  whose compactc emits the unsuffixed specifier, and is still pinned by the resolution test suites.

  Verifier keys are held at ledger 10's new `'v5'` slot, the one carrying `verifier-key[v8]` headers.
  That is the slot compactc `0.38.0-rc.0 --feature-ledger-10` emits into, so it is the only version a
  ledger 10 artifact can be held at; ledger 9's `'v4'` slot (`verifier-key[v7]`) rejects them
  outright. The entry still _recognises_ keys held at the two older slots, which is what
  `contractOperationVersionOf` needs in order to name the right version when a maintenance update
  removes one.

  `compact-runtime-v2` is at its 0.23.0 release, but it sits over release candidates
  (`onchain-runtime-v5@5.0.0-rc.0`, alongside `ledger-v10@1.0.0-rc.0`), so `/v10` should be treated as
  provisional until those go GA.

  The CLI selects the same era with `--ledger-era 10`.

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

- [#115](https://github.com/midnightntwrk/compact-js/pull/115) [`cb1a324`](https://github.com/midnightntwrk/compact-js/commit/cb1a324d73aa0841014aeee8b67736d356646352) Thanks [@VanessaPC](https://github.com/VanessaPC)! - A `CompiledContract` built by one copy of `@midnightntwrk/compact-js` can now be consumed by
  another copy of the same context version, and a context that genuinely cannot be read is reported
  as a `ContractRuntimeError` naming the contract and the remedy rather than as a dereference of
  `undefined`.

  The two halves of a `CompiledContract` were keyed differently. The public brand is
  `Symbol.for('compact-js/CompiledContract')` — registry-global, so every copy agrees on it — while
  the context holding the constructor, the witnesses and the compiled assets path was keyed by a bare
  `Symbol()`, which is per-copy. A contract built by a second installed copy therefore passed as
  branded everywhere and read back `undefined` the moment anything looked inside it: branded for
  everyone, readable only by its producer. The context key is now
  `Symbol.for('compact-js/CompiledContract/context/v1')`. The suffix is load-bearing — bump it
  whenever `Context` changes shape, so a copy holding the older shape fails to match rather than
  matching a shape the reader no longer understands.

  Nothing in the context is era-bound. It holds the user's own compactc-generated constructor, their
  witness functions and a path; the era is fixed by which entry's `ContractExecutable.make` is
  called, not by the `CompiledContract`. So sharing the key across copies costs no era isolation, and
  two eras can still be live in one process.

  The guard that was meant to report a missing constructor sat _below_ the context read, inside the
  same `Effect.try`, so it could never be reached — the undefined dereference threw first and the
  `catch` relabelled it as a witness problem, sending the reader to inspect witnesses that were
  fine. Reading the context has moved out of that `try`; the construction itself stays in it. The
  three failures now carry three messages.

  `CompiledContract.getCompiledAssetsPath` keeps its `=> string` signature, so it still _throws_
  rather than failing in a typed channel — and that, not the constructor, is the path `initialize`
  takes: `ZKFileConfiguration` reads the assets path when it builds its reader, before any circuit is
  named. It throws the same `ContractRuntimeError`, which the CLI's defect backstop prints with its
  cause, so the condition is legible. Making it typed is deliberately not done here. The reader's
  channel is `ZKConfigurationReadError`, whose payload names a circuit and an asset type that do not
  exist yet at that point, and widening the channel to admit `ContractRuntimeError` is a public API
  change that a bug fix should not smuggle in. A second installed copy is an install-time invariant
  breach rather than a recoverable domain failure, which is the case for leaving it a defect.

  This does not make an older published copy interoperable: those file their context under a symbol
  no other copy can name, so a mixed install still fails — now with a message that says so.

  See midnightntwrk/compact-js#28.

- [#151](https://github.com/midnightntwrk/compact-js/pull/151) [`77c6918`](https://github.com/midnightntwrk/compact-js/commit/77c691868c59133b947b3aedc3f03df753dcccfd) Thanks [@jtsang586](https://github.com/jtsang586)! - fix(compact-js): when a `Ledger.set…` composition member fails because the ledger threw mid-write — as it does for a
  handle that has been freed — the error now says the transaction or intent may no longer be usable, since the ledger can
  leave it locked. Its documentation no longer promises that every failure leaves the target as it was.

- [#136](https://github.com/midnightntwrk/compact-js/pull/136) [`4911a39`](https://github.com/midnightntwrk/compact-js/commit/4911a3998e7344b3a188aa2b77ce5d01a4f344de) Thanks [@VanessaPC](https://github.com/VanessaPC)! - The ledger 10 era binding lands, ahead of the era's compact-runtime half. `internal/ledger/v10.ts`
  joins `internal/ledger/conformance.ts`, so it is presence- and relationship-checked on every build
  even though nothing points at it yet — which is what step 4 of the era playbook means by "whether
  or not anything points at it yet". No new entry, no new public API: `/v8`, `/v9` and the unsuffixed
  root are untouched, and both `current.ts` files still bind era 9.

  Era 10 pairs with onchain-runtime-v5, not with the bound 0.22 line. That is the ticket's open
  question, and it is settled by the packages rather than by inference: ledger 10 round-trips
  `ContractState` with onchain-runtime-v5 in both directions and rejects 0.22's
  `contract-state[v8]` header outright. `LedgerEra.test.ts` pins the rejection, so a later attempt to
  pair era 10 with 0.22 fails with the reason attached rather than at a consumer's first conversion.

  No `@midnight-ntwrk/compact-runtime` over onchain-runtime-v5 is published — 0.22.0 is the newest,
  and compactc 0.37 still states it targets a ledger 9 chain. `EraPairing`'s `10: '0.23'` is
  therefore a placeholder for a line that does not exist, which is also why this change stops where
  it does: `makeConversions` takes both halves, so era 10's three facades, its `/v10` entries and the
  CLI's era all wait on that release.

  The CMA signature-scheme allowlist was re-verified against ledger 10's own primitives rather than
  copied from v9. `schnorr` and `ecdsa` each round-trip `signData` → `signatureVerifyingKey`, their
  verifying keys agree with onchain-runtime-v5's, and an unlisted scheme is rejected by the ledger
  itself — so the allowlist is a cache of something checked, not an assumption.

  The era inserts verifier keys at `'v4'`, not at the `'v5'` slot ledger 10 adds. `'v5'` holds
  `verifier-key[v8]`, which no released compactc emits, so inserting there would reject every
  artifact that exists today. All three slots are in `CONTRACT_OPERATION_VERSIONS`, because that list
  is what a removal is resolved against and naming a version a contract does not hold fails the whole
  maintenance update on chain.

  See midnightntwrk/compact-js#60.

- [#150](https://github.com/midnightntwrk/compact-js/pull/150) [`3551d02`](https://github.com/midnightntwrk/compact-js/commit/3551d0284998cdfa5051e8bfd378d6bb92efc2aa) Thanks [@VanessaPC](https://github.com/VanessaPC)! - docs: add a getting-started guide, concepts and configuration reference

  The repository had no path in. A reader who had just compiled their first contract found three
  package READMEs, the deepest of which opened on ledger-era binding, and nothing that said what a
  witness was or how to run anything end to end.

  Adds `docs/getting-started.md` (compile → configure → deploy → call a circuit, worked against the
  counter contract the suite already compiles), `docs/concepts.md` (witnesses, private state, ZK
  assets, intents, the CMA, eras, and the executable-versus-`compact-runtime` ambiguity that the word
  "runtime" carries throughout), and `docs/contract-config.md` (every field of the default export, the
  three-source precedence chain, and how relative paths actually resolve). The root README becomes a
  map of all of it rather than a partial restatement of the release process.

  Two corrections to `compact-js/README.md` fall out of writing them:

  - The entry table said `/v8` and `/v8/effect` expose the `Ledger` and `CompactRuntime` seams only,
    and a later section said `ContractExecutable` and `CompiledContract` are deliberately absent from
    them. `src/v8/effect.ts` exports both, plus the whole era-free core, and the `counter-v8` test
    fixture imports them from exactly there. What `/v8/effect` cannot do is make a compiled artifact
    resolve its own `@midnight-ntwrk/compact-runtime` — the constraint is resolution-level, not
    entry-level, and the section now says so.
  - Documented that relative paths in a configuration resolve from the configuration file's own
    directory, since it is transpiled in place, and that the `contract.config.js` this leaves behind
    is a build artifact to gitignore.

  Also recorded, because the guide could not avoid it: `@midnightntwrk/compact-js-command` declares no
  `bin`, so installing it puts no executable on `PATH`. The guide shows composing the exported
  commands into a short CLI, which is what the package's own entry point does.

- [#170](https://github.com/midnightntwrk/compact-js/pull/170) [`0c194d3`](https://github.com/midnightntwrk/compact-js/commit/0c194d3fb1aaaa5493f63fdeb987e6cb66e1f432) Thanks [@whankinsiv](https://github.com/whankinsiv)! - `Ledger.operationForCircuit` now fails with a `ContractRuntimeError` naming its ledger era when given a
  contract state that is not an instance of that era's own `ContractState` class ([#61](https://github.com/midnightntwrk/compact-js/issues/61)): one from another ledger
  era, from another copy of the ledger package, or a structural test double. Ledger 9 and 10 declare
  `ContractState` compatibly, so the build accepts either; it used to return the other era's
  `ContractOperation`, typed as this era's, which failed later at an unrelated ledger class check.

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

### Minor Changes

- [#112](https://github.com/midnightntwrk/compact-js/pull/112) [`89064f0`](https://github.com/midnightntwrk/compact-js/commit/89064f01e427edca0fea43e9a75bc80047ff4868) Thanks [@VanessaPC](https://github.com/VanessaPC)! - `ContractExecutable.removeContractOperation` now emits a single `VerifierKeyRemove`, at the
  operation version the contract actually holds the circuit's key at, instead of one per version the
  era can hold a key at.

  5.0.0 swept every version on the premise that the ledger accepts removing a version a contract does
  not hold. It does not. Every `SingleUpdate` in a `MaintenanceUpdate` shares one fallible segment,
  so the removal of the absent version failed the whole update: on ledger 9 the maintenance
  transaction was recorded as `FailFallible` and the key stayed. That hit any contract holding one
  key — a contract compiled with compactc 0.36 holds `v4` only and sank on the `v3` removal, one
  compiled earlier holds `v3` only and sank on the `v4` removal — which is to say nearly all of them.
  Ledger 8 was never affected: it has one version, so its sweep was already a single removal.

  `ContractOperation` carries no version, so the version is recovered from the held key itself.
  Ledger 9 files a key in the slot its header tag names and rejects every other pairing (`v3` holds
  ZKIR v2 / `verifier-key[v6]`, `v4` holds ZKIR v3 / `verifier-key[v7]`), so wrapping the key answers
  the question `ContractOperation.verifierKey` cannot. This keeps 5.0.0's fix for
  midnightntwrk/compact-js#68: a pre-0.36 contract is removed at `v3`, not at the era's insert
  version, so its circuit is no longer left callable.

  It also corrects the record on [#68](https://github.com/midnightntwrk/compact-js/issues/68). That defect was described as a silent no-op in which the removal
  "cleared an empty slot" and the caller paid for a transaction that did nothing. Applying such an
  update to a ledger shows otherwise: naming an absent version has always been rejected, so the
  transaction failed rather than succeeding emptily. The circuit stayed callable either way, but the
  failure was never silent.

  What [#68](https://github.com/midnightntwrk/compact-js/issues/68) reported beyond that is unchanged and still open. `ContractOperation.verifierKey` exposes
  only the latest version's key and the ledger offers no way to enumerate the rest, so a contract
  holding keys at several versions — deployed on one proof system and upgraded on another — needs one
  removal per version, each built from freshly read state. A single call clears the latest.

  `Ledger.contractOperationVersionOf(verifierKey)` is new on every era entry and is what the removal
  reads; it returns `undefined` for a key at no version the era can hold, which
  `removeContractOperation` reports as a `ContractConfigurationError` rather than a defect.
  `Ledger.contractOperationVersions()` is unchanged, but no longer describes what a removal sweeps.

  See midnightntwrk/compact-js#111.

### Patch Changes

- [#107](https://github.com/midnightntwrk/compact-js/pull/107) [`bbbe206`](https://github.com/midnightntwrk/compact-js/commit/bbbe20662c33eb0341898914c61c9d86b1cc097a) Thanks [@VanessaPC](https://github.com/VanessaPC)! - `@midnightntwrk/ledger-v8` is now asked for as `^8.1.3` rather than pinned to exactly `8.1.3`,
  matching the range `@midnightntwrk/wallet-sdk` and `@midnightntwrk/wallet-sdk-prover-client`
  already declare.

  A consumer's install carries none of this repo's `resolutions`, so it resolves each declared range
  on its own. Two ranges for one native package become two copies the moment a release satisfies
  only one of them, and each copy's WASM classes reject the other's objects — the failure surfaces as
  `expected instance of StateValue` rather than as an install warning. Today nothing is split, because
  ledger-v8's newest release is `8.1.3` and a caret will not resolve to the `8.2.0-rc.1` prerelease;
  the split would have appeared on the day `8.1.4` or `8.2.0` shipped.

  Nothing about the version a current install receives changes, and an era still keys on the ledger
  major, so the widened range stays inside era 8.

  See midnightntwrk/compact-js#42.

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

### Minor Changes

- [#97](https://github.com/midnightntwrk/compact-js/pull/97) [`185d9f0`](https://github.com/midnightntwrk/compact-js/commit/185d9f04e2752ab321cb28cc507f94953550c40e) Thanks [@VanessaPC](https://github.com/VanessaPC)! - The `Ledger` facade gains seven guarded transaction-composition members, on every era entry:
  `transactionFromParts`, `transactionFromPartsRandomized`, `proveTransaction`,
  `setTransactionGuaranteedOffer`, `setIntentDustActions`, `setIntentGuaranteedUnshieldedOffer`
  and `setIntentFallibleUnshieldedOffer`. Each returns an
  `Effect<_, ContractRuntimeError>` rather than throwing, which the re-exported ledger classes do not.

  The ledger takes these parts as `JsValue` and discards a failed downcast, so a handle built by a
  second instantiation of the ledger — the ordinary shape of a dApp that also holds a wallet SDK — is
  dropped with no throw and no type error. `Intent.dustActions` carries the intent's fee payment, so
  the result is a transaction that looks composed and is unfunded. Each member above performs the
  call and reads the slot back, failing with a `ContractRuntimeError` naming the member when the value
  did not land.

  The four `set…` members change their argument in place, as the ledger's own setters do — there is no
  copy — and a failed write is not destructive: a handle from another instantiation is rejected before
  anything is written, and if the ledger discards one that passed that check, the slot's previous
  value is put back before the failure surfaces. That matters most for `setIntentDustActions`, since
  the ledger _clears_ a slot it refuses to fill: a caller that catches the error and reuses the intent
  would otherwise be holding one whose fee payment is gone.

  `proveTransaction` guards the other half of the same problem: compact-runtime declares a `CostModel`
  identical to the ledger's, and `Transaction.prove`'s own parameter accepts either, so passing the
  wrong one previously rejected inside WASM. It is checked by class before the call, and the proving
  promise is wrapped so a rejection reaches the error channel instead of surfacing as an unhandled
  rejection.

  The ledger classes are still re-exported unchanged, so this does not stop a consumer calling
  `tx.prove(…)` or assigning `intent.dustActions` directly — build composition values from the same
  entry you execute with, and reach for these members when a handle arrives from elsewhere.
  `Transaction.addIntent` and `Transaction.addZswapOffer` discard a foreign handle in the same way and
  are deliberately **not** wrapped: both merge into an existing transaction, where a native merge can
  leave every observable unchanged, so a read-back guard there would pass on the case it exists to
  catch.

- [#80](https://github.com/midnightntwrk/compact-js/pull/80) [`ce74075`](https://github.com/midnightntwrk/compact-js/commit/ce74075139afc4544a76b2cc022f3bb3e943f897) Thanks [@VanessaPC](https://github.com/VanessaPC)! - `ContractExecutable.removeContractOperation` now removes the circuit's verifier key at **every**
  operation version the era can hold one at, instead of only the era's fixed insert version.

  The ledger keys a circuit's verifier keys by version, and ledger 9 holds both `v3`
  (`verifier-key[v6]`, ZKIR v2) and `v4` (`verifier-key[v7]`, what compactc 0.36 emits). A
  `VerifierKeyRemove` carries no key, so nothing downstream checks the version it is given: a removal
  aimed at the era's constant cleared whichever slot that named, empty or not, was accepted, and left
  any key at the other version in place. Two ways to reach that:

  - A contract compiled before 0.36 holds its only key at `v3`, so the removal cleared an empty `v4`
    slot and the caller paid proving and fees for a transaction that did nothing.
  - A contract deployed before 0.36 and since upgraded through `addOrReplaceContractOperation` holds
    a key at _both_, and `ContractOperation.verifierKey` exposes only the latest — so the `v3` key
    could not be read back at all, and a circuit its operator believed decommissioned stayed callable
    with a `v3` proof.

  Sweeping every version is what makes the second case fixable: there is no ledger API to enumerate
  which versions a contract actually holds. Removing a version the contract does not hold is
  accepted, which is what made the original defect silent in the first place. Insert is unchanged —
  the ledger rejects a key whose tag disagrees with the version it is wrapped at, so it already
  failed loudly.

  Removing from a contract state that has no operation for the circuit — a state file for the wrong
  contract — now fails with a `ContractConfigurationError` instead of producing a well-formed no-op
  update.

  `Ledger.contractOperationVersions()` is new on every era entry and is what the sweep reads. Ledger 8
  reports one version, since it predates the second proof system.

## 4.0.0

### Major Changes

- [#76](https://github.com/midnightntwrk/compact-js/pull/76) [`74c41c4`](https://github.com/midnightntwrk/compact-js/commit/74c41c46525ecd122832e5aa36a49c21ff4d50c1) Thanks [@VanessaPC](https://github.com/VanessaPC)! - `CompactRuntime.sampleSigningKey` is removed from `/v9/effect` and the unsuffixed `/effect` entry.

  It was compact-runtime 0.21's raw function, re-exported by the ledger 9 runtime binding and by
  nothing else: `/v8/effect` never carried it, so it was the single member by which the two eras'
  facades differed. Era-neutral code that called it compiled against ledger 9 and failed to compile
  against ledger 8. Publishing it on both would have been worse — 0.16's `sampleSigningKey()` takes
  no argument, so the scheme would have been dropped in silence.

  Use `CompactRuntime.makeSampleSigningKey(kind)` instead. It is present on both eras, takes the
  scheme on both, and returns the key in the line's own native representation — tagged
  (`{ tag, value }`) on ledger 9, bare hex on ledger 8. Read the hex era-neutrally with
  `CompactRuntime.signingKeyHex(key)`:

  ```diff
  -const key = CompactRuntime.sampleSigningKey('schnorr');
  +const key = CompactRuntime.makeSampleSigningKey('schnorr');
  +const hex = CompactRuntime.signingKeyHex(key);
  ```

  Ledger 8 has no scheme concept and permits `schnorr` only, so consult the era's allowlist before
  choosing `kind` — `makeSampleSigningKey` ignores the argument on that line.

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
