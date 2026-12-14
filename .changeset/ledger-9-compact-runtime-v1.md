---
'@midnightntwrk/compact-js': minor
'@midnightntwrk/compact-js-command': minor
'@midnightntwrk/compact-js-node': minor
---

feat: move ledger 9 to `@midnightntwrk/compact-runtime-v1` (line 0.23)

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

**Contracts compiled for ledger 9 must be recompiled.** `checkRuntimeVersion` hard-fails across
minors, so an artifact emitted by compactc 0.37 — which opens with `@midnight-ntwrk/compact-runtime`
and asserts `0.22.0` — is rejected by the 0.23 runtime. compactc 0.38 emits
`@midnightntwrk/compact-runtime-v1` and asserts `0.23.0-rc.0`, which the GA runtime accepts. The
repository's own ledger 9 fixtures are rebuilt on 0.38.0-rc.0, and `COMPACTC_VERSION` moves with
them.

Verifier keys are unaffected: 0.38 still emits `verifier-key[v7]` for ledger 9, so the era's
operation version stays `'v4'` and existing deployments keep resolving.

The old `@midnight-ntwrk/compact-runtime` dependency is dropped from all three packages. Era 8 is
untouched — it keeps its own 0.16 line under the `compact-runtime-ledger8` alias, and its compactc
still emits the unsuffixed specifier, so the resolution-scope recipe for ledger 8 is unchanged.
