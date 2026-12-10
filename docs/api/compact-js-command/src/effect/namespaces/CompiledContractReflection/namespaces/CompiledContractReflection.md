[**@midnightntwrk/compact-js-sources**](../../../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../../../modules.md) / [compact-js-command/src/effect](../../../index.md) / [CompiledContractReflection](../index.md) / CompiledContractReflection

# CompiledContractReflection

Types describing reflection over a compiled contract's generated TypeScript declarations.

## Interfaces

### ArgumentParser

Defined in: [compact-js-command/src/effect/CompiledContractReflection.ts:60](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/CompiledContractReflection.ts#L60)

Uses the argument types of a compiled Compact contract's initializer or circuits, to transform an array
of string into an array of values that can be used when executing the contract.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-c"></a> `C` *extends* [`Contract`](../../../../../../@midnightntwrk/compact-js/effect/namespaces/Contract/index.md#contract)\<`PS`\> |
| <a id="type-parameter-ps"></a> `PS` |

#### Methods

##### parseCircuitArgs()

```ts
parseCircuitArgs<K>(provableCircuitId, args): Effect<CircuitParameters<C, K>, ContractRuntimeError>;
```

Defined in: [compact-js-command/src/effect/CompiledContractReflection.ts:78](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/CompiledContractReflection.ts#L78)

Transforms an array of strings into an array of circuit arguments.

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-k"></a> `K` *extends* `string` & [`Brand`](https://effect.website/docs)\<`"ProvableCircuitId"`\> |

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `provableCircuitId` | `K` | The identifier of the circuit that will be invoked with `args`. |
| `args` | `string`[] | The array of strings to be transformed. |

###### Returns

[`Effect`](https://effect.website/docs)\<[`CircuitParameters`](../../../../../../@midnightntwrk/compact-js/effect/namespaces/Contract/namespaces/Contract.md#circuitparameters)\<`C`, `K`\>, [`ContractRuntimeError`](../../../../../../@midnightntwrk/compact-js/effect/namespaces/ContractRuntimeError.md#contractruntimeerror)\>

An `Effect` that yields an array of circuit arguments; or fails with a 
[ContractRuntimeError](../../../../../../@midnightntwrk/compact-js/effect/namespaces/ContractRuntimeError.md#contractruntimeerror).

##### parseInitializationArgs()

```ts
parseInitializationArgs(args): Effect<InitializeParameters<C>, ContractRuntimeError>;
```

Defined in: [compact-js-command/src/effect/CompiledContractReflection.ts:68](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/CompiledContractReflection.ts#L68)

Transforms an array of strings into an array of contract initialization arguments.

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `args` | `string`[] | The array of strings to be transformed. |

###### Returns

[`Effect`](https://effect.website/docs)\<[`InitializeParameters`](../../../../../../@midnightntwrk/compact-js/effect/namespaces/Contract/namespaces/Contract.md#initializeparameters)\<`C`\>, [`ContractRuntimeError`](../../../../../../@midnightntwrk/compact-js/effect/namespaces/ContractRuntimeError.md#contractruntimeerror)\>

An `Effect` that yields an array of initialization arguments; or fails with a 
[ContractRuntimeError](../../../../../../@midnightntwrk/compact-js/effect/namespaces/ContractRuntimeError.md#contractruntimeerror).

***

### Service

Defined in: [compact-js-command/src/effect/CompiledContractReflection.ts:42](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/CompiledContractReflection.ts#L42)

Provides utilities for inspecting a compiled Compact contract.

#### Properties

##### createArgumentParser

```ts
readonly createArgumentParser: <C, PS>(compiledContract) => Effect<ArgumentParser<C, PS>, PlatformError>;
```

Defined in: [compact-js-command/src/effect/CompiledContractReflection.ts:51](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/CompiledContractReflection.ts#L51)

Creates a parser that transforms an array of string, into an array of values, typed by the reflected
argument types of the compiled Compact contract's initializer or circuits.

###### Type Parameters

| Type Parameter |
| ------ |
| `C` *extends* [`Contract`](../../../../../../@midnightntwrk/compact-js/effect/namespaces/Contract/index.md#contract)\<`PS`, [`Witnesses`](../../../../../../@midnightntwrk/compact-js/effect/namespaces/Contract/index.md#witnesses-1)\<`PS`\>\> |
| `PS` |

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `compiledContract` | [`CompiledContract`](../../../../../../@midnightntwrk/compact-js/effect/namespaces/CompiledContract/index.md#compiledcontract)\<`C`, `PS`, `never`\> | The Compact compiled contract. |

###### Returns

[`Effect`](https://effect.website/docs)\<[`ArgumentParser`](#argumentparser)\<`C`, `PS`\>, `PlatformError`\>

An `Effect` that yields an [ArgumentParser](#argumentparser) for `compiledContract`; or a `PlatformError` 
if the Compact generated TypeScript declaration file could not be found.

## Type Aliases

### AnyArgumentParser

```ts
type AnyArgumentParser = ArgumentParser<any, any>;
```

Defined in: [compact-js-command/src/effect/CompiledContractReflection.ts:87](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/CompiledContractReflection.ts#L87)

Represents an [ArgumentParser](#argumentparser) for any contract.
