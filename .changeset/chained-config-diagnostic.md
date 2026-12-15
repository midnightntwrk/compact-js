---
'@midnightntwrk/compact-js-command': patch
---

fix(compact-js-command): print a `contract.config.ts` type error that TypeScript reports as a chain of messages as
readable text, each message nested under the one it explains, instead of `[object Object]`.
