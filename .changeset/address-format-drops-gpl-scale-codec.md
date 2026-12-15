---
'@midnightntwrk/compact-js-command': patch
---

fix(compact-js-command): take the `wallet-sdk-address-format` build that drops `@subsquid/scale-codec`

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
