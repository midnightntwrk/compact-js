---
'@midnightntwrk/compact-js': patch
---

docs: add a getting-started guide, concepts and configuration reference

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
