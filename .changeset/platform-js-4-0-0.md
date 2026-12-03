---
'@midnightntwrk/compact-js': minor
'@midnightntwrk/compact-js-command': minor
---

Both packages now depend on `@midnightntwrk/platform-js@4.0.0` instead of the release candidate
`4.0.0-rc.0`.

No import specifier or call site in either package moved. The upstream diff is the package's own
licence headers, a shipped `NOTICE` file, and the `Context.Tag` keys of the `Configuration`
services, which took their final spelling:

| service   | `4.0.0-rc.0`                                       | `4.0.0`                                                   |
| --------- | -------------------------------------------------- | --------------------------------------------------------- |
| `Keys`    | `@midnightntwrk/platform-js/Configuration#Keys`     | `@midnightntwrk/platform-js/effect/Configuration/Keys`      |
| `Network` | `@midnightntwrk/platform-js/Configuration#Network`  | `@midnightntwrk/platform-js/effect/Configuration/Network`   |

A key identifies the service, so anything still resolving platform-js at `4.0.0-rc.0` builds a
`Configuration.layer` that does not provide the `Keys` in `ContractExecutable.Context`. Install
`4.0.0` across the dependency graph and the requirement is met again.

```sh
npm install @midnightntwrk/platform-js@4.0.0
```
