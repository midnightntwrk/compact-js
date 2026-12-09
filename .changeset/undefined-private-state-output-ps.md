---
'@midnightntwrk/compact-js-command': patch
---

fix(compact-js-command): write an undefined private state to `--output-ps` as JSON `null`

`deploy` and `circuit` wrote an empty `--output-ps` for every contract whose private state is `undefined`, and
`circuit --input-ps <that file>` then rejected it as malformed JSON — so the deploy → circuit and circuit →
circuit round trips were impossible for all of them. Anything built with `CompiledContract.withVacantWitnesses`
has that shape.

`JSON.stringify(undefined)` returns `undefined`, not a string, and TypeScript types the return as `string`, so
both call sites compiled. At runtime `writeFileString` encodes through `new TextEncoder().encode(data)`, whose
WebIDL argument is `optional USVString input = ""` — passing `undefined` selects the default, so the file lands
at 0 bytes rather than holding the text `undefined`. Reading it back, `JSON.parse('')` throws and the failure
names the file rather than the command that wrote it. `--output-ps` has a default, so this happened on every
successful invocation, not only when the file was asked for.

Both write sites now serialize through one helper that falls back to `null`: JSON's only encoding for "no
private state", and the one the read side already resolves through `createInitialPrivateState()`. This is the
write side of the round trip whose read side was fixed earlier; an empty `--input-ps` still fails, because a
truncated file from an interrupted run must stay distinguishable from a deliberate one.
