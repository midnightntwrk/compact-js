# `maintain`

Maintenance operations change a **deployed** contract. Both subcommands produce a signed
maintenance update, serialized as an `Intent`, and both require the current Contract Maintenance
Authority's signing key — there is no sampled fallback as there is for [`deploy`](deploy.md).

| Subcommand | Changes |
| --- | --- |
| [`maintain contract`](#maintain-contract) | Which key is the maintenance authority |
| [`maintain circuit`](#maintain-circuit) | Which circuits the contract exposes |

An invocation that configures no signing key at all fails with
`Signing key required to authorize contract maintenance update`.

---

## `maintain contract`

Replaces a contract's Contract Maintenance Authority with one derived from `newSigningKey`.

```
<binName> maintain contract [-c ...]
                            [-p ...]
                            [--ledger-era ...]
                            [-s | --signing ...]
                            [--signing-kind ...]
                            [--new-signing-kind ...]
                            -i | --input ...
                            [-o | --output ...]
                            contractAddress,
                            newSigningKey
```

A rotation names two keys, and they need not use the same signature scheme. `--signing` is the
**current** authority key, which signs the update; `newSigningKey` is the **new** authority key
being installed.

### Options

- `-s | --signing key` and `--signing-kind schnorr|ecdsa`. The current authority's secret signing
  key and its scheme, as described for [`deploy`](deploy.md#options).
- `--new-signing-kind schnorr|ecdsa`. The signature scheme the new authority key is used with.  
  Defaults to the selected ledger era's own default, which is `'schnorr'` for every era this build
  selects.
- `-i | --input pathToStateInput`. **Required.** The current state of the contract being maintained.
- `-o | --output pathToStateOutput`. Where the serialized `Intent` is written.  
  Defaults to `output.bin`.

### Arguments

- `contractAddress`. The contract's address, hex-encoded.
- `newSigningKey`. The secret signing key of the new authority, hex-encoded.

> [!WARNING]
> **Nothing validates that a key really belongs to the scheme you name.** Both schemes use 32-byte
> scalars, and a valid verifying key can be derived from the same bytes under either. Naming the
> wrong scheme installs an authority your signer cannot later maintain the contract with, and the
> mistake only becomes visible when the next maintenance update fails.

---

## `maintain circuit`

Changes which circuits a deployed contract exposes.

```
<binName> maintain circuit [-c ...]
                           [-p ...]
                           [--ledger-era ...]
                           [-s | --signing ...]
                           [--signing-kind ...]
                           -i | --input ...
                           [-o | --output ...]
                           contractAddress,
                           circuitId,
                           [vkPath]
```

> [!IMPORTANT]
> **The final argument decides which of two opposite things happens.**
>
> - **With `vkPath`** — a path to a verifier key — the circuit named by `circuitId` is **added, or
>   replaced** if the contract already exposes it. This is how a recompiled circuit is rolled out.
> - **Without `vkPath`** the circuit named by `circuitId` is **removed**. Calls to it against the
>   updated state will no longer resolve.

Removal is not reversible by this command alone: restoring the circuit means issuing a second update
with the verifier key, signed by the authority again. Check the argument before you run it.

A circuit's verifier key is in the compiled output at `<managed>/keys/<circuitId>.verifier`.

### Options

- `-s | --signing key` and `--signing-kind schnorr|ecdsa`. The authority's secret signing key and
  its scheme. Required, as above.
- `-i | --input pathToStateInput`. **Required.** The current state of the contract being maintained.
- `-o | --output pathToStateOutput`. Where the serialized `Intent` is written.  
  Defaults to `output.bin`.

### Arguments

- `contractAddress`. The contract's address, hex-encoded.
- `circuitId`. The circuit being added, replaced or removed.
- `vkPath`. Optional path to the verifier key to install. Its absence means removal.
