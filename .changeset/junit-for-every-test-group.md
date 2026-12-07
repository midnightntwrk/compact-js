---
---

Tests only: every test group now writes a JUnit report. The `compact-js` ledger 10 vitest project writes
`reports/report/test-report-era10.xml`, beside the ledger 9 and ledger 8 reports rather than over
them; the `compact-js` type tests write `reports/report/test-report-types.xml` through a small
TSTyche reporter; and `yarn test-scripts` writes `reports/scripts/test-report.xml`. No test and
nothing published changes.
