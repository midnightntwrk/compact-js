[**@midnightntwrk/compact-js-sources**](../../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../../modules.md) / [compact-js-command/src/effect](../../index.md) / CompiledContractReflection

# CompiledContractReflection

## services

### CompiledContractReflection

Defined in: [compact-js-command/src/effect/CompiledContractReflection.ts:28](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/CompiledContractReflection.ts#L28)

Provides utilities for inspecting a compiled Compact contract.

#### Extends

- [`TagClassShape`](https://effect.website/docs)\<`"compact-js-command/CompiledContractReflection"`, [`Service`](namespaces/CompiledContractReflection.md#service), `this`\>

#### Constructors

##### Constructor

```ts
new CompiledContractReflection(_): CompiledContractReflection;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:109

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `_` | `never` |

###### Returns

[`CompiledContractReflection`](#compiledcontractreflection)

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().constructor`

#### Properties

##### \_op

```ts
readonly static _op: "Tag";
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:33

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>()._op`

##### \[ChannelTypeId\]

```ts
readonly static [ChannelTypeId]: VarianceStruct<never, unknown, never, unknown, Service, unknown, CompiledContractReflection>;
```

Defined in: node\_modules/effect/dist/dts/Channel.d.ts:108

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().[ChannelTypeId]`

##### \[EffectTypeId\]

```ts
readonly static [EffectTypeId]: VarianceStruct<Service, never, CompiledContractReflection>;
```

Defined in: node\_modules/effect/dist/dts/Effect.d.ts:195

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().[EffectTypeId]`

##### \[ignoreSymbol\]?

```ts
static [ignoreSymbol]?: TagUnifyIgnore;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:46

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().[ignoreSymbol]`

##### \[SinkTypeId\]

```ts
readonly static [SinkTypeId]: VarianceStruct<Service, unknown, never, never, CompiledContractReflection>;
```

Defined in: node\_modules/effect/dist/dts/Sink.d.ts:82

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().[SinkTypeId]`

##### \[STMTypeId\]

```ts
readonly static [STMTypeId]: object;
```

Defined in: node\_modules/effect/dist/dts/STM.d.ts:136

###### \_A

```ts
readonly _A: Covariant<Service>;
```

###### \_E

```ts
readonly _E: Covariant<never>;
```

###### \_R

```ts
readonly _R: Covariant<CompiledContractReflection>;
```

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().[STMTypeId]`

##### \[StreamTypeId\]

```ts
readonly static [StreamTypeId]: VarianceStruct<Service, never, CompiledContractReflection>;
```

Defined in: node\_modules/effect/dist/dts/Stream.d.ts:111

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().[StreamTypeId]`

##### \[TagTypeId\]

```ts
readonly static [TagTypeId]: object;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:36

###### \_Identifier

```ts
readonly _Identifier: Invariant<CompiledContractReflection>;
```

###### \_Service

```ts
readonly _Service: Invariant<Service>;
```

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().[TagTypeId]`

##### \[TagTypeId\]

```ts
readonly [TagTypeId]: typeof TagTypeId;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:100

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().[TagTypeId]`

##### \[typeSymbol\]?

```ts
static [typeSymbol]?: unknown;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:44

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().[typeSymbol]`

##### \[unifySymbol\]?

```ts
static [unifySymbol]?: TagUnify<TagClass<CompiledContractReflection, "compact-js-command/CompiledContractReflection", Service>>;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:45

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().[unifySymbol]`

##### Id

```ts
Id: "compact-js-command/CompiledContractReflection";
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:99

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().Id`

##### Identifier

```ts
readonly static Identifier: CompiledContractReflection;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:35

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().Identifier`

##### key

```ts
readonly static key: "compact-js-command/CompiledContractReflection";
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:110

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().key`

##### Service

```ts
readonly static Service: Service;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:34

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().Service`

##### stack?

```ts
readonly static stack?: string;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:42

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().stack`

##### Type

```ts
readonly Type: Service;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:101

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().Type`

#### Methods

##### \[iterator\]()

```ts
static [iterator](): EffectGenerator<Tag<CompiledContractReflection, Service>>;
```

Defined in: node\_modules/effect/dist/dts/Effect.d.ts:137

###### Returns

[`EffectGenerator`](https://effect.website/docs)\<[`Tag`](https://effect.website/docs)\<[`CompiledContractReflection`](#compiledcontractreflection), [`Service`](namespaces/CompiledContractReflection.md#service)\>\>

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().[iterator]`

##### \[NodeInspectSymbol\]()

```ts
static [NodeInspectSymbol](): unknown;
```

Defined in: node\_modules/effect/dist/dts/Inspectable.d.ts:22

###### Returns

`unknown`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().[NodeInspectSymbol]`

##### context()

```ts
static context(self): Context<CompiledContractReflection>;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:41

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `self` | [`Service`](namespaces/CompiledContractReflection.md#service) |

###### Returns

[`Context`](https://effect.website/docs)\<[`CompiledContractReflection`](#compiledcontractreflection)\>

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().context`

##### of()

```ts
static of(self): Service;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:40

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `self` | [`Service`](namespaces/CompiledContractReflection.md#service) |

###### Returns

[`Service`](namespaces/CompiledContractReflection.md#service)

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().of`

##### pipe()

###### Call Signature

```ts
static pipe<A>(this): A;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:10

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-a"></a> `A` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |

###### Returns

`A`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B>(this, ab): B;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:11

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-1"></a> `A` | - |
| <a id="type-parameter-b"></a> `B` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |

###### Returns

`B`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C>(
   this, 
   ab, 
   bc
): C;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:12

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-2"></a> `A` | - |
| <a id="type-parameter-b-1"></a> `B` | `never` |
| <a id="type-parameter-c"></a> `C` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |

###### Returns

`C`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D>(
   this, 
   ab, 
   bc, 
   cd
): D;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:13

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-3"></a> `A` | - |
| <a id="type-parameter-b-2"></a> `B` | `never` |
| <a id="type-parameter-c-1"></a> `C` | `never` |
| <a id="type-parameter-d"></a> `D` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |

###### Returns

`D`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E>(
   this, 
   ab, 
   bc, 
   cd, 
   de
): E;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:14

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-4"></a> `A` | - |
| <a id="type-parameter-b-3"></a> `B` | `never` |
| <a id="type-parameter-c-2"></a> `C` | `never` |
| <a id="type-parameter-d-1"></a> `D` | `never` |
| <a id="type-parameter-e"></a> `E` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |

###### Returns

`E`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef
): F;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:15

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-5"></a> `A` | - |
| <a id="type-parameter-b-4"></a> `B` | `never` |
| <a id="type-parameter-c-3"></a> `C` | `never` |
| <a id="type-parameter-d-2"></a> `D` | `never` |
| <a id="type-parameter-e-1"></a> `E` | `never` |
| <a id="type-parameter-f"></a> `F` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |

###### Returns

`F`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg
): G;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:16

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-6"></a> `A` | - |
| <a id="type-parameter-b-5"></a> `B` | `never` |
| <a id="type-parameter-c-4"></a> `C` | `never` |
| <a id="type-parameter-d-3"></a> `D` | `never` |
| <a id="type-parameter-e-2"></a> `E` | `never` |
| <a id="type-parameter-f-1"></a> `F` | `never` |
| <a id="type-parameter-g"></a> `G` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |

###### Returns

`G`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh
): H;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:17

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-7"></a> `A` | - |
| <a id="type-parameter-b-6"></a> `B` | `never` |
| <a id="type-parameter-c-5"></a> `C` | `never` |
| <a id="type-parameter-d-4"></a> `D` | `never` |
| <a id="type-parameter-e-3"></a> `E` | `never` |
| <a id="type-parameter-f-2"></a> `F` | `never` |
| <a id="type-parameter-g-1"></a> `G` | `never` |
| <a id="type-parameter-h"></a> `H` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |

###### Returns

`H`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi
): I;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:18

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-8"></a> `A` | - |
| <a id="type-parameter-b-7"></a> `B` | `never` |
| <a id="type-parameter-c-6"></a> `C` | `never` |
| <a id="type-parameter-d-5"></a> `D` | `never` |
| <a id="type-parameter-e-4"></a> `E` | `never` |
| <a id="type-parameter-f-3"></a> `F` | `never` |
| <a id="type-parameter-g-2"></a> `G` | `never` |
| <a id="type-parameter-h-1"></a> `H` | `never` |
| <a id="type-parameter-i"></a> `I` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |

###### Returns

`I`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I, J>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi, 
   ij
): J;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:19

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-9"></a> `A` | - |
| <a id="type-parameter-b-8"></a> `B` | `never` |
| <a id="type-parameter-c-7"></a> `C` | `never` |
| <a id="type-parameter-d-6"></a> `D` | `never` |
| <a id="type-parameter-e-5"></a> `E` | `never` |
| <a id="type-parameter-f-4"></a> `F` | `never` |
| <a id="type-parameter-g-3"></a> `G` | `never` |
| <a id="type-parameter-h-2"></a> `H` | `never` |
| <a id="type-parameter-i-1"></a> `I` | `never` |
| <a id="type-parameter-j"></a> `J` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |
| `ij` | (`_`) => `J` |

###### Returns

`J`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I, J, K>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi, 
   ij, 
   jk
): K;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:20

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-10"></a> `A` | - |
| <a id="type-parameter-b-9"></a> `B` | `never` |
| <a id="type-parameter-c-8"></a> `C` | `never` |
| <a id="type-parameter-d-7"></a> `D` | `never` |
| <a id="type-parameter-e-6"></a> `E` | `never` |
| <a id="type-parameter-f-5"></a> `F` | `never` |
| <a id="type-parameter-g-4"></a> `G` | `never` |
| <a id="type-parameter-h-3"></a> `H` | `never` |
| <a id="type-parameter-i-2"></a> `I` | `never` |
| <a id="type-parameter-j-1"></a> `J` | `never` |
| <a id="type-parameter-k"></a> `K` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |
| `ij` | (`_`) => `J` |
| `jk` | (`_`) => `K` |

###### Returns

`K`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I, J, K, L>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi, 
   ij, 
   jk, 
   kl
): L;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:21

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-11"></a> `A` | - |
| <a id="type-parameter-b-10"></a> `B` | `never` |
| <a id="type-parameter-c-9"></a> `C` | `never` |
| <a id="type-parameter-d-8"></a> `D` | `never` |
| <a id="type-parameter-e-7"></a> `E` | `never` |
| <a id="type-parameter-f-6"></a> `F` | `never` |
| <a id="type-parameter-g-5"></a> `G` | `never` |
| <a id="type-parameter-h-4"></a> `H` | `never` |
| <a id="type-parameter-i-3"></a> `I` | `never` |
| <a id="type-parameter-j-2"></a> `J` | `never` |
| <a id="type-parameter-k-1"></a> `K` | `never` |
| <a id="type-parameter-l"></a> `L` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |
| `ij` | (`_`) => `J` |
| `jk` | (`_`) => `K` |
| `kl` | (`_`) => `L` |

###### Returns

`L`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I, J, K, L, M>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi, 
   ij, 
   jk, 
   kl, 
   lm
): M;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:22

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-12"></a> `A` | - |
| <a id="type-parameter-b-11"></a> `B` | `never` |
| <a id="type-parameter-c-10"></a> `C` | `never` |
| <a id="type-parameter-d-9"></a> `D` | `never` |
| <a id="type-parameter-e-8"></a> `E` | `never` |
| <a id="type-parameter-f-7"></a> `F` | `never` |
| <a id="type-parameter-g-6"></a> `G` | `never` |
| <a id="type-parameter-h-5"></a> `H` | `never` |
| <a id="type-parameter-i-4"></a> `I` | `never` |
| <a id="type-parameter-j-3"></a> `J` | `never` |
| <a id="type-parameter-k-2"></a> `K` | `never` |
| <a id="type-parameter-l-1"></a> `L` | `never` |
| <a id="type-parameter-m"></a> `M` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |
| `ij` | (`_`) => `J` |
| `jk` | (`_`) => `K` |
| `kl` | (`_`) => `L` |
| `lm` | (`_`) => `M` |

###### Returns

`M`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi, 
   ij, 
   jk, 
   kl, 
   lm, 
   mn
): N;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:23

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-13"></a> `A` | - |
| <a id="type-parameter-b-12"></a> `B` | `never` |
| <a id="type-parameter-c-11"></a> `C` | `never` |
| <a id="type-parameter-d-10"></a> `D` | `never` |
| <a id="type-parameter-e-9"></a> `E` | `never` |
| <a id="type-parameter-f-8"></a> `F` | `never` |
| <a id="type-parameter-g-7"></a> `G` | `never` |
| <a id="type-parameter-h-6"></a> `H` | `never` |
| <a id="type-parameter-i-5"></a> `I` | `never` |
| <a id="type-parameter-j-4"></a> `J` | `never` |
| <a id="type-parameter-k-3"></a> `K` | `never` |
| <a id="type-parameter-l-2"></a> `L` | `never` |
| <a id="type-parameter-m-1"></a> `M` | `never` |
| <a id="type-parameter-n"></a> `N` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |
| `ij` | (`_`) => `J` |
| `jk` | (`_`) => `K` |
| `kl` | (`_`) => `L` |
| `lm` | (`_`) => `M` |
| `mn` | (`_`) => `N` |

###### Returns

`N`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi, 
   ij, 
   jk, 
   kl, 
   lm, 
   mn, 
   no
): O;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:24

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-14"></a> `A` | - |
| <a id="type-parameter-b-13"></a> `B` | `never` |
| <a id="type-parameter-c-12"></a> `C` | `never` |
| <a id="type-parameter-d-11"></a> `D` | `never` |
| <a id="type-parameter-e-10"></a> `E` | `never` |
| <a id="type-parameter-f-9"></a> `F` | `never` |
| <a id="type-parameter-g-8"></a> `G` | `never` |
| <a id="type-parameter-h-7"></a> `H` | `never` |
| <a id="type-parameter-i-6"></a> `I` | `never` |
| <a id="type-parameter-j-5"></a> `J` | `never` |
| <a id="type-parameter-k-4"></a> `K` | `never` |
| <a id="type-parameter-l-3"></a> `L` | `never` |
| <a id="type-parameter-m-2"></a> `M` | `never` |
| <a id="type-parameter-n-1"></a> `N` | `never` |
| <a id="type-parameter-o"></a> `O` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |
| `ij` | (`_`) => `J` |
| `jk` | (`_`) => `K` |
| `kl` | (`_`) => `L` |
| `lm` | (`_`) => `M` |
| `mn` | (`_`) => `N` |
| `no` | (`_`) => `O` |

###### Returns

`O`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi, 
   ij, 
   jk, 
   kl, 
   lm, 
   mn, 
   no, 
   op
): P;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:25

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-15"></a> `A` | - |
| <a id="type-parameter-b-14"></a> `B` | `never` |
| <a id="type-parameter-c-13"></a> `C` | `never` |
| <a id="type-parameter-d-12"></a> `D` | `never` |
| <a id="type-parameter-e-11"></a> `E` | `never` |
| <a id="type-parameter-f-10"></a> `F` | `never` |
| <a id="type-parameter-g-9"></a> `G` | `never` |
| <a id="type-parameter-h-8"></a> `H` | `never` |
| <a id="type-parameter-i-7"></a> `I` | `never` |
| <a id="type-parameter-j-6"></a> `J` | `never` |
| <a id="type-parameter-k-5"></a> `K` | `never` |
| <a id="type-parameter-l-4"></a> `L` | `never` |
| <a id="type-parameter-m-3"></a> `M` | `never` |
| <a id="type-parameter-n-2"></a> `N` | `never` |
| <a id="type-parameter-o-1"></a> `O` | `never` |
| <a id="type-parameter-p"></a> `P` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |
| `ij` | (`_`) => `J` |
| `jk` | (`_`) => `K` |
| `kl` | (`_`) => `L` |
| `lm` | (`_`) => `M` |
| `mn` | (`_`) => `N` |
| `no` | (`_`) => `O` |
| `op` | (`_`) => `P` |

###### Returns

`P`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi, 
   ij, 
   jk, 
   kl, 
   lm, 
   mn, 
   no, 
   op, 
   pq
): Q;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:26

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-16"></a> `A` | - |
| <a id="type-parameter-b-15"></a> `B` | `never` |
| <a id="type-parameter-c-14"></a> `C` | `never` |
| <a id="type-parameter-d-13"></a> `D` | `never` |
| <a id="type-parameter-e-12"></a> `E` | `never` |
| <a id="type-parameter-f-11"></a> `F` | `never` |
| <a id="type-parameter-g-10"></a> `G` | `never` |
| <a id="type-parameter-h-9"></a> `H` | `never` |
| <a id="type-parameter-i-8"></a> `I` | `never` |
| <a id="type-parameter-j-7"></a> `J` | `never` |
| <a id="type-parameter-k-6"></a> `K` | `never` |
| <a id="type-parameter-l-5"></a> `L` | `never` |
| <a id="type-parameter-m-4"></a> `M` | `never` |
| <a id="type-parameter-n-3"></a> `N` | `never` |
| <a id="type-parameter-o-2"></a> `O` | `never` |
| <a id="type-parameter-p-1"></a> `P` | `never` |
| <a id="type-parameter-q"></a> `Q` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |
| `ij` | (`_`) => `J` |
| `jk` | (`_`) => `K` |
| `kl` | (`_`) => `L` |
| `lm` | (`_`) => `M` |
| `mn` | (`_`) => `N` |
| `no` | (`_`) => `O` |
| `op` | (`_`) => `P` |
| `pq` | (`_`) => `Q` |

###### Returns

`Q`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi, 
   ij, 
   jk, 
   kl, 
   lm, 
   mn, 
   no, 
   op, 
   pq, 
   qr
): R;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:27

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-17"></a> `A` | - |
| <a id="type-parameter-b-16"></a> `B` | `never` |
| <a id="type-parameter-c-15"></a> `C` | `never` |
| <a id="type-parameter-d-14"></a> `D` | `never` |
| <a id="type-parameter-e-13"></a> `E` | `never` |
| <a id="type-parameter-f-12"></a> `F` | `never` |
| <a id="type-parameter-g-11"></a> `G` | `never` |
| <a id="type-parameter-h-10"></a> `H` | `never` |
| <a id="type-parameter-i-9"></a> `I` | `never` |
| <a id="type-parameter-j-8"></a> `J` | `never` |
| <a id="type-parameter-k-7"></a> `K` | `never` |
| <a id="type-parameter-l-6"></a> `L` | `never` |
| <a id="type-parameter-m-5"></a> `M` | `never` |
| <a id="type-parameter-n-4"></a> `N` | `never` |
| <a id="type-parameter-o-3"></a> `O` | `never` |
| <a id="type-parameter-p-2"></a> `P` | `never` |
| <a id="type-parameter-q-1"></a> `Q` | `never` |
| <a id="type-parameter-r"></a> `R` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |
| `ij` | (`_`) => `J` |
| `jk` | (`_`) => `K` |
| `kl` | (`_`) => `L` |
| `lm` | (`_`) => `M` |
| `mn` | (`_`) => `N` |
| `no` | (`_`) => `O` |
| `op` | (`_`) => `P` |
| `pq` | (`_`) => `Q` |
| `qr` | (`_`) => `R` |

###### Returns

`R`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi, 
   ij, 
   jk, 
   kl, 
   lm, 
   mn, 
   no, 
   op, 
   pq, 
   qr, 
   rs
): S;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:28

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-18"></a> `A` | - |
| <a id="type-parameter-b-17"></a> `B` | `never` |
| <a id="type-parameter-c-16"></a> `C` | `never` |
| <a id="type-parameter-d-15"></a> `D` | `never` |
| <a id="type-parameter-e-14"></a> `E` | `never` |
| <a id="type-parameter-f-13"></a> `F` | `never` |
| <a id="type-parameter-g-12"></a> `G` | `never` |
| <a id="type-parameter-h-11"></a> `H` | `never` |
| <a id="type-parameter-i-10"></a> `I` | `never` |
| <a id="type-parameter-j-9"></a> `J` | `never` |
| <a id="type-parameter-k-8"></a> `K` | `never` |
| <a id="type-parameter-l-7"></a> `L` | `never` |
| <a id="type-parameter-m-6"></a> `M` | `never` |
| <a id="type-parameter-n-5"></a> `N` | `never` |
| <a id="type-parameter-o-4"></a> `O` | `never` |
| <a id="type-parameter-p-3"></a> `P` | `never` |
| <a id="type-parameter-q-2"></a> `Q` | `never` |
| <a id="type-parameter-r-1"></a> `R` | `never` |
| <a id="type-parameter-s"></a> `S` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |
| `ij` | (`_`) => `J` |
| `jk` | (`_`) => `K` |
| `kl` | (`_`) => `L` |
| `lm` | (`_`) => `M` |
| `mn` | (`_`) => `N` |
| `no` | (`_`) => `O` |
| `op` | (`_`) => `P` |
| `pq` | (`_`) => `Q` |
| `qr` | (`_`) => `R` |
| `rs` | (`_`) => `S` |

###### Returns

`S`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi, 
   ij, 
   jk, 
   kl, 
   lm, 
   mn, 
   no, 
   op, 
   pq, 
   qr, 
   rs, 
   st
): T;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:29

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-19"></a> `A` | - |
| <a id="type-parameter-b-18"></a> `B` | `never` |
| <a id="type-parameter-c-17"></a> `C` | `never` |
| <a id="type-parameter-d-16"></a> `D` | `never` |
| <a id="type-parameter-e-15"></a> `E` | `never` |
| <a id="type-parameter-f-14"></a> `F` | `never` |
| <a id="type-parameter-g-13"></a> `G` | `never` |
| <a id="type-parameter-h-12"></a> `H` | `never` |
| <a id="type-parameter-i-11"></a> `I` | `never` |
| <a id="type-parameter-j-10"></a> `J` | `never` |
| <a id="type-parameter-k-9"></a> `K` | `never` |
| <a id="type-parameter-l-8"></a> `L` | `never` |
| <a id="type-parameter-m-7"></a> `M` | `never` |
| <a id="type-parameter-n-6"></a> `N` | `never` |
| <a id="type-parameter-o-5"></a> `O` | `never` |
| <a id="type-parameter-p-4"></a> `P` | `never` |
| <a id="type-parameter-q-3"></a> `Q` | `never` |
| <a id="type-parameter-r-2"></a> `R` | `never` |
| <a id="type-parameter-s-1"></a> `S` | `never` |
| <a id="type-parameter-t"></a> `T` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |
| `ij` | (`_`) => `J` |
| `jk` | (`_`) => `K` |
| `kl` | (`_`) => `L` |
| `lm` | (`_`) => `M` |
| `mn` | (`_`) => `N` |
| `no` | (`_`) => `O` |
| `op` | (`_`) => `P` |
| `pq` | (`_`) => `Q` |
| `qr` | (`_`) => `R` |
| `rs` | (`_`) => `S` |
| `st` | (`_`) => `T` |

###### Returns

`T`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi, 
   ij, 
   jk, 
   kl, 
   lm, 
   mn, 
   no, 
   op, 
   pq, 
   qr, 
   rs, 
   st, 
   tu
): U;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:30

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-20"></a> `A` | - |
| <a id="type-parameter-b-19"></a> `B` | `never` |
| <a id="type-parameter-c-18"></a> `C` | `never` |
| <a id="type-parameter-d-17"></a> `D` | `never` |
| <a id="type-parameter-e-16"></a> `E` | `never` |
| <a id="type-parameter-f-15"></a> `F` | `never` |
| <a id="type-parameter-g-14"></a> `G` | `never` |
| <a id="type-parameter-h-13"></a> `H` | `never` |
| <a id="type-parameter-i-12"></a> `I` | `never` |
| <a id="type-parameter-j-11"></a> `J` | `never` |
| <a id="type-parameter-k-10"></a> `K` | `never` |
| <a id="type-parameter-l-9"></a> `L` | `never` |
| <a id="type-parameter-m-8"></a> `M` | `never` |
| <a id="type-parameter-n-7"></a> `N` | `never` |
| <a id="type-parameter-o-6"></a> `O` | `never` |
| <a id="type-parameter-p-5"></a> `P` | `never` |
| <a id="type-parameter-q-4"></a> `Q` | `never` |
| <a id="type-parameter-r-3"></a> `R` | `never` |
| <a id="type-parameter-s-2"></a> `S` | `never` |
| <a id="type-parameter-t-1"></a> `T` | `never` |
| <a id="type-parameter-u"></a> `U` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |
| `ij` | (`_`) => `J` |
| `jk` | (`_`) => `K` |
| `kl` | (`_`) => `L` |
| `lm` | (`_`) => `M` |
| `mn` | (`_`) => `N` |
| `no` | (`_`) => `O` |
| `op` | (`_`) => `P` |
| `pq` | (`_`) => `Q` |
| `qr` | (`_`) => `R` |
| `rs` | (`_`) => `S` |
| `st` | (`_`) => `T` |
| `tu` | (`_`) => `U` |

###### Returns

`U`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

###### Call Signature

```ts
static pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U>(
   this, 
   ab, 
   bc, 
   cd, 
   de, 
   ef, 
   fg, 
   gh, 
   hi, 
   ij, 
   jk, 
   kl, 
   lm, 
   mn, 
   no, 
   op, 
   pq, 
   qr, 
   rs, 
   st, 
   tu
): U;
```

Defined in: node\_modules/effect/dist/dts/Pipeable.d.ts:31

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-a-21"></a> `A` | - |
| <a id="type-parameter-b-20"></a> `B` | `never` |
| <a id="type-parameter-c-19"></a> `C` | `never` |
| <a id="type-parameter-d-18"></a> `D` | `never` |
| <a id="type-parameter-e-17"></a> `E` | `never` |
| <a id="type-parameter-f-16"></a> `F` | `never` |
| <a id="type-parameter-g-15"></a> `G` | `never` |
| <a id="type-parameter-h-14"></a> `H` | `never` |
| <a id="type-parameter-i-13"></a> `I` | `never` |
| <a id="type-parameter-j-12"></a> `J` | `never` |
| <a id="type-parameter-k-11"></a> `K` | `never` |
| <a id="type-parameter-l-10"></a> `L` | `never` |
| <a id="type-parameter-m-9"></a> `M` | `never` |
| <a id="type-parameter-n-8"></a> `N` | `never` |
| <a id="type-parameter-o-7"></a> `O` | `never` |
| <a id="type-parameter-p-6"></a> `P` | `never` |
| <a id="type-parameter-q-5"></a> `Q` | `never` |
| <a id="type-parameter-r-4"></a> `R` | `never` |
| <a id="type-parameter-s-3"></a> `S` | `never` |
| <a id="type-parameter-t-2"></a> `T` | `never` |
| <a id="type-parameter-u-1"></a> `U` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |
| `cd` | (`_`) => `D` |
| `de` | (`_`) => `E` |
| `ef` | (`_`) => `F` |
| `fg` | (`_`) => `G` |
| `gh` | (`_`) => `H` |
| `hi` | (`_`) => `I` |
| `ij` | (`_`) => `J` |
| `jk` | (`_`) => `K` |
| `kl` | (`_`) => `L` |
| `lm` | (`_`) => `M` |
| `mn` | (`_`) => `N` |
| `no` | (`_`) => `O` |
| `op` | (`_`) => `P` |
| `pq` | (`_`) => `Q` |
| `qr` | (`_`) => `R` |
| `rs` | (`_`) => `S` |
| `st` | (`_`) => `T` |
| `tu` | (`_`) => `U` |

###### Returns

`U`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().pipe`

##### toJSON()

```ts
static toJSON(): unknown;
```

Defined in: node\_modules/effect/dist/dts/Inspectable.d.ts:21

###### Returns

`unknown`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().toJSON`

##### toString()

```ts
static toString(): string;
```

Defined in: node\_modules/effect/dist/dts/Inspectable.d.ts:20

###### Returns

`string`

###### Inherited from

`Context.Tag('compact-js-command/CompiledContractReflection')<CompiledContractReflection, CompiledContractReflection.Service>().toString`

## layers

### layer

```ts
const layer: (baseAssetFolderPath?) => Layer.Layer<CompiledContractReflection, PlatformError, FileSystem.FileSystem | Path.Path> = internal.layer;
```

Defined in: [compact-js-command/src/effect/CompiledContractReflection.ts:98](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/CompiledContractReflection.ts#L98)

A [CompiledContractReflection](#compiledcontractreflection) implementation that uses a TypeScript declaration file (*.d.ts) produced
by the Compact compiler, to reflect over an associated contract's types.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `baseAssetFolderPath?` | `string` | A base path to a folder containing the compiled contract assets. |

#### Returns

[`Layer.Layer`](https://effect.website/docs)\<[`CompiledContractReflection`](#compiledcontractreflection), `PlatformError`, `FileSystem.FileSystem` \| `Path.Path`\>

## model

- [CompiledContractReflection](namespaces/CompiledContractReflection.md)
