---
'@midnightntwrk/compact-js': patch
---

A `CompiledContract` built by one copy of `@midnightntwrk/compact-js` can now be consumed by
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

The guard that was meant to report a missing constructor sat *below* the context read, inside the
same `Effect.try`, so it could never be reached — the undefined dereference threw first and the
`catch` relabelled it as a witness problem, sending the reader to inspect witnesses that were
fine. Reading the context has moved out of that `try`; the construction itself stays in it. The
three failures now carry three messages.

`CompiledContract.getCompiledAssetsPath` keeps its `=> string` signature, so it still *throws*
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
