---
'@midnightntwrk/compact-js': patch
'@midnightntwrk/compact-js-node': patch
'@midnightntwrk/compact-js-command': patch
---

docs: generate an API reference and complete the `@category` coverage

The repository carried 212 `@category` tags that nothing consumed — a convention `CLAUDE.md` makes
mandatory for every public export, paid for on every PR, buying nothing. TypeDoc now turns them
into a Markdown reference under `docs/api/`, built with `yarn docs`.

`@category` is now a closed set of thirteen, recorded in `CLAUDE.md`. Fixing it first mattered
because an invented category does not fail anything — it silently creates a one-item section, which
is how `models` (one use) came to sit beside `model` (twenty-three). `CLAUDE.md`'s own example list
named the wrong one. Alongside that, 52 public exports that carried no `@category` at all now have
one, so the generated reference groups the whole surface rather than most of it.

Only the unsuffixed `/effect` entries are generated. The era-pinned `/v8` and `/v9` entries export
overlapping surfaces deliberately, so generating all three would produce near-identical copies of
every page with nothing to tell a reader which they were looking at; what differs between them is
prose, and lives in the eras guide.

Three dead `{@link}` targets surfaced once a tool was resolving them: `{@link getContext}` on
`CompiledContract`, naming a function that exists nowhere in the repository, and two links to
internal symbols that are not exported. All three are fixed.

Because the generated output is committed rather than gitignored, `yarn docs:check` regenerates it
into a scratch directory and fails if the committed tree has drifted — committed generated output
otherwise rots silently, since nothing regenerates it to notice. Two properties make that check
sound and both needed arranging: the output is deterministic across runs, and source links are
pinned to `main` rather than the commit SHA TypeDoc embeds by default, which would otherwise have
rewritten all 37 files on every commit.
