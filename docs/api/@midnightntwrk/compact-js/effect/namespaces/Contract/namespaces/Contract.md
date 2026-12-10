[**@midnightntwrk/compact-js-sources**](../../../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../../../modules.md) / [@midnightntwrk/compact-js/effect](../../../index.md) / [Contract](../index.md) / Contract

# Contract

Type-level helpers for reading a [Contract](../index.md#contract)'s circuits, parameters and private state.

## Type Aliases

### Any

```ts
type Any = Contract<any>;
```

Defined in: [compact-js/src/effect/Contract.ts:268](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L268)

***

### CircuitParameters

```ts
type CircuitParameters<C, K> = Parameters<C["provableCircuits"][CircuitKey<K>]> extends [any, ...(infer A)] ? A : never;
```

Defined in: [compact-js/src/effect/Contract.ts:282](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L282)

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-c"></a> `C` *extends* [`Contract`](../index.md#contract)\<`any`\> |
| <a id="type-parameter-k"></a> `K` *extends* [`ProvableCircuitId`](#provablecircuitid)\<`C`\> |

***

### CircuitReturnType

```ts
type CircuitReturnType<C, K> = Awaited<ReturnType<C["provableCircuits"][CircuitKey<K>]>> extends CircuitResults<infer U> ? U : never;
```

Defined in: [compact-js/src/effect/Contract.ts:285](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L285)

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-c-1"></a> `C` *extends* [`Contract`](../index.md#contract)\<`any`\> |
| <a id="type-parameter-k-1"></a> `K` *extends* [`ProvableCircuitId`](#provablecircuitid)\<`C`\> |

***

### InitializeParameters

```ts
type InitializeParameters<C> = Parameters<C["initialState"]> extends [any, ...(infer A)] ? A : never;
```

Defined in: [compact-js/src/effect/Contract.ts:277](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L277)

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-c-2"></a> `C` *extends* [`Contract`](../index.md#contract)\<`any`\> |

***

### PrivateState

```ts
type PrivateState<C> = C extends Contract<infer PS> ? PS : never;
```

Defined in: [compact-js/src/effect/Contract.ts:270](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L270)

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-c-3"></a> `C` |

***

### ProvableCircuitId

```ts
type ProvableCircuitId<C> = keyof C["provableCircuits"] & string;
```

Defined in: [compact-js/src/effect/Contract.ts:280](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L280)

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-c-4"></a> `C` *extends* [`Contract`](../index.md#contract)\<`any`\> |

***

### Witnesses

```ts
type Witnesses<C> = C extends Contract<any, infer W> ? keyof W extends never ? never : W : never;
```

Defined in: [compact-js/src/effect/Contract.ts:273](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Contract.ts#L273)

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-c-5"></a> `C` |
