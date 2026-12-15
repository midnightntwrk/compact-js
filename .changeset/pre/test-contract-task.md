---
---

Tooling only: compact-js's test contracts are compiled by a `build-test-contracts` turbo task of their own, which every
test task depends on, so a cached build no longer leaves them missing; and `compact-js` declares the compiler tools its
scripts call, so they also run from inside the package.
