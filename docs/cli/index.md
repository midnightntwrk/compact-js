# CLI reference

Four commands, all operating on a `compactc`-compiled contract through a
[contract configuration file](../contract-config.md).

| Command | What it produces |
| --- | --- |
| [`deploy`](deploy.md) | An intent describing a contract deployment |
| [`circuit`](circuit.md) | An intent describing a contract call |
| [`maintain contract`](maintain.md#maintain-contract) | A signed update rotating the maintenance authority |
| [`maintain circuit`](maintain.md#maintain-circuit) | A signed update adding, replacing or removing a circuit |

Every command ends by writing a serialized `Intent` to `--output`. None of them submits anything;
see [Concepts](../concepts.md#intents).

## Invoking the commands

> [!NOTE]
> `@midnightntwrk/compact-js-command` declares no `bin`, so installing it puts no executable on your
> `PATH`. You compose the exported commands into a CLI of your own — about ten lines, shown in
> [Getting started](../getting-started.md#4-make-the-commands-runnable). `<binName>` below stands
> for whatever you name it.

Each command is an independent export, so a CLI that only needs `circuit` can take only that one.

## Prerequisites

1. **A compiled contract.** `compactc` produces the executable, its TypeScript declarations, and the
   ZK assets. See [Concepts](../concepts.md#compiler-output) for the directory layout.
2. **A contract configuration file** binding that output to your private state and witness
   implementations. See [The contract configuration file](../contract-config.md).

## Global options

Accepted by all four commands.

- `-c | --config pathToConfig`. The contract configuration file.  
  Defaults to `contract.config.ts` in the current working directory.
- `-p | --coin-public key`. A user public key capable of receiving Zswap coins, hex or Bech32m
  encoded.  
  Also settable as `KEYS_COIN_PUBLIC`, or `keys.coinPublic` in the configuration file. Some source
  must supply it.
- `--ledger-era era`. The ledger era the invocation targets, one of `8` or `9`.  
  Defaults to `9`, the era this build binds. See [Eras](../guides/eras.md) — this decides the format
  of every state file read and written.

## Where settings come from

Three sources, highest priority first:

1. **Command-line options** — `--coin-public`, `--signing`, `--signing-kind`
2. **Environment variables** — `KEYS_COIN_PUBLIC`, `KEYS_SIGNING`, `KEYS_SIGNING_KIND`
3. **The `config` object** in the contract configuration file

So the configuration file sets defaults and the environment or command line overrides them. Full
detail, including why `--signing-kind` is deliberately not defaulted, is in
[The contract configuration file](../contract-config.md#precedence).

## Inputs and outputs

The commands are deliberately file-in, file-out, so a sequence of calls can be threaded together
without a node in the loop.

| Kind | Read from | Written to |
| --- | --- | --- |
| On-chain state | `--input` | `--output-oc` |
| Private state | `--input-ps` | `--output-ps` |
| Zswap local state | `--input-zswap` | `--output-zswap` |
| Intent | — | `--output` |

A deployment's `--output-oc` is the first call's `--input`, and each call's `--output-oc` is the
next call's. The same applies to private state, which is normally read from and written back to one
path.

## Reading on

- [Contract arguments](arguments.md) — how Compact types are written on the command line.
- [Cross-contract calls](../guides/cross-contract-calls.md) — the two directories `circuit` needs.
- [Errors](../guides/errors.md) — what each failure means and what to do about it.
