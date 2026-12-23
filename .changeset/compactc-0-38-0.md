---
---

Tooling only: the repository's test contracts are compiled by the compactc 0.38.0 release instead of 0.38.0-rc.0, for
ledger 9 and, under `--feature-ledger-10`, for ledger 10. Nothing changes for consumers: the release emits the same
runtime imports and verifier key tags, and asserts `0.23.0` of the runtime it names where the release candidate asserted
`0.23.0-rc.0`.
