# `deploy`

Executes the contract constructor and produces an intent describing a contract deployment.

```
<binName> deploy [-c ...]
                 [-p ...]
                 [--ledger-era ...]
                 [-s | --signing ...]
                 [--signing-kind ...]
                 [-o | --output ...]
                 [--output-oc ...]
                 [--output-ps ...]
                 [--output-zswap ...]
                 ...args
```

The constructor runs with the given `...args`, and the serialized `Intent` is written to `--output`.
The initial private state — from your configuration's `createInitialPrivateState` — and the Zswap
local state go to `--output-ps` and `--output-zswap`, both as JSON.

## Example

```bash
<binName> deploy \
  --signing <32-byte-hex-key> \
  --output deploy.intent.bin \
  --output-oc state.bin \
  --output-ps counter.ps.json
```

## Options

See [global options](index.md#global-options) for `-c`, `-p` and `--ledger-era`.

- `-s | --signing key`. An optional **secret** signing key, hex encoded, 32 bytes.  
  Also settable as `KEYS_SIGNING`, or `keys.signing` in the configuration file.
- `--signing-kind schnorr|ecdsa`. The signature scheme the `--signing` key is used with.  
  Defaults to `'schnorr'`. Also settable as `KEYS_SIGNING_KIND` or `keys.signingKind`; the
  command-line option takes precedence over both. Ledger 9 accepts either scheme for a maintenance
  authority; ledger 8 accepts `schnorr` only and rejects `ecdsa` by name. The scheme applies to a
  key you supply — with no `--signing` key at all, the sampled key uses the selected era's default
  scheme regardless of this option.
- `-o | --output pathToStateOutput`. Where the serialized `Intent` is written.  
  Defaults to `output.bin`.
- `--output-oc pathToOnChainStateOutput`. Where the contract's initial on-chain state is written,
  ledger-serialized.  
  Not written unless given. This is the file you pass to [`circuit --input`](circuit.md).
- `--output-ps pathToPrivateStateOutput`. Where the private state is written.  
  Defaults to `output.ps.json`.
- `--output-zswap pathToZswapLocalStateOutput`. Where the local Zswap state is written.  
  Defaults to `zswap.json`.

## The signing key decides whether the contract can ever be maintained

The `--signing` key is what the Contract Maintenance Authority is derived from, and the one you will
need to sign later maintenance operations.

> [!WARNING]
> If you provide no key, one is **sampled** so the contract has a valid CMA — but you will not hold
> it, and the contract can never be maintained. There is no way to recover it afterwards.

Supply `--signing` on any deployment you intend to maintain, and keep the key.

## `--output-oc` is easy to skip and worth not skipping

Without it the deployed state exists only inside the intent, and there is nothing local for a
subsequent `circuit` call to read. It is the normal way to start a local deploy → call sequence.

## Arguments

`...args` are forwarded, in order, to the contract constructor. See
[Contract arguments](arguments.md) for how Compact types are written on the command line.
