---
'@midnightntwrk/compact-js-node': patch
---

fix(compact-js-node): report a malformed `contract-info.json` as a `ZKConfigurationReadError`

`ZKFileConfiguration` parsed the compiler's `contract-info.json` with an unguarded `JSON.parse` and assumed a
`circuits` array, so a truncated or hand-edited manifest died with a defect instead of failing in the reader's typed
channel. The manifest is now decoded with a schema, and either fault fails with `ZKConfigurationReadError` naming the
circuit being read.

The decode is strict: a circuit entry whose `proof` is missing or not a boolean is now also a
`ZKConfigurationReadError`, where it used to be read by its truthiness. compactc always writes it as a boolean.

A reader now reads the manifest once and shares the result between concurrent `getVerifierKeys` lookups. That includes a
failed read: create a new reader to retry after fixing the file.
