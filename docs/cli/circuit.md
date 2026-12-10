# `circuit`

Executes a circuit on a deployed contract and produces an intent describing the call.

```
<binName> circuit [-c ...]
                  [-p ...]
                  [--ledger-era ...]
                  -i | --input ...
                  --input-ps ...
                  [--input-zswap ...]
                  [--input-ledger-params ...]
                  [--contract-states-dir ... --contract-modules-dir ...]
                  [-o | --output ...]
                  [--output-oc ...]
                  [--output-ps ...]
                  [--output-zswap ...]
                  [--output-zswap-calls ...]
                  [--output-result ...]
                  [--output-events ...]
                  [--output-contract-states-dir ...]
                  contractAddress,
                  circuitId,
                  ...args
```

The circuit runs with the given `...args`, against the on-chain state at `--input` and the private
state at `--input-ps`.

The circuit's return value is printed to standard output **and** written to `--output-result`,
which, unlike the other optional outputs, has a default — so a result file is always produced.

## Example

```bash
<binName> circuit \
  --input state.bin \
  --input-ps counter.ps.json \
  --output call.intent.bin \
  --output-oc state.next.bin \
  --output-ps counter.ps.json \
  0a2d0e34db258f640dc2ec410fb0e4eea9cd6f9661ba6a86f0c35a708e1b811a \
  increment
```

## Arguments

- `contractAddress`. The contract's address, hex-encoded.
- `circuitId`. The identifier of the circuit to execute.
- `...args`. Forwarded, in order, to the circuit. See [Contract arguments](arguments.md).

## Input options

- `-i | --input pathToStateInput`. **Required.** The contract's current on-chain state,
  ledger-serialized.
- `--input-ps pathToPrivateStateInput`. **Required.** The current private state, as JSON.  
  A file holding JSON `null` is accepted only when the contract's own initial private state is
  `null` or `undefined`. For any other contract it is rejected rather than silently running the
  circuit against an invented state — see [below](#a-null-private-state-is-rejected-on-purpose).
- `--input-zswap pathToZswapLocalStateInput`. The current local Zswap state.  
  If omitted, empty Zswap local state is used.
- `--input-ledger-params pathToLedgerParamsInput`. Serialized ledger parameters.  
  If omitted, the runtime's own defaults apply.

## Output options

- `-o | --output pathToStateOutput`. Where the serialized `Intent` is written.  
  Defaults to `output.bin`.
- `--output-oc pathToOnChainStateOutput`. Where the contract's **updated** on-chain state is
  written, ledger-serialized.  
  Not written unless given. Covers the contract named by `contractAddress` only; callee state goes
  to `--output-contract-states-dir`.
- `--output-ps pathToPrivateStateOutput`. Where the updated private state is written.  
  Defaults to `output.ps.json`.
- `--output-zswap pathToZswapLocalStateOutput`. Where the updated local Zswap state is written.  
  Defaults to `zswap.json`.
- `--output-result pathToResultOutput`. Where the circuit's return value is written, as JSON.  
  Defaults to `result.json`. The same value is printed to standard output.
- `--output-events pathToEventsOutput`. Where contract log events emitted during execution are
  written, as JSON.  
  Not written unless given. Rejected on ledger 8, which cannot emit events at all. See
  [Contract events](../guides/contract-events.md).

## Threading state between calls

Each call reads a state and writes the next one:

```
state.bin ──(call 1)──> state.next.bin ──(call 2)──> state.next2.bin
```

Private state follows the same pattern, usually read from and written back to a single path.

## A `null` private state is rejected on purpose

`JSON.parse('null')` succeeds, so a `--input-ps` file containing `null` is well-formed. It is also
exactly what a truncated or interrupted write leaves behind.

Substituting a fresh initial state there would run the circuit against an invented private state,
write a well-formed signed intent, and exit 0 — you would find out on chain, with nothing pointing
back at the state file. So the command consults your `createInitialPrivateState`: if it also yields
`null` or `undefined`, the file is faithful and execution proceeds; otherwise the invocation fails
naming the file.

## Cross-contract calls

A circuit that calls other contracts needs each callee's state **and** its compiled code, so
`--contract-states-dir` and `--contract-modules-dir` are given together. Supplying one without the
other fails immediately rather than surfacing later as an unresolved call.

- `--contract-states-dir pathToStatesDir`. A directory of ledger-serialized contract states, each
  file named by its contract address.
- `--contract-modules-dir pathToModulesDir`. A directory of compiled contract directories, each
  named by its contract address.
- `--output-contract-states-dir pathToStatesOutputDir`. Where the updated state of each callee is
  written, named by its address. Created if absent.
- `--output-zswap-calls pathToZswapCallsOutput`. Where the local Zswap state of every call is
  written as JSON, callees first and the root last. A callee's shielded coins appear only here,
  because `--output-zswap` holds the root's. A contract called more than once appears once per call,
  each time with all of its coins so far.

Ledger 8 has no cross-contract calls and rejects all three options by name.

[Cross-contract calls](../guides/cross-contract-calls.md) covers the directory layout, the symlink
constraint, and how to thread state across a call tree.
