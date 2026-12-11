# Writing documentation

Where things go, how to write them, and what verifies them.

## Where things go

| Location | Holds | Audience |
| --- | --- | --- |
| `README.md` (root) | A map: packages, install, one example, links | Anyone arriving |
| `<package>/README.md` | Overview and the constraints a reader must not miss | **npm package pages** |
| `docs/getting-started.md`, `concepts.md`, `contract-config.md` | The path in | New users |
| `docs/cli/` | One page per command | Users |
| `docs/guides/` | One concept per page | Users |
| `docs/contributing/` | This directory | Contributors |
| `docs/api/` | **Generated.** Never hand-edit | Reference |
| `docs/proposals/` | Dated design records | Whoever comes next |
| `CLAUDE.md` | Agent instructions and enforced rules | AI agents |

Two of those have traps.

**Package READMEs are rendered by npm**, where relative links to `docs/` are dead. Use absolute
`https://github.com/midnightntwrk/compact-js/blob/main/docs/...` URLs in them. Inside `docs/`, use
relative links.

**Package READMEs are not a place for depth.** They were, and it went badly: the CLI reference grew
to 350 lines with four commands interleaved, and the library README opened readers on ledger-era
binding. Depth belongs in `docs/`; a README says what the package is and links on.

## How to write

- **Say why, not just what.** The era documentation works because it explains the constraint —
  `checkRuntimeVersion` and bare specifiers — rather than issuing instructions. Hold new pages to
  that bar.
- **One concept per page**, linked rather than repeated. Where two pages need the same fact, one
  owns it and the other links.
- **Cite the source of truth for anything mechanical** — option names, defaults, error strings — and
  prefer generating over copying.
- **No design journal.** Investigation notes and rejected alternatives belong in `docs/proposals/`
  (dated) or the PR description, matching the rule `CLAUDE.md` sets for code comments.
- **Quote error messages exactly.** Readers search for them. Check the string against source rather
  than paraphrasing.

For TSDoc in source, see the [comment budget and the `@category` set](../../CLAUDE.md#comment-budget) —
both are enforced conventions, not suggestions.

## Verifying

### The API reference

```bash
yarn docs          # regenerate docs/api/
yarn docs:check    # fail if the committed output has drifted
```

`docs/api/` is generated **and committed**, which is a deliberate trade with a known hazard:
committed generated output rots silently, because nothing regenerates it to notice.
`yarn docs:check` is the mitigation — it regenerates into a scratch directory and compares.

Run it after any change to TSDoc in a public module, and commit the regenerated output alongside.

> [!IMPORTANT]
> `yarn docs:check` is **not yet wired into CI**. Until it is, nothing catches a stale reference
> automatically. See [the documentation plan](../documentation-plan.md) §6.

Two properties make that check meaningful, and both are arranged rather than accidental: TypeDoc's
output is deterministic for a given source tree, and source links are pinned to `main` rather than
the commit SHA TypeDoc embeds by default — otherwise every commit would rewrite all 37 files.

### Everything else — currently by hand

The hand-written tree has **no automated checks yet**. The documentation plan proposes three, in
cost order:

1. **Link check** — relative links, absolute GitHub links, heading anchors, and reference
   definitions. Catches restructures, which is not hypothetical: the Phase 3 restructure broke
   three cross-document links, all caught this way before merge.
2. **Sample compilation** — code samples extracted and typechecked. A sample that silently stopped
   compiling is how a documented `--network` option outlived its implementation, one level up.
3. **CLI surface check** — assert every command and option reachable from the three exported
   commands appears in the CLI docs, and that no documented flag is absent from source. The
   `Options` records are plain objects and already enumerable. This one would have caught
   `--network`, the undocumented `maintain circuit` command, and seven missing options.

Until those land, check by hand:

- Follow every link you add, including anchors.
- Check every flag, default and error string against source.
- For a restructure, re-check links **into** the pages you moved, not just out of them.

## The rule behind all of this

Every documentation defect this project has found was the same defect: **documentation that nothing
verifies.** The era seams get conformance modules, packaging gets `check-packaging.mjs`, the API
reference now gets `docs:check` — and the prose got review attention, which is how a flag outlived
its own implementation.

If you are adding documentation that makes a mechanical claim, prefer a form something can check.
