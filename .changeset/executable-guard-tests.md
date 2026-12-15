---
---

Tests only: `ContractExecutable` now has tests showing that a maintenance update with no configured signing key fails
as a `ContractConfigurationError` rather than a defect, that a circuit keeps the coin key and index of the zswap local
state it is given, that each call returns its private transcript outputs, and that a missing circuit or a missing
verifier key gets its own message rather than a generic one.
