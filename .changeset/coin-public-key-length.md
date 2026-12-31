---
'@midnightntwrk/compact-js': patch
'@midnightntwrk/compact-js-command': patch
---

fix: report a coin public key that is not 32 bytes long as such

A hex key of any other length was accepted, and the runtime then rejected it with `failed to fill whole buffer` or
`Not all bytes read`. When a circuit was called, nothing in the error mentioned the coin public key at all.

`--coin-public` now rejects such a key while the command line is parsed. A key from `KEYS_COIN_PUBLIC`,
`contract.config.ts` or an application's own configuration fails with an error that names the key and its length.
