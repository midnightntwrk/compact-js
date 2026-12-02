---
'@midnightntwrk/compact-js': patch
---

`@midnightntwrk/ledger-v8` is now asked for as `^8.1.3` rather than pinned to exactly `8.1.3`,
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
