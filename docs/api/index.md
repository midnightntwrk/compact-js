**@midnightntwrk/compact-js-sources**

***

# API reference

Generated from the TSDoc in each package's source. **Do not edit these files by hand** — they are
overwritten by `yarn docs`.

## What is documented here

The **unsuffixed `/effect` entry** of each package:

| Module | Package |
| --- | --- |
| `@midnightntwrk/compact-js/effect` | The execution environment |
| `@midnightntwrk/compact-js-node/effect` | Node-specific services |
| `@midnightntwrk/compact-js-command/effect` | The commands and configuration compiler |

The era-pinned entries — `/v8/effect` and `/v9/effect` — are **deliberately not generated**. They
export overlapping surfaces by design, so documenting all three would produce three near-identical
copies of every page with nothing to tell a reader which one they are looking at. What differs
between them is a prose question, answered in [Eras](https://github.com/midnightntwrk/compact-js/blob/main/docs/guides/eras.md).

## Where to start

These pages are a reference, not an introduction. For task-shaped documentation see:

- [Getting started](https://github.com/midnightntwrk/compact-js/blob/main/docs/getting-started.md)
- [Concepts](https://github.com/midnightntwrk/compact-js/blob/main/docs/concepts.md)
- [CLI reference](https://github.com/midnightntwrk/compact-js/blob/main/docs/cli/index.md)
- [Guides](https://github.com/midnightntwrk/compact-js/blob/main/docs/guides/eras.md)

## Categories

Declarations are grouped by their `@category` tag:

| Category | Contains |
| --- | --- |
| `constructors` | Functions that build a value of the module's type |
| `combinators` | Functions that transform such a value, usually in a `pipe` |
| `accessors` | Functions that read a value out of one |
| `conversions` | Functions converting between representations — encode, decode, era conversions |
| `composition` | The ledger composition surface: intents, transactions, offers |
| `execution` | Running a constructor or a circuit |
| `commands` | The CLI commands |
| `services` | Effect `Context` tags |
| `layers` | Effect `Layer`s providing those services |
| `guards` | Type guards and validators |
| `errors` | Error types and their constructors |
| `model` | Types and interfaces describing data |
| `era` | Era descriptors and era-varying bindings |
