[**@midnightntwrk/compact-js-sources**](../../../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../../../modules.md) / [@midnightntwrk/compact-js/effect](../../../index.md) / [CompiledContract](../index.md) / CompiledContract

# CompiledContract

Type-level helpers describing a [CompiledContract](../index.md#compiledcontract)'s variance and required context.

## Type Aliases

### Context

```ts
type Context<C> = 
  | Witnesses<C>
  | CompiledAssetsPath;
```

Defined in: [compact-js/src/effect/CompiledContract.ts:87](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/CompiledContract.ts#L87)

The context required to fully build a [CompiledContract](../index.md#compiledcontract).

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-c"></a> `C` *extends* [`Any`](../../Contract/namespaces/Contract.md#any) |

#### Remarks

When looking to use a Compact compiled contract in a TypeScript program, we need to provide path
information to where the generated ZK assets can be found, along with an implementation of the witnesses
expected by the contract.

***

### Variance

```ts
type Variance<C, PS, R> = object;
```

Defined in: [compact-js/src/effect/CompiledContract.ts:71](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/CompiledContract.ts#L71)

#### Extended by

- [`CompiledContract`](../index.md#compiledcontract)

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-c-1"></a> `C` |
| <a id="type-parameter-ps"></a> `PS` |
| <a id="type-parameter-r"></a> `R` |

#### Properties

##### \[TypeId\]

```ts
readonly [TypeId]: object;
```

Defined in: [compact-js/src/effect/CompiledContract.ts:72](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/CompiledContract.ts#L72)

###### \_C

```ts
readonly _C: Types.Invariant<C>;
```

###### \_PS

```ts
readonly _PS: Types.Invariant<PS>;
```

###### \_R

```ts
readonly _R: Types.Covariant<R>;
```
