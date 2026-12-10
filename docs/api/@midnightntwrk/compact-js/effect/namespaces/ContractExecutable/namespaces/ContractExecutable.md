[**@midnightntwrk/compact-js-sources**](../../../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../../../modules.md) / [@midnightntwrk/compact-js/effect](../../../index.md) / [ContractExecutable](../index.md) / ContractExecutable

# ContractExecutable

Types describing a [ContractExecutable](../index.md#contractexecutable), including its error and context types.

## Type Aliases

### CallPartitionInputs

```ts
type CallPartitionInputs = Internal.CallPartitionInputs<BoundLedger, BoundRuntime>;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:74](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L74)

***

### CallResult

```ts
type CallResult<C, PS, K> = Internal.CallResult<BoundLedger, BoundRuntime, C, PS, K>;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:104](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L104)

The result of invoking a circuit.

`calls` holds the proof data for every contract call made during execution, in
`callProofDataTrace` order — callees first, the root call last. The application-facing
`result`, `privateState`, and `zswapLocalState` belong to the root contract and are
statically typed for it; sub-calls expose only proof data (other contracts' types are not
known here, and only the root holds private state). Each call carries its own Zswap local
state on `calls[i].private.zswapLocalState` — the root's is repeated here for convenience.

`events` is the single execution-wide log-event list across the whole call tree, in emission
order; each event is tagged with its emitting contract's address, so a per-contract view is a
filter over that tag. Events are NOT consensus state and are handled by the indexer; size and
well-formedness are enforced on-chain by the ledger/VM (degraded, not failed) per MIP-0002.

The events are kept **raw** here to avoid paying decode cost when unused. To obtain typed,
per-event payloads, decode on demand with `ContractLog.decodeAll(result.events)` (which
degrades gracefully and never throws); feed them to a `ContractEventStore` to query/subscribe.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-c"></a> `C` *extends* [`Contract`](../../Contract/index.md#contract)\<`PS`\> |
| <a id="type-parameter-ps"></a> `PS` |
| <a id="type-parameter-k"></a> `K` *extends* [`ProvableCircuitId`](../../Contract/index.md#provablecircuitid-1)\<`C`\> |

***

### CircuitContext

```ts
type CircuitContext<PS> = Internal.CircuitContext<BoundLedger, BoundRuntime, PS>;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:65](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L65)

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-ps-1"></a> `PS` |

***

### Context

```ts
type Context = Internal.Context;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:61](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L61)

The services required as context for executing contracts.

***

### ContractCall

```ts
type ContractCall = Internal.ContractCall<BoundLedger, BoundRuntime>;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:83](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L83)

Proof data for a single contract call. One [ContractCall](#contractcall) is produced for every call
made while executing a circuit — the root call plus one per cross-contract call —
corresponding to the entries of the runtime's `callProofDataTrace`.

***

### ContractCallPrivate

```ts
type ContractCallPrivate = Internal.ContractCallPrivate<BoundLedger, BoundRuntime>;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:76](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L76)

***

### ContractCallPublic

```ts
type ContractCallPublic = Internal.ContractCallPublic<BoundLedger, BoundRuntime>;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:75](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L75)

***

### ContractContext

```ts
type ContractContext = Internal.ContractContext<BoundLedger, BoundRuntime>;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:63](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L63)

***

### DeployResult

```ts
type DeployResult<PS> = Internal.DeployResult<BoundLedger, BoundRuntime, PS>;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:71](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L71)

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-ps-2"></a> `PS` |

***

### DeployResultPrivate

```ts
type DeployResultPrivate<PS> = Internal.DeployResultPrivate<BoundLedger, BoundRuntime, PS>;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:70](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L70)

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-ps-3"></a> `PS` |

***

### DeployResultPublic

```ts
type DeployResultPublic = Internal.DeployResultPublic<BoundLedger, BoundRuntime>;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:69](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L69)

***

### GasCost

```ts
type GasCost = Internal.GasCost;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:67](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L67)

***

### MaintenanceResult

```ts
type MaintenanceResult = Internal.MaintenanceResult<BoundLedger, BoundRuntime>;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:112](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L112)

***

### MaintenanceResultPrivate

```ts
type MaintenanceResultPrivate = Internal.MaintenanceResultPrivate;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:111](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L111)

***

### MaintenanceResultPublic

```ts
type MaintenanceResultPublic = Internal.MaintenanceResultPublic<BoundLedger, BoundRuntime>;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:110](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L110)

***

### PartitionedTranscript

```ts
type PartitionedTranscript = Internal.PartitionedTranscript<BoundLedger, BoundRuntime>;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:73](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L73)
