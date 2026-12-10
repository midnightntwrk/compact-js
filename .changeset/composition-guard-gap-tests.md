---
---

Tests only: the guarded transaction composition now has tests for a fallible offer from another copy of the ledger, which
`transactionFromParts` rejects rather than dropping, and for a proving provider that fails, which `proveTransaction`
reports as a typed `ContractRuntimeError` rather than a defect. Nothing a consumer installs changes.
