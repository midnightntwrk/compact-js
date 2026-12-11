# Documentation plan

**Status:** proposed. Nothing here is built yet.

**Scope:** an in-repo `docs/` tree plus a generated API reference, covering consumers first and
contributors second.

---

## 1. Where we are today

Six hand-written documents, no generated reference, and no check that any of it still matches the
code. The audit below was run against `chore/update-docs` at the time of writing; every claim cites
what it was checked against.

### What exists

| File | Lines | State |
| --- | --- | --- |
| `README.md` | 50 | Intro + a summary of the release process |
| `compact-js/README.md` | 159 | The only substantial package doc: eras, dual-era resolution, contract events |
| `compact-js-command/README.md` | 264 | CLI reference — the most-read doc and the most stale |
| `compact-js-node/README.md` | 17 | A stub |
| `docs/releasing.md` | 190 | Accurate and genuinely good |
| `CLAUDE.md` | ~550 | Deep architecture, written for agents, invisible to humans |

### What is wrong with it

**The CLI reference documents options that no longer exist.** `compact-js-command/README.md:94`
documents `-n | --network networkId` as a global option, and the sample config at line 77 sets
`network: 'undeployed'`. Neither survives in the source — `network` does not appear anywhere in
`compact-js-command/src` or `compact-js/src`. A reader following the README writes a config that
is silently ignored, or passes a flag the CLI rejects.

**A whole shipped command is undocumented.** `maintain circuit`
(`compact-js-command/src/effect/index.ts:72`) updates a contract's circuits and takes two arguments
the README never mentions (`circuitId`, `verifierKeyPath`). It is a maintenance operation against
deployed state, which is the worst category of thing to leave undocumented.

**Seven options are undocumented**, checked against each command's `Options` record:

| Option | Commands | Why it matters |
| --- | --- | --- |
| `--ledger-era` | all | Selects the era of intents, conversions and state files. Arguably the single most consequential flag the CLI has. |
| `--output-oc` | `deploy`, `circuit` | Writes the on-chain state |
| `--output-result` | `circuit` | Writes the circuit's return value |
| `--output-events` | `circuit` | Writes emitted contract events |
| `--input-ledger-params` | `circuit` | Supplies ledger parameters |
| `-o`, `-i` aliases | various | Documented long forms only |

**`compact-js-node` documents one of its three services.** The README lists `ZKFileConfiguration`
only; `FileSystemContractStateProvider` and `FileSystemContractModuleProvider` also ship. Those two
are exactly what a consumer needs for cross-contract calls, which `compact-js-command/README.md:180`
sends them looking for.

**No API reference exists at all.** 212 `@category` tags across the three packages — a convention
`CLAUDE.md` makes mandatory for every exported declaration — and nothing consumes a single one of
them. Contributors are paying a documentation tax that buys the project nothing today.

**The architecture lives in `CLAUDE.md`.** The era-seam model, why the facades exist, why an era is
an argument rather than a module path, what the conformance suites enforce — all of it is written
down, well, in a file no human contributor is expected to read. A new contributor has no path to it.

**Root `CHANGELOG.md` reads as current but is not.** It stops at `2.5.5-rc.1` (2026-06-19) while the
packages are at `6.1.0` with their own changeset-driven CHANGELOGs. `docs/releasing.md:177` records
that this is deliberate — frozen pre-Changesets history — but nothing in the file itself says so, so
a reader who opens it first concludes the project stalled eighteen months ago.

**The release process is in two places.** `README.md:29-50` summarises what `docs/releasing.md`
says in full. Two copies, one of which will drift.

### The pattern worth naming

Every defect above is the same defect: **documentation that nothing verifies.** The era seams get a
conformance suite, the public surface gets parity tests, the packaging gets `check-packaging.mjs` —
and the docs get review attention, which is how `--network` outlived its own implementation. The
plan's §6 is therefore not optional polish; it is the part that stops this document from being
rewritten in a year.

---

## 2. Target shape

```
README.md                        # What this is, install, 60-second example, map to everything else
CONTRIBUTING.md                  # Unchanged — process, DCO, PR flow
docs/
  getting-started.md             # Compile a contract → write a config → deploy → call a circuit
  concepts.md                    # Contract executable, witnesses, private state, ZK assets, intents
  contract-config.md             # contract.config.ts in full: every field, precedence, worked examples
  cli/
    index.md                     # Invocation model, global options, config/env/flag precedence
    deploy.md                    # One page per command: synopsis, options, inputs, outputs, errors
    circuit.md
    maintain.md                  # Both `maintain contract` and `maintain circuit`
    arguments.md                 # Compact → TypeScript argument parsing (tuples, structs, strings)
  guides/
    eras.md                      # Choosing an era; the two independent era choices; what each entry gives you
    dual-era.md                  # Resolution scopes — promoted from compact-js/README.md
    cross-contract-calls.md      # States dir + modules dir, the symlink trap, zswap call outputs
    contract-events.md           # ContractLog, ContractEventStore, degraded decoding
    errors.md                    # The typed error surface and what each one means for a caller
  contributing/
    architecture.md              # The era-seam model, distilled from CLAUDE.md for humans
    adding-an-era.md             # The step-by-step, moved out of CLAUDE.md and cited from it
    testing.md                   # Era legs, conformance suites, type tests, fixtures
    docs.md                      # How to write and verify docs in this repo (§5 + §6)
  releasing.md                   # Unchanged
  proposals/                     # Unchanged — dated design records
api/                             # Generated. Gitignored; published, not committed.
```

Package READMEs shrink to a role statement, an install line, and links into `docs/`. They stop
being the place deep content lives, because a README is the one document nobody ever audits.

---

## 3. Generated API reference

### Recommendation: TypeDoc

The repo's public surface is large (321 exports in `compact-js` alone), already annotated with
`@category`, and spread over multiple entry points per package. TypeDoc handles multi-entry-point
projects, groups by `@category` natively, and emits either HTML or Markdown — so the output can be
published as a site or committed into the docs tree, and that choice can be deferred.

**Alternative considered:** `@effect/docgen`, which is native to the Effect module conventions this
repo already follows and compiles the `@example` blocks it extracts. The example-compilation is the
real draw, and §6 gets that property by a different route that also covers the hand-written docs.
Prefer TypeDoc for the multi-entry handling.

### The problem the tool does not solve

The era-pinned entries are the hard part. `/v9/effect`, `/v8/effect` and the unsuffixed `/effect`
deliberately export overlapping surfaces — that overlap is the point, and the conformance suites
enforce it. Pointed at all of them, TypeDoc will emit three near-duplicate sets of pages and a
reader will have no idea which one they are looking at.

The reference should therefore document **the unsuffixed entry as the surface**, and treat the era
entries as a single explanatory page (`docs/guides/eras.md`) that says what each one binds and how
it differs — which is a prose question, not a generated one. This needs deciding before the tool is
configured, not after.

### Work

1. Add `typedoc` + `typedoc-plugin-markdown` at the root; one config, three package entry points.
2. Normalise the `@category` taxonomy first — it has drifted (`model` ×23 vs `models` ×1, and
   `conversions`, `composition`, `era`, `guards`, `decoding`, `indexing`, `validation` grew
   organically). Generated docs make every inconsistency a visible, mislabelled section. Agree the
   closed set, add it to `CLAUDE.md`, lint it in §6.
3. Decide the publish target: GitHub Pages off `main`, versioned per release, or committed Markdown
   under `docs/api/`. Pages is the least maintenance and the easiest to version alongside releases.
4. Gitignore the output. Never commit generated pages into a tree people also hand-edit.

---

## 4. Phases

Ordered so the highest-harm defects die first. Each phase is independently shippable.

### Phase 1 — Stop the bleeding ✅ done

The CLI reference actively misleads. Nothing else in this plan matters until it does not.

- ✅ Deleted `--network` from `compact-js-command/README.md` and from the sample config.
- ✅ Documented `maintain circuit`, including that a missing `vkPath` argument **removes** the
  circuit rather than adding one.
- ✅ Documented the seven missing options, plus a `Ledger eras` section covering `--ledger-era` and
  the two-era reconciliation.
- ✅ Documented `FileSystemContractStateProvider` and `FileSystemContractModuleProvider`.
- ✅ Labelled the root `CHANGELOG.md` as frozen and pointed at the three package CHANGELOGs.

Two fixes beyond the original list, found while editing: `--input-zswap` was documented as being
supplied via `--input-ps`, and `--new-signing-kind`'s default is the selected era's default rather
than a hardcoded `'schnorr'`.

**Done when** every flag, command and exported service in the three packages appears in some
document, and nothing appears that is not in the source. Phase 1 is a correctness fix, not a
restructure — no files move.

### Phase 2 — The path in ✅ done

A reader who has just compiled their first contract currently has nowhere to start.

- ✅ `docs/getting-started.md` — end to end, against the counter contract the test suite already
  compiles, so the example has a known-good source.
- ✅ `docs/concepts.md` — the vocabulary (witness, private state, ZK assets, intent, executable,
  runtime-vs-runtime) in one place, so every other page can assume it.
- ✅ `docs/contract-config.md` — the config file in full, including the precedence rules between
  config file, environment variables and flags, which were a parenthetical in the CLI README.
- ✅ Rewrote the root `README.md` as a map: what each package is, install, one short example, links.
  Dropped the release-process summary in favour of a link to `docs/releasing.md`.

Two things surfaced while writing, both worth more than the pages they came up in:

**`compact-js/README.md` was wrong about `/v8/effect`.** It said the entry exports the `Ledger` and
`CompactRuntime` seams only, and that `ContractExecutable` and `CompiledContract` are deliberately
absent. `src/v8/effect.ts` exports all of them, and the `counter-v8` test fixture imports them from
there. Corrected in this phase — it is a Phase 1-class defect that Phase 1 missed because it was in
the one README that had no obvious gaps.

**`@midnightntwrk/compact-js-command` declares no `bin`.** There is no `cptexec` on `PATH` after
installing it; the CLI reference's `<binName>` placeholder is a placeholder because no binary
exists. Getting started now documents composing the exported commands into a ten-line CLI, which is
what the package is designed for and what the repo's own entry point does. Whether a `bin` *should*
ship is a product question, not a documentation one — see §7.

### Phase 3 — Restructure and deepen ✅ done

- ✅ Split the CLI reference into `docs/cli/` (`index`, `deploy`, `circuit`, `maintain`,
  `arguments`) and reduced `compact-js-command/README.md` to an overview plus links.
- ✅ Promoted the era and dual-era content out of `compact-js/README.md` into
  `docs/guides/eras.md` and `docs/guides/dual-era.md`. It is excellent and badly placed — a package
  README is the wrong home for the most conceptually demanding material the project has.
- ✅ Wrote `docs/guides/errors.md`. The typed error surface is a real asset of the Effect design and
  was discoverable only by reading source.
- ✅ Wrote `docs/guides/cross-contract-calls.md`, including the symlink trap, which was a footnote
  and costs an afternoon when hit.
- ✅ Also promoted contract events to `docs/guides/contract-events.md`, completing the §2 tree.

The READMEs were reduced to overviews rather than bare pointers: they are what npm renders on each
package page, so a pointer-only README would make the published page useless. Each keeps an intro,
the constraints a reader must not miss, and links into the tree.

**The symlink rule is the reverse of the dual-era rule**, which neither page said when they lived
apart. A modules directory wants symlinks, so a callee keeps resolving its runtime from the project;
an era resolution scope wants copies, because a symlink resolves from the original location and
defeats the scope. Each guide now names the other.

### Phase 4 — Generated reference ✅ done

Executed §3, with two decisions taken differently from what it proposed.

- ✅ TypeDoc 0.28 + `typedoc-plugin-markdown` at the root, one config, three entry points. TypeDoc
  supports TypeScript 6.0.x, which this repo is on — checked before committing to the approach.
- ✅ Normalised the `@category` taxonomy and **completed the coverage sweep**: 5 outliers folded in
  (`models`→`model`, `decoding`/`indexing`→`conversions`, `validation`→`guards`) and 52 public
  exports that carried no `@category` at all now have one. The closed set is recorded in
  `CLAUDE.md`, whose own example list said `models` — the very plural that had drifted.
- ✅ Output committed under `docs/api/`, generated by `yarn docs`.
- ✅ Only the unsuffixed `/effect` entries are generated, per §3's reasoning about triplicate era
  pages. `docs/api-intro.md` says so in the generated index and points at `docs/guides/eras.md`.

**Decided against the plan, deliberately.** §3 said "gitignore the output; never commit generated
pages into a tree people also hand-edit", and the output is committed anyway. That trade needs its
mitigation named: committed generated output rots silently, because nothing regenerates it to
notice. So `yarn docs:check` (`scripts/check-api-docs.mjs`) regenerates into a scratch directory and
fails if the committed tree differs. It is verified to fail on drift, not just to pass. Wire it into
CI alongside the other checks — without it, this choice is strictly worse than gitignoring.

Two properties make that check sound, and both needed arranging:

- **Determinism.** Two consecutive runs are byte-identical; confirmed rather than assumed.
- **Stable source links.** TypeDoc defaults to embedding the current commit SHA in every `Defined
  in:` link, which would have rewritten all 37 files on every commit and made the diff useless.
  `sourceLinkTemplate` pins them to `main`.

**TypeDoc found three dead `{@link}` targets** that review had not: `{@link getContext}` in
`CompiledContract`, which names a function that exists nowhere in the repo, plus two links to
internal symbols that are not exported. Fixed. Two warnings remain, both from upstream
`compact-runtime` typings the `CompactRuntime` facade re-exports (`activeContracts` does not appear
in this repo's source at all) — not ours to fix, and left visible rather than suppressed.

### Phase 5 — Contributor docs ✅ done

- ✅ Distilled `CLAUDE.md`'s era-seam model into `docs/contributing/architecture.md` for humans.
- ✅ Moved the "add a new era" checklist to `docs/contributing/adding-an-era.md`; `CLAUDE.md` now
  cites it and says not to restate it. 92 lines left `CLAUDE.md`. Single source, two audiences.
- ✅ `docs/contributing/testing.md` — the era legs, the conformance modules, the type tests, why
  fixtures are generated rather than committed.
- ✅ `docs/contributing/docs.md` — §5 and §6 of this plan, written as working instructions.
- ✅ `CONTRIBUTING.md` points at all four, which is where a contributor actually starts.

**The checklist moved; the architecture prose was distilled rather than moved.** `CLAUDE.md` keeps
its own condensed statement of the seams, because an agent reading only that file still needs the
enforced rules — which imports are restricted, what `tryConvert` is for, what stays era-free. What
it no longer carries is the 92-line operational checklist, which has exactly one correct copy.

Two things worth naming that the split made visible:

**Conformance is not a test suite**, and documenting it as one would have been wrong. The three
`conformance.ts` modules are `import type` only and erased entirely; they fail the *build*, not a
test run. `testing.md` says so, because someone looking for "where is the era parity test" will
otherwise grep the test tree and find only half the answer.

**The negative conformance check carries policy.** `internal/runtime/conformance.ts` asserts that
0.16 does *not* satisfy `CallTreeRuntimeBinding` — that assertion is the gate keeping contract
events and cross-contract calls off ledger 8. It reads like a curiosity and is load-bearing, so
both `architecture.md` and `testing.md` state why.

---

## 5. Conventions

House rules, to be written up as `docs/contributing/docs.md`:

- **Every code sample compiles.** Samples live as real `.ts` files under a docs fixtures directory
  and are included, or are extracted and typechecked in CI. A sample that has silently stopped
  compiling is how `--network` happened, one level up.
- **One concept per page**, linked rather than repeated. Where two pages need the same fact, one
  owns it and the other links.
- **Cite the source of truth for anything mechanical** — option names, defaults, error strings —
  and prefer generating them over copying them.
- **Say why, not just what.** The existing era documentation is strong precisely because it explains
  the constraint (`checkRuntimeVersion` and bare specifiers) rather than issuing instructions. Hold
  new pages to that bar.
- **No design journal in the docs tree.** Investigation notes and rejected alternatives belong in
  `docs/proposals/` (dated) or the PR description, matching the rule `CLAUDE.md` already sets for
  code comments.

---

## 6. Keeping it honest

The part that makes the rest durable. Three checks, cheapest first:

1. **Link check** in CI — relative links and anchors across the tree. Catches restructures.
2. **Sample compilation** in CI — per §5. Catches API drift.
3. **CLI surface check** — assert that every command and option reachable from the three exported
   commands appears in the CLI docs, and that no documented flag is absent from the source. This is
   the check that would have caught `--network`, `maintain circuit` and all seven missing options,
   and it is mechanical: the `Options` records are plain objects, already enumerable.

Check 3 is the highest-value item in this entire plan and is roughly a day's work. It should
arguably ship with Phase 1 rather than after it.

---

## 7. Decisions still needed

- ~~**Publish target for the API reference**~~ — settled: Markdown committed under `docs/api/`,
  guarded by `yarn docs:check`. A rendered HTML site on GitHub Pages remains an option later; the
  TypeDoc config would need only its output format changed.
- **Relationship to docs.midnight.network** — is this tree the upstream source for the public site,
  or independent? Affects voice and whether an export step is needed.
- **Versioning** — does the documentation version with the packages (6.1.0, and the 4.0.0 rename
  notices currently in all three READMEs), or does it only ever describe `main`?
- ~~**The `@category` closed set**~~ — settled in Phase 4 and recorded in `CLAUDE.md`.
- **Should `compact-js-command` ship a `bin`?** It currently does not, so every consumer writes the
  same ten-line wrapper. Adding one would make `npx cptexec …` work and would let the CLI reference
  drop its `<binName>` placeholder for a real command name. Out of scope for documentation, but the
  docs are the reason it is now visible.
