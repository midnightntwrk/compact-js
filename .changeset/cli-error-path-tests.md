---
---

Tests only: the CLI now has tests for a `contract.config.ts` that does not type-check (the TypeScript diagnostic is
printed), for the hint printed for missing, invalid and unsupported configuration, and for `--coin-public` taking
precedence over the configured key.
