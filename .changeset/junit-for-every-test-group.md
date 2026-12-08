---
---

Tests only: every test group now writes a JUnit report. The two ledger 8 vitest projects write
`reports/report/test-report-era8.xml`, beside the ledger 9 `test-report.xml` rather than over it,
and the `compact-js` type tests write `reports/report/test-report-types.xml` through a small TSTyche
reporter. No test and nothing published changes.
