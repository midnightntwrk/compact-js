---
'@midnightntwrk/compact-js': major
'@midnightntwrk/compact-js-command': major
---

**BREAKING CHANGE:** both packages now depend on `@midnightntwrk/platform-js@4.0.0-rc.0` — the npm
scope without the dash — instead of `@midnight-ntwrk/platform-js@^3.0.0`. Versions up to `3.0.0`
stay on npm under the old name and get no further releases.

This reaches a consumer because platform-js types are part of `compact-js`'s public API. The
`Context.Tag` keys of platform-js's `Configuration` services moved to the new scope with the
package, so the two packages' `Keys` and `Network` services are now distinct services that happen
to share a shape. `ContractExecutable.Context` is `ZKConfiguration | Configuration.Keys`, and a
`Configuration.layer` built from `@midnight-ntwrk/platform-js@3` no longer provides the `Keys` this
release requires — the effect stays unsatisfied, as a type error rather than a runtime surprise.
Move every package in a dependency graph to the new scope together.

```sh
npm uninstall @midnight-ntwrk/platform-js
npm install @midnightntwrk/platform-js@4.0.0-rc.0
```

```ts
// before
import * as Configuration from '@midnight-ntwrk/platform-js/effect/Configuration';
// after
import * as Configuration from '@midnightntwrk/platform-js/effect/Configuration';
```

Nothing else about the dependency changed: platform-js 4.0.0-rc.0's type surface is identical to
3.0.0's, so no call site in either package moved beyond its import specifier. The release is also
ESM-only now, built straight to `dist/` with the `effect/*/package.json` stub folders replaced by
`typesVersions`. Both packages already resolve it under `moduleResolution: bundler`, which reads
the `exports` conditions directly; a consumer on `node10` resolution gets the subpath types from
`typesVersions`, and one on `Node16`/`NodeNext` needs TypeScript 5.8 or later if it is CommonJS.
