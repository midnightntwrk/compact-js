---
'@midnightntwrk/compact-js-command': patch
'@midnightntwrk/compact-js-node': patch
---

docs: correct the CLI reference and document the file-system providers

The CLI reference documented a `-n | --network` global option, and showed `network: 'undeployed'` in the sample
`contract.config.ts`. Neither has existed for some time — `network` appears nowhere in either package's source.
Because a configuration's `config` property is typed `Record<string, any>`, the sample's key type-checked and was
then ignored, so following the README produced a setting that silently did nothing.

Also undocumented, and now covered:

- **`maintain circuit`**, an entire shipped command. Its final `vkPath` argument decides between two opposite
  outcomes — supplied, the circuit is added or replaced; omitted, the circuit is **removed** — which is worth
  knowing before running it against deployed state.
- **`--ledger-era`**, with a new section on the fact that an invocation's era is chosen twice (by this option and
  by the import at the top of `contract.config.ts`), that the two are reconciled and the command fails naming
  both when they disagree, and which options ledger 8 rejects outright.
- **`--output-oc`**, which is how `deploy` hands a contract's initial on-chain state to `circuit --input`, and
  how `circuit` writes the updated state for the next call. Without it a deployment leaves nothing local to call
  against.
- `--output-result`, `--output-events`, `--input-ledger-params`, and the `-o`/`-i` aliases.

Two further corrections found while editing: `--input-zswap` was described as being supplied via `--input-ps`,
and `--new-signing-kind` defaults to the selected ledger era's own default rather than a hardcoded `'schnorr'`.

`compact-js-node` documented one of its three services. `FileSystemContractStateProvider` and
`FileSystemContractModuleProvider` — the two that back the `circuit` command's `--contract-states-dir` and
`--contract-modules-dir`, and what you use when executing circuits through the library — are now documented,
including their lazy resolution, the era argument, and the bare-specifier constraint that makes a modules
directory outside the project unloadable.
