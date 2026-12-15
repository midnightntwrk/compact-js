---
'@midnightntwrk/compact-js': patch
---

`Ledger.operationForCircuit` now fails with a `ContractRuntimeError` naming its ledger era when given a
contract state that is not an instance of that era's own `ContractState` class (#61): one from another ledger
era, from another copy of the ledger package, or a structural test double. Ledger 9 and 10 declare
`ContractState` compatibly, so the build accepts either; it used to return the other era's
`ContractOperation`, typed as this era's, which failed later at an unrelated ledger class check.
