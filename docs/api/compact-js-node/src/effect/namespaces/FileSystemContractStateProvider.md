[**@midnightntwrk/compact-js-sources**](../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../modules.md) / [compact-js-node/src/effect](../index.md) / FileSystemContractStateProvider

# FileSystemContractStateProvider

## constructors

### make()

```ts
function make<S, L>(baseFolderPath, options?): object;
```

Defined in: [compact-js-node/src/effect/FileSystemContractStateProvider.ts:96](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractStateProvider.ts#L96)

A `ContractStateProvider` that resolves contract states lazily from the file system.

Each contract's state is read from `<baseFolderPath>/<address>`, serialized in the same
ledger format the `circuit` command consumes for its `--input` option (and that the
`midnight-node` toolkit's `contract-state` command produces). States are resolved **on
demand**: the Compact runtime invokes `getContractState` exactly once per cross-contract
callee — for the specific address it needs, at the moment it makes the call — and caches the
result for the remainder of the execution. Consequently the caller does not need to know
which contracts will be called in advance (no pre-fetching), and the circuit does not need
to be executed twice (no two-pass resolution).

A missing state file resolves to `undefined`, which the runtime surfaces as an unresolved
cross-contract call.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-s"></a> `S` | [`ContractState`](../../../../@midnightntwrk/compact-js/effect/namespaces/CompactRuntime.md#contractstate) |
| <a id="type-parameter-l"></a> `L` | `unknown` |

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `baseFolderPath` | `string` | The folder containing per-address contract-state files. |
| `options?` | [`Options`](#options)\<`S`, `L`\> \| ((`address`) => `string`) | Optional file naming and the era whose conversions decode the files; see [Options](#options). A bare function is also accepted for `options`, which is the pre-era `fileNameForAddress` argument. |

#### Returns

`object`

A `ContractStateProvider` backed by `baseFolderPath`.

##### getContractState

```ts
getContractState: (blockHash, address) => Promise<S | undefined>;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `blockHash` | `string` |
| `address` | `string` |

###### Returns

`Promise`\<`S` \| `undefined`\>

## model

### Options

Defined in: [compact-js-node/src/effect/FileSystemContractStateProvider.ts:60](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractStateProvider.ts#L60)

Options for [make](#make).

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-s-1"></a> `S` | - |
| <a id="type-parameter-l-1"></a> `L` | `unknown` |

#### Properties

##### fileNameForAddress?

```ts
readonly fileNameForAddress?: (address) => string;
```

Defined in: [compact-js-node/src/effect/FileSystemContractStateProvider.ts:65](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractStateProvider.ts#L65)

Maps a contract address to its file name within the base folder. Defaults to the address
itself; override this if the on-disk naming differs from the address string the runtime uses.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `address` | `string` |

###### Returns

`string`

##### ledger?

```ts
readonly ledger?: ProviderLedger<S, L>;
```

Defined in: [compact-js-node/src/effect/FileSystemContractStateProvider.ts:70](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractStateProvider.ts#L70)

The era whose conversions decode the files. Defaults to the era this build binds.

***

### ProviderLedger

Defined in: [compact-js-node/src/effect/FileSystemContractStateProvider.ts:49](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractStateProvider.ts#L49)

The ledger conversions this provider needs to turn on-disk bytes into a runtime contract state.

#### Remarks

Structural, so that **any** era entry's `Ledger` satisfies it — `@midnightntwrk/compact-js/effect`
(the bound era) or an era-pinned one such as `/v9/effect`. The provider used to reach the bound
facade directly, which reads as harmless while one era exists and is not: a cross-contract state
provider is handed to a *circuit context*, and that context belongs to whichever era the caller
built it from. The first time `current.ts` advances, a consumer holding the retained era through
its pinned entry would pass this provider into that era's execution and be handed states decoded
by the new one — a mismatch that surfaces inside WASM, far from the decision that caused it
(midnight-sdk#387/#388).

`S` is the era's runtime contract state and `L` its *ledger* contract state — the value that
exists only between the two calls below — both inferred from the facade that is passed, so the
provider this module returns is typed for the era it was given rather than for the bound one.

`L` is a parameter rather than `never`. Typing the intermediate `never` (as the first cut of this
interface did) makes the contract unsatisfiable by any real facade — `contractStateFromBytes`
would have to return `Effect<never>` — so the only way to supply an era was the `as unknown as`
cast that still sits on the default below, and passing `{ ledger }` explicitly could not
type-check at all. With `L` inferred, the two calls are checked against each other: a facade
whose `toRuntimeContractState` does not accept what its own `contractStateFromBytes` produces is
rejected here rather than inside WASM.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-s-2"></a> `S` | - |
| <a id="type-parameter-l-2"></a> `L` | `unknown` |

#### Properties

##### contractStateFromBytes

```ts
readonly contractStateFromBytes: (bytes) => Effect<L, ContractRuntimeError>;
```

Defined in: [compact-js-node/src/effect/FileSystemContractStateProvider.ts:51](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractStateProvider.ts#L51)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `bytes` | `Uint8Array` |

###### Returns

[`Effect`](https://effect.website/docs)\<`L`, [`ContractRuntimeError`](../../../../@midnightntwrk/compact-js/effect/namespaces/ContractRuntimeError.md#contractruntimeerror)\>

##### era

```ts
readonly era: object;
```

Defined in: [compact-js-node/src/effect/FileSystemContractStateProvider.ts:50](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractStateProvider.ts#L50)

###### ledger

```ts
readonly ledger: number;
```

##### toRuntimeContractState

```ts
readonly toRuntimeContractState: (contractState) => Effect<S, ContractRuntimeError>;
```

Defined in: [compact-js-node/src/effect/FileSystemContractStateProvider.ts:52](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractStateProvider.ts#L52)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `contractState` | `L` |

###### Returns

[`Effect`](https://effect.website/docs)\<`S`, [`ContractRuntimeError`](../../../../@midnightntwrk/compact-js/effect/namespaces/ContractRuntimeError.md#contractruntimeerror)\>
