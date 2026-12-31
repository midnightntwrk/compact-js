---
'@midnightntwrk/compact-js': patch
'@midnightntwrk/compact-js-command': patch
---

fix: say what is wrong with a malformed coin public key, and where it came from

An empty key, a key of 63 hex digits, one with a `0x` prefix, or a typo was taken for Bech32m and failed with
`Conversion from Bech32m to Hex is not yet supported`. The error now asks for 64 hex digits, and only a key that looks
like Bech32m is reported as unsupported Bech32m.

The command line also names the setting that a rejected key came from: `--coin-public`, `KEYS_COIN_PUBLIC`, or
`keys.coinPublic` in the configuration file.
