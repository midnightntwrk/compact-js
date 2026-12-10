[**@midnightntwrk/compact-js-sources**](../../../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../../../modules.md) / [@midnightntwrk/compact-js/effect](../../../index.md) / [ZKConfiguration](../index.md) / ZKConfiguration

# ZKConfiguration

Types describing the [ZKConfiguration](../index.md#zkconfiguration) service.

## Interfaces

### Reader

Defined in: [compact-js/src/effect/ZKConfiguration.ts:56](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKConfiguration.ts#L56)

Reads ZK assets.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-c"></a> `C` *extends* [`Contract`](../../Contract/index.md#contract)\<`PS`\> |
| <a id="type-parameter-ps"></a> `PS` |

#### Methods

##### getVerifierKey()

```ts
getVerifierKey(provableCircuitId): Effect<Option<VerifierKey>, ZKConfigurationReadError>;
```

Defined in: [compact-js/src/effect/ZKConfiguration.ts:65](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKConfiguration.ts#L65)

Reads a verifier key for a given circuit identifier.

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `provableCircuitId` | [`ProvableCircuitId`](../../Contract/index.md#provablecircuitid-1)\<`C`\> | The identifier of the circuit to be read. |

###### Returns

[`Effect`](https://effect.website/docs)\<[`Option`](https://effect.website/docs)\<[`VerifierKey`](../../Contract/index.md#verifierkey-1)\>, [`ZKConfigurationReadError`](../../ZKConfigurationReadError.md#zkconfigurationreaderror)\>

An `Effect` that yields an `Option` containing a [VerifierKey](../../Contract/index.md#verifierkey) for
`provableCircuitId` if the compiled contract was configured for verifier key generation; or fails with a
[ZKConfigurationReadError](../../ZKConfigurationReadError.md#zkconfigurationreaderror).

##### getVerifierKeys()

```ts
getVerifierKeys(provableCircuitIds): Effect<readonly [ProvableCircuitId<C, ProvableCircuitId<C>>, Option<VerifierKey>][], ZKConfigurationReadError>;
```

Defined in: [compact-js/src/effect/ZKConfiguration.ts:78](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKConfiguration.ts#L78)

Batch reads the verifier keys for an array of circuit identifiers.

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `provableCircuitIds` | [`ProvableCircuitId`](../../Contract/index.md#provablecircuitid-1)\<`C`, [`ProvableCircuitId`](../../Contract/namespaces/Contract.md#provablecircuitid)\<`C`\>\>[] | The identifiers of the circuits to be read. |

###### Returns

[`Effect`](https://effect.website/docs)\<readonly \[[`ProvableCircuitId`](../../Contract/index.md#provablecircuitid-1)\<`C`, [`ProvableCircuitId`](../../Contract/namespaces/Contract.md#provablecircuitid)\<`C`\>\>, [`Option`](https://effect.website/docs)\<[`VerifierKey`](../../Contract/index.md#verifierkey-1)\>\][], [`ZKConfigurationReadError`](../../ZKConfigurationReadError.md#zkconfigurationreaderror)\>

An `Effect` that yields an array of tuples describing an `Option` containing a
[VerifierKey](../../Contract/index.md#verifierkey) and its associated circuit identifier if the compiled contract
was configured for verifier key generation; or fails with a
[ZKConfigurationReadError](../../ZKConfigurationReadError.md#zkconfigurationreaderror).

***

### Service

Defined in: [compact-js/src/effect/ZKConfiguration.ts:41](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKConfiguration.ts#L41)

Provides utilities for working with the ZK assets of a compiled Compact contract.

#### Properties

##### createReader

```ts
readonly createReader: <C, PS>(compiledContract) => Effect<Reader<C, PS>>;
```

Defined in: [compact-js/src/effect/ZKConfiguration.ts:48](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKConfiguration.ts#L48)

Creates a ZK asset reader for a given compiled Compact contract.

###### Type Parameters

| Type Parameter |
| ------ |
| `C` *extends* [`Contract`](../../Contract/index.md#contract)\<`PS`, [`Witnesses`](../../Contract/index.md#witnesses-1)\<`PS`\>\> |
| `PS` |

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `compiledContract` | [`CompiledContract`](../../CompiledContract/index.md#compiledcontract)\<`C`, `PS`, `never`\> | The Compact compiled contract. |

###### Returns

[`Effect`](https://effect.website/docs)\<[`Reader`](#reader)\<`C`, `PS`\>\>

An `Effect` that yields a [Reader](#reader).
