[**@midnightntwrk/compact-js-sources**](../../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../../modules.md) / [@midnightntwrk/compact-js/effect](../../index.md) / Contract

# Contract

Provides types and utilities for working directly with Compact generated contract executables.

## constructors

### ProvableCircuitId

```ts
ProvableCircuitId: <C, K>(id) => ProvableCircuitId<C, K>;
```

Defined in: [compact-js/src/effect/Contract.ts:194](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L194)

Brands a circuit id, optionally narrowed to the single circuit it names.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-__typec-1"></a> `C` *extends* [`Any`](namespaces/Contract.md#any) | - |
| <a id="type-parameter-__typek"></a> `K` *extends* `string` | [`ProvableCircuitId`](namespaces/Contract.md#provablecircuitid)\<`C`\> |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `id` | `K` |

#### Returns

[`ProvableCircuitId`](#provablecircuitid-1)\<`C`, `K`\>

#### Remarks

`K` is second and defaulted so a call site can name `C` alone. TypeScript has no *partial*
type-argument inference, so naming `C` fixes `K` to its default — the union of every circuit `C`
declares, which rejects arguments no circuit takes but still accepts one circuit's for another.
Naming both narrows to the one literal. Naming neither — what the CLI does, from a `string`
variable — leaves `C` at `Contract.Any` and brands the id over `string`.

***

### VerifierKey

```ts
VerifierKey: Constructor<VerifierKey>;
```

Defined in: [compact-js/src/effect/Contract.ts:163](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L163)

Brands raw bytes as a [VerifierKey](#verifierkey).

***

### ZKIR

```ts
ZKIR: Constructor<ZKIR>;
```

Defined in: [compact-js/src/effect/Contract.ts:177](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L177)

Brands raw bytes as [ZKIR](#zkir).

## accessors

### getProvableCircuitIds

```ts
const getProvableCircuitIds: <C>(contract) => ProvableCircuitId<C>[];
```

Defined in: [compact-js/src/effect/Contract.ts:294](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L294)

Lists the ids of every provable circuit on a contract.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-__typec"></a> `C` *extends* [`Any`](namespaces/Contract.md#any) |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `contract` | `C` |

#### Returns

[`ProvableCircuitId`](#provablecircuitid-1)\<`C`\>[]

## model

### Awaitable

```ts
type Awaitable<A> = A | Promise<A>;
```

Defined in: [compact-js/src/effect/Contract.ts:113](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L113)

A value, or a promise of one.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-a"></a> `A` |

#### Remarks

The second thing about a compiled contract that varies by era, alongside the circuit context.
compactc 0.31.1 (Compact 0.23, the ledger 8 / runtime 0.16 pairing) generates **synchronous**
circuits and `initialState`; 0.34 generates `Promise`-returning ones. Diff the `Contract` classes
in the two `.d.ts` files a single `counter.compact` produces —
`test/contract/managed-v8/counter/contract/index.d.ts` against
`test/contract/managed/counter/contract/index.d.ts` — and that is the entire difference.

So the spine says "settles to", not "resolves to". Naming `Promise` here is what previously kept
a real ledger 8 artifact from satisfying `Contract<PS>` at all — `Witnesses<C>` collapsed to
`never` and `CompiledContract.make` was uncallable — even after the era-varying *types* were
removed. Reading a result through the union costs nothing: everything in compact-js that calls a
circuit or the constructor already `await`s it, and `await` on a non-promise is the value.

***

### Circuit

```ts
type Circuit<U> = (context, ...args) => Awaitable<CircuitResults<U>>;
```

Defined in: [compact-js/src/effect/Contract.ts:135](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L135)

A circuit on a contract, as `compactc` generates it.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-u"></a> `U` | `any` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `context` | [`CircuitContext`](#circuitcontext) |
| ...`args` | `any`[] |

#### Returns

[`Awaitable`](#awaitable)\<[`CircuitResults`](#circuitresults)\<`U`\>\>

***

### CircuitContext

```ts
type CircuitContext = any;
```

Defined in: [compact-js/src/effect/Contract.ts:62](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L62)

The context a Compact circuit receives — deliberately opaque.

#### Remarks

This is the one shape that genuinely differs between runtime lines: 0.16 passes a flat, single
contract frame (`currentPrivateState`, `currentQueryContext`, `currentZswapLocalState`) and 0.22
passes a call tree (`callContext`, `queryContexts`, `callProofDataTrace`, `events`). Beyond
`costModel` and `gasLimit` they have nothing in common, so neither is assignable to the other and
naming either one pins the spine to an era.

It is a *parameter* type, so `any` rather than `unknown`: parameters are contravariant, and a
circuit that accepts its own line's context must remain assignable to this signature. `unknown`
would reject every real contract. Nothing in compact-js reads a circuit context through this
type — the executable builds one through its era's `createExecutionContext` and hands it straight
back to the circuit — so the looseness is confined to the description of a value this package
only ever passes through.

***

### CircuitResults

Defined in: [compact-js/src/effect/Contract.ts:76](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L76)

What a Compact circuit resolves to, as much of it as is era-free.

#### Remarks

A *return* type, so it is stated as the structural minimum both lines satisfy rather than as
`any`: `result` is the value callers actually want, and returning it is what makes
[Contract.CircuitReturnType](namespaces/Contract.md#circuitreturntype) work on either era. The rest of the era's results object
(0.16's `proofData`, both lines' `context` and `gasCost`) is intentionally not described here —
it is read by the era's `readExecution`, which is typed against the binding that produced it.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-u-1"></a> `U` |

#### Properties

##### result

```ts
readonly result: U;
```

Defined in: [compact-js/src/effect/Contract.ts:77](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L77)

***

### Circuits

```ts
type Circuits = Record<string, Circuit>;
```

Defined in: [compact-js/src/effect/Contract.ts:142](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L142)

A contract's circuits, keyed by circuit name.

***

### ConstructorResult

Defined in: [compact-js/src/effect/Contract.ts:90](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L90)

What a Compact contract's constructor resolves to, as much of it as is era-free.

#### Remarks

`currentPrivateState` is named because it is the only anchor that keeps `PS` inferable from a
contract with no witnesses; the contract state and Zswap local state it sits beside are era
types, so they are left to the executable's binding.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-ps"></a> `PS` |

#### Properties

##### currentPrivateState

```ts
readonly currentPrivateState: PS;
```

Defined in: [compact-js/src/effect/Contract.ts:91](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L91)

***

### Contract

Defined in: [compact-js/src/effect/Contract.ts:241](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L241)

The shape of a contract executable, as `compactc` generates it.

#### Remarks

Stated **era-free**: nothing in this module reaches the [CompactRuntime](../CompactRuntime.md) or [Ledger](../Ledger.md)
seams, so one description covers a contract compiled for any ledger era compact-js binds, and the
era-pinned entries (`/v8/effect`, `/v9/effect`) hand back the same type rather than each other's.

That is not a loosening for its own sake. The era is a property of the *executable* — which
binding builds the circuit context, partitions transcripts, converts states and signs maintenance
updates — not of the contract description, and a compiled artifact's own `.d.ts` imports
`@midnight-ntwrk/compact-runtime` by bare specifier, so its era is decided by how that resolves
where the artifact lives and not by which compact-js entry the application imported. A spine that
named one line's `CircuitContext` could only ever agree with contracts compiled for that line
(midnight-sdk#387/#388). `test/typetests/effect/Contract.tst.ts` pins both eras against this
type.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-ps-1"></a> `PS` | - |
| <a id="type-parameter-w"></a> `W` *extends* [`Witnesses`](#witnesses-1)\<`PS`\> | [`Witnesses`](#witnesses-1)\<`PS`\> |

#### Properties

##### circuits

```ts
circuits: Circuits;
```

Defined in: [compact-js/src/effect/Contract.ts:244](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L244)

##### provableCircuits

```ts
provableCircuits: ProvableCircuits;
```

Defined in: [compact-js/src/effect/Contract.ts:245](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L245)

##### witnesses

```ts
witnesses: W;
```

Defined in: [compact-js/src/effect/Contract.ts:242](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L242)

#### Methods

##### initialState()

```ts
initialState(context, ...args): Awaitable<ConstructorResult<PS>>;
```

Defined in: [compact-js/src/effect/Contract.ts:247](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L247)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `context` | `any` |
| ...`args` | `any`[] |

###### Returns

[`Awaitable`](#awaitable)\<[`ConstructorResult`](#constructorresult)\<`PS`\>\>

***

### ProvableCircuit

```ts
type ProvableCircuit<U> = (context, ...args) => Awaitable<CircuitResults<U>>;
```

Defined in: [compact-js/src/effect/Contract.ts:149](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L149)

A circuit that carries a proof.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-u-2"></a> `U` | `any` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `context` | [`CircuitContext`](#circuitcontext) |
| ...`args` | `any`[] |

#### Returns

[`Awaitable`](#awaitable)\<[`CircuitResults`](#circuitresults)\<`U`\>\>

***

### ProvableCircuitId

```ts
type ProvableCircuitId<C, K> = K & Brand.Brand<"ProvableCircuitId">;
```

Defined in: [compact-js/src/effect/Contract.ts:194](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L194)

A circuit id, branded, optionally narrowed to the one circuit it names. `K` is constrained
because [Contract.CircuitParameters](namespaces/Contract.md#circuitparameters) and [Contract.CircuitReturnType](namespaces/Contract.md#circuitreturntype) index by it —
left open, a mistyped name is well-formed here and fails only downstream. The brand tag omits
`C`: it marks circuit ids, not which contract they came from.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-c"></a> `C` *extends* [`Any`](namespaces/Contract.md#any) | [`Any`](namespaces/Contract.md#any) |
| <a id="type-parameter-k"></a> `K` *extends* [`ProvableCircuitId`](namespaces/Contract.md#provablecircuitid)\<`C`\> | [`ProvableCircuitId`](namespaces/Contract.md#provablecircuitid)\<`C`\> |

***

### ProvableCircuits

```ts
type ProvableCircuits = Record<string, ProvableCircuit>;
```

Defined in: [compact-js/src/effect/Contract.ts:156](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L156)

A contract's provable circuits, keyed by circuit name.

***

### VerifierKey

```ts
type VerifierKey = Uint8Array & Brand.Brand<"VerifierKey">;
```

Defined in: [compact-js/src/effect/Contract.ts:163](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L163)

A circuit's verifying key, as deployed in the contract's operation.

***

### Witness

```ts
type Witness<PS, U> = (context, ...args) => [PS, U];
```

Defined in: [compact-js/src/effect/Contract.ts:121](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L121)

A contract's implementation of a declared witness: receives the witness context and returns the
new private state alongside the value the circuit sees.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-ps-2"></a> `PS` | - |
| <a id="type-parameter-u-3"></a> `U` | `any` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `context` | [`WitnessContext`](#witnesscontext)\<`U`, `PS`\> |
| ...`args` | `any`[] |

#### Returns

\[`PS`, `U`\]

***

### WitnessContext

Defined in: [compact-js/src/effect/Contract.ts:37](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L37)

The context a Compact witness receives.

#### Remarks

Declared here rather than re-exported from the [CompactRuntime](../CompactRuntime.md) seam, and stated exactly:
compact-runtime 0.16 and 0.22 declare this identically (`ContractAddress` is `string` on both
onchain-runtime majors), so naming the shape costs no precision and keeps this module off the
seam — see the note on [Contract](#contract).

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-l"></a> `L` |
| <a id="type-parameter-ps-3"></a> `PS` |

#### Properties

##### contractAddress

```ts
readonly contractAddress: string;
```

Defined in: [compact-js/src/effect/Contract.ts:40](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L40)

##### ledger

```ts
readonly ledger: L;
```

Defined in: [compact-js/src/effect/Contract.ts:38](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L38)

##### privateState

```ts
readonly privateState: PS;
```

Defined in: [compact-js/src/effect/Contract.ts:39](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L39)

***

### Witnesses

```ts
type Witnesses<PS> = Record<string, Witness<PS>>;
```

Defined in: [compact-js/src/effect/Contract.ts:128](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L128)

A contract's witness implementations, keyed by witness name.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-ps-4"></a> `PS` |

***

### ZKIR

```ts
type ZKIR = Uint8Array & Brand.Brand<"ZKIR">;
```

Defined in: [compact-js/src/effect/Contract.ts:177](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L177)

A circuit's ZK intermediate representation.
