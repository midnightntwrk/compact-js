# Errors

Compact.js models failures as **typed errors in the Effect error channel**, not as thrown
exceptions. A function's signature tells you exactly what it can fail with, and the compiler
enforces that you handle it.

Every error type carries a `message`, most carry a `cause`, and several carry structured fields
naming what was being done at the time.

## The error surface

### From the library

| Error | Raised when |
| --- | --- |
| `ContractRuntimeError` | A ledger or compact-runtime call failed — state decoding, conversion, intent construction |
| `ContractConfigurationError` | The contract is misconfigured for what was asked of it; carries the `contractState` |
| `ZKConfigurationReadError` | A ZK asset could not be read; carries `contractTag`, `provableCircuitId`, `assetType` |
| `ZKManifestError` | A ZK manifest could not be parsed or does not match the supported version |
| `ContractEventValidationError` | An event failed validation |
| `MalformedHexPrefixError` | A query filter's hex prefix is not valid hex; carries the normalized `prefix` |

`assetType` is one of `'verifier-key'`, `'prover-key'` or `'ZKIR'`.

### From the commands

| Error | Raised when |
| --- | --- |
| `ConfigError` | The contract configuration could not be loaded or is invalid |
| `ConfigCompilationError` | The configuration file failed to compile; carries the TypeScript `diagnostics` |

### The union you will actually see

Executing a constructor or circuit fails with `ContractExecutionError`, which is exactly:

```ts
type ContractExecutionError =
  | ContractRuntimeError
  | ContractConfigurationError
  | ZKConfigurationReadError;
```

So a `catchTag` on those three is exhaustive for execution.

## Handling them

Each module exports a type guard, so errors can be discriminated without `instanceof` on a class
you have to import:

```ts
import { ContractRuntimeError } from '@midnightntwrk/compact-js/effect';

if (ContractRuntimeError.isRuntimeError(err)) {
  // `err.message` and `err.cause` are available here
}
```

The guard is named for the error *within* its module, not for the module path:

| Module | Guard |
| --- | --- |
| `ContractRuntimeError` | `isRuntimeError` |
| `ContractConfigurationError` | `isConfigurationError` |
| `ZKConfigurationReadError` | `isReadError` |
| `ZKManifestError` | `isManifestError` |
| `ContractEventValidationError` | `isValidationError` |
| `MalformedHexPrefixError` | `isMalformedHexPrefixError` |
| `ConfigError` | `isConfigError` |
| `ConfigCompilationError` | `isConfigCompilationError` |

In Effect code, prefer the tag:

```ts
executable.circuit(circuitId, ctx, ...args).pipe(
  Effect.catchTag('ZKConfigurationReadError', (err) =>
    Effect.logError(`Missing ${err.assetType} for ${err.provableCircuitId}`)
  )
);
```

## Failures versus defects

This distinction matters when something goes wrong and you see *nothing*.

A **failure** is modelled: it is in the error channel, the CLI catches it, and you get a formatted
message. A **defect** is not modelled — a thrown exception escaping an `Effect.gen` body, say. It
bypasses `catchAll` entirely.

The CLI installs a backstop that reports defects as:

```
Internal error: the command failed in a way it does not handle. Please report this.
```

> [!NOTE]
> That message means a **bug in Compact.js**, not bad input. It is worth reporting, with the input
> that produced it.

## What the CLI prints

Configuration problems are reported as *Invalid, missing, or unsupported configuration*, followed by
the offending paths and a reminder of the three places a value can come from:

```
Missing data at path 'keys,coinPublic'
```

A TypeScript error in your configuration file is reported with the compiler's own diagnostics
attached, so you see the actual type error rather than a wrapper.

## Common failures

**`Missing data at path 'keys,coinPublic'`** — no source supplied a coin public key. Set
`config.keys.coinPublic`, `KEYS_COIN_PUBLIC`, or `--coin-public`. See
[precedence](../contract-config.md#precedence).

**`Signing key required to authorize contract maintenance update`** — a `maintain` command found no
signing key. Unlike `deploy`, there is no sampled fallback.

**`Circuit '<id>' not found on the Compact generated TypeScript declaration.`** — the circuit id
does not exist on the contract. Check it against the circuit names in
`<managed>/compiler/contract-info.json`.

**`Verifier key for circuit '<id>' was expected at path '<path>', but the file does not exist`** —
the contract manifest says the circuit needs a proof but its key is missing. Recompile, or check
that `withCompiledFileAssets` points at the managed directory itself.

**`'<file>' does not contain valid JSON`** — a JSON input was truncated or empty. An interrupted
run can leave exactly this behind, because `--output-ps` is written after `--output`.

**`'<file>' contains no private state (the file holds JSON 'null'), but this contract has one`** —
see [why that is rejected](../cli/circuit.md#a-null-private-state-is-rejected-on-purpose).

**`The contract configuration ... builds its executable against ledger era N, but --ledger-era
selected M`** — the import in your configuration and the flag disagree. The message names both
fixes. See [Eras](eras.md#an-invocations-era-is-chosen-twice).

**`Ledger era 8 has no cross-contract calls` / `cannot emit contract log events`** — an option was
used that the selected era cannot honour. Select a later era, or drop the option.

**`--contract-states-dir and --contract-modules-dir must be given together`** — a cross-contract
call needs both the callee's state and its code. See
[Cross-contract calls](cross-contract-calls.md#why-two-directories).

**`'<path>' does not export Contract, circuitSignatures, expectedVk`** — a callee module was
compiled before dynamic cross-contract resolution. Recompile it.

**`Cannot load the module at '<path>': '<path>' links to nothing`** — a symlink in the modules
directory whose target was removed. Distinguished on purpose from an address with nothing on disk,
which resolves to an unresolved call rather than an error.
