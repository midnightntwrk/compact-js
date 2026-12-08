---
---

Tooling only: `compact-js` and `compact-js-command` run their ledger era 8 tests even when era 9 fails, so one
failure no longer hides the other era's result. CI now uploads the JUnit and HTML test reports of each package that ran as an
artifact, including on a failing run. Nothing a consumer installs changes.
