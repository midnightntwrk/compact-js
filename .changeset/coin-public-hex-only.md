---
'@midnightntwrk/compact-js-command': patch
---

fix: `--coin-public` accepts only a hex key, and rejects anything else while parsing

The option was documented, and typed, as "hex or Bech32m", but `CoinPublicKey.Bech32m` is a nominal brand that accepts
any string, and the executable can only use a hex key: `CoinPublicKey.asHex` throws on a Bech32m value. A Bech32m key,
and a plain typo such as `not-a-key`, therefore passed option parsing and then failed at `deploy` with
`Conversion from Bech32m to Hex is not yet supported`, which for a typo points at the wrong problem.

The option now takes hex only. Any other value is rejected when the command line is parsed, with an error that names
`coin-public`, and the option's help text and the README no longer mention Bech32m.
