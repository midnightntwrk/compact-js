---
'@midnightntwrk/compact-js': patch
---

fix(compact-js): when a `Ledger.set…` composition member fails because the ledger threw mid-write — as it does for a
handle that has been freed — the error now says the transaction or intent may no longer be usable, since the ledger can
leave it locked. Its documentation no longer promises that every failure leaves the target as it was.
