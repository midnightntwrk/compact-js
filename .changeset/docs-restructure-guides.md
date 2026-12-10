---
'@midnightntwrk/compact-js': patch
'@midnightntwrk/compact-js-node': patch
'@midnightntwrk/compact-js-command': patch
---

docs: split the CLI reference and promote the era, event and error guides

The two substantial package READMEs had become the home for material a package README is the wrong
place for. `compact-js-command`'s was a 350-line reference with four commands interleaved, and
`compact-js`'s opened a reader on ledger-era binding — the most conceptually demanding thing the
project has — three screens into a page whose job is to say what the package is.

The CLI reference is now `docs/cli/`, one page per command (`deploy`, `circuit`, `maintain`) plus
the invocation model and the Compact-to-command-line argument spelling. The era, dual-era, contract
event and cross-contract material moves to `docs/guides/`, and a new `docs/guides/errors.md`
documents the typed error surface — the error union `ContractExecutionError` actually is, the type
guards (named for the error within each module, not for the module), and the failure-versus-defect
distinction that explains why an unhandled defect prints "please report this" rather than a
diagnostic.

Each README keeps an overview, the constraints a reader must not miss, and links into the tree,
rather than becoming a bare pointer: these are what npm renders on the package pages.

One thing neither page could say while they lived apart: **the symlink rule for
`--contract-modules-dir` is the exact reverse of the rule for an era resolution scope.** A modules
directory wants symlinks, so a callee keeps resolving `@midnight-ntwrk/compact-runtime` from the
project; a resolution scope wants copies, because Node resolves a symlinked module from its real
path and the scope is thereby defeated. Both guides now state the contrast and point at each other.
