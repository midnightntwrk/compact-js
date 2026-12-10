[**@midnightntwrk/compact-js-sources**](../../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../../modules.md) / [@midnightntwrk/compact-js/effect](../../index.md) / ContractEventStore

# ContractEventStore

The **ledger 9 and later** half of the `/effect` surface: contract events.

## Remarks

Kept separate from `eraNeutralSurface.ts` because contract events are era-impossible below
ledger 9, not merely unimplemented there:

- compact-runtime 0.16 has no `LogEvent` type and accumulates nothing on its circuit context,
  so there is no value for these modules to be built on.
- The VM-level `log` gather op *does* exist under onchain-runtime-v3, but its payload is a bare
  `EncodedStateValue`, against onchain-runtime-v4's `{ version, eventType, data }`, and it
  carries no emitting-contract address. Events on ledger 8 would have to be rebuilt against a
  different payload, not bound — so these types could not describe them even if a value existed.

The gate is **the omission itself**: an era entry that cannot support events does not compose
this module, which is what #388 means by a member being absent rather than runtime-failing.

It is *not* structural, and an earlier version of this note claimed otherwise — that "every
module re-exported here reaches `LogEvent` through the compact-runtime seam, so composing this
barrel on an era whose runtime line lacks it fails the build". Composing it on `/v8/effect`
compiles cleanly; that was verified rather than assumed. Three of the four modules name no
runtime type at all, and the fourth (`ContractLog`) reached the *bound* facade rather than a
binding argument — so on an older era the barrel would have compiled and handed back the wrong
era's events, which is the opposite of a gate.

`CallTreeRuntimeBinding` (`internal/runtime/binding.ts`) is the type-level gate that backs the
omission up: `internal/runtime/conformance.ts` asserts 0.22 satisfies it and **0.16 does not**, so
a line that cannot accumulate events cannot claim it.

These modules are era-free in their own right. `ContractLog` used to take `LogEvent` from the
bound facade — which would have made an era-pinned entry's decoder follow `current.ts` — and now
reads the structural minimum it decodes, recovering the caller's own event type by inference. So
composing this barrel on a later era is correct by construction rather than by coincidence.

Internal by design, for the same reasons as its era-neutral sibling — and, like it, without an
internal-marker JSDoc tag, which `stripInternal` would apply to the first export below (see
`eraFreeSurface.ts`).

## services

### ContractEventStore

Defined in: [compact-js/src/effect/ContractEventStore.ts:100](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L100)

Provides an in-process store, query surface, and subscription feed for contract log events.

#### Extends

- [`TagClassShape`](https://effect.website/docs)\<`"compact-js/ContractEventStore"`, [`Service`](namespaces/ContractEventStore.md#service), `this`\>

#### Constructors

##### Constructor

```ts
new ContractEventStore(_): ContractEventStore;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:109

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `_` | `never` |

###### Returns

[`ContractEventStore`](#contracteventstore)

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().constructor`

#### Properties

##### \_op

```ts
readonly static _op: "Tag";
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:33

###### Inherited from

[`ZKConfiguration`](../ZKConfiguration/index.md#zkconfiguration).[`_op`](../ZKConfiguration/index.md#_op)

##### \[ChannelTypeId\]

```ts
readonly static [ChannelTypeId]: VarianceStruct<never, unknown, never, unknown, Service, unknown, ContractEventStore>;
```

Defined in: node\_modules/effect/dist/dts/Channel.d.ts:108

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().[ChannelTypeId]`

##### \[EffectTypeId\]

```ts
readonly static [EffectTypeId]: VarianceStruct<Service, never, ContractEventStore>;
```

Defined in: node\_modules/effect/dist/dts/Effect.d.ts:195

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().[EffectTypeId]`

##### \[ignoreSymbol\]?

```ts
static [ignoreSymbol]?: TagUnifyIgnore;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:46

###### Inherited from

[`ZKConfiguration`](../ZKConfiguration/index.md#zkconfiguration).[`[ignoreSymbol]`](../ZKConfiguration/index.md#ignoresymbol)

##### \[SinkTypeId\]

```ts
readonly static [SinkTypeId]: VarianceStruct<Service, unknown, never, never, ContractEventStore>;
```

Defined in: node\_modules/effect/dist/dts/Sink.d.ts:82

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().[SinkTypeId]`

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
readonly _R: Covariant<ContractEventStore>;
```

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().[STMTypeId]`

##### \[StreamTypeId\]

```ts
readonly static [StreamTypeId]: VarianceStruct<Service, never, ContractEventStore>;
```

Defined in: node\_modules/effect/dist/dts/Stream.d.ts:111

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().[StreamTypeId]`

##### \[TagTypeId\]

```ts
readonly static [TagTypeId]: object;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:36

###### \_Identifier

```ts
readonly _Identifier: Invariant<ContractEventStore>;
```

###### \_Service

```ts
readonly _Service: Invariant<Service>;
```

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().[TagTypeId]`

##### \[TagTypeId\]

```ts
readonly [TagTypeId]: typeof TagTypeId;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:100

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().[TagTypeId]`

##### \[typeSymbol\]?

```ts
static [typeSymbol]?: unknown;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:44

###### Inherited from

[`ZKConfiguration`](../ZKConfiguration/index.md#zkconfiguration).[`[typeSymbol]`](../ZKConfiguration/index.md#typesymbol)

##### \[unifySymbol\]?

```ts
static [unifySymbol]?: TagUnify<TagClass<ContractEventStore, "compact-js/ContractEventStore", Service>>;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:45

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().[unifySymbol]`

##### Id

```ts
Id: "compact-js/ContractEventStore";
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:99

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().Id`

##### Identifier

```ts
readonly static Identifier: ContractEventStore;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:35

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().Identifier`

##### key

```ts
readonly static key: "compact-js/ContractEventStore";
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:110

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().key`

##### Service

```ts
readonly static Service: Service;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:34

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().Service`

##### stack?

```ts
readonly static stack?: string;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:42

###### Inherited from

[`ZKConfiguration`](../ZKConfiguration/index.md#zkconfiguration).[`stack`](../ZKConfiguration/index.md#stack)

##### Type

```ts
readonly Type: Service;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:101

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().Type`

#### Methods

##### \[iterator\]()

```ts
static [iterator](): EffectGenerator<Tag<ContractEventStore, Service>>;
```

Defined in: node\_modules/effect/dist/dts/Effect.d.ts:137

###### Returns

[`EffectGenerator`](https://effect.website/docs)\<[`Tag`](https://effect.website/docs)\<[`ContractEventStore`](#contracteventstore), [`Service`](namespaces/ContractEventStore.md#service)\>\>

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().[iterator]`

##### \[NodeInspectSymbol\]()

```ts
static [NodeInspectSymbol](): unknown;
```

Defined in: node\_modules/effect/dist/dts/Inspectable.d.ts:22

###### Returns

`unknown`

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().[NodeInspectSymbol]`

##### context()

```ts
static context(self): Context<ContractEventStore>;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:41

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `self` | [`Service`](namespaces/ContractEventStore.md#service) |

###### Returns

[`Context`](https://effect.website/docs)\<[`ContractEventStore`](#contracteventstore)\>

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().context`

##### of()

```ts
static of(self): Service;
```

Defined in: node\_modules/effect/dist/dts/Context.d.ts:40

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `self` | [`Service`](namespaces/ContractEventStore.md#service) |

###### Returns

[`Service`](namespaces/ContractEventStore.md#service)

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().of`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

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

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().pipe`

##### toJSON()

```ts
static toJSON(): unknown;
```

Defined in: node\_modules/effect/dist/dts/Inspectable.d.ts:21

###### Returns

`unknown`

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().toJSON`

##### toString()

```ts
static toString(): string;
```

Defined in: node\_modules/effect/dist/dts/Inspectable.d.ts:20

###### Returns

`string`

###### Inherited from

`Context.Tag('compact-js/ContractEventStore')<ContractEventStore, ContractEventStore.Service>().toString`

## layers

### layer

```ts
const layer: Layer.Layer<ContractEventStore>;
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:344](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L344)

An in-memory [ContractEventStore](#contracteventstore) layer with the default live-feed capacity
([DEFAULT\_CAPACITY](#default_capacity)). See [makeLayer](#makelayer) to configure the capacity.

***

### makeLayer()

```ts
function makeLayer(capacity?): Layer<ContractEventStore>;
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:277](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L277)

Builds an in-memory [ContractEventStore](#contracteventstore) layer backed by a `Ref` (full history) and a
**sliding** `PubSub` (live feed). Events accumulate for the lifetime of the provided scope; ids
are monotonic starting at `1`.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `capacity?` | `number` | `DEFAULT_CAPACITY` | The live-feed buffer size; once more than this many events are buffered for a subscriber, the oldest are dropped for that subscriber. Defaults to [DEFAULT\_CAPACITY](#default_capacity). |

#### Returns

[`Layer`](https://effect.website/docs)\<[`ContractEventStore`](#contracteventstore)\>

#### Remarks

The live feed uses a **sliding** buffer rather than a back-pressuring one, and this is a
deliberate liveness choice: `append` publishes to the feed while holding the append lock, so a
back-pressuring buffer would let a single slow or non-draining subscriber fill the buffer, wedge
the suspended publish under the lock, and block **every** subsequent append — including those
driven by circuit execution — indefinitely. A sliding buffer never suspends the publisher, so
appends can never be wedged by a stalled consumer. The trade-off is that a subscriber that cannot
keep up loses the **oldest** un-consumed live events once more than `capacity` accumulate (a gap
in its live tail). Because the full history is always retained in the backing `Ref`, such a
subscriber can recover any missed events by re-`query`-ing or resubscribing with a `fromId`
cursor.

## guards

### matches()

```ts
function matches(event, filter?): boolean;
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:231](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L231)

Determine whether a stored event satisfies every present criterion of a filter.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `event` | [`StoredEvent`](#storedevent) |
| `filter?` | [`ContractEventFilter`](#contracteventfilter) |

#### Returns

`boolean`

## model

### ContractEventFilter

Defined in: [compact-js/src/effect/ContractEventStore.ts:84](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L84)

A filter over accumulated events, aligned with the MIP-0002 `ContractEventFilter` shape. All
present criteria must match (logical AND). Events whose type indexes nothing (e.g. `misc`,
lifecycle) and degraded events never match a [FieldPrefixFilter](#fieldprefixfilter).

#### Properties

##### contractAddress?

```ts
readonly contractAddress?: ContractAddress;
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:86](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L86)

Restrict to events emitted by this contract.

##### eventType?

```ts
readonly eventType?: 
  | "shielded-spend"
  | "shielded-receive"
  | "shielded-mint"
  | "shielded-burn"
  | "unshielded-spend"
  | "unshielded-receive"
  | "unshielded-mint"
  | "unshielded-burn"
  | "paused"
  | "unpaused"
  | "misc";
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:88](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L88)

Restrict to a single event type.

##### fieldPrefixes?

```ts
readonly fieldPrefixes?: readonly FieldPrefixFilter[];
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:90](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L90)

Restrict to events whose indexed fields match every given prefix.

##### fromId?

```ts
readonly fromId?: bigint;
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:92](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L92)

Resume cursor — include only events with `id >= fromId`.

***

### DEFAULT\_CAPACITY

```ts
const DEFAULT_CAPACITY: 1024 = 1024;
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:253](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L253)

Default `PubSub` capacity for the live subscription feed.

***

### FieldPrefixFilter

Defined in: [compact-js/src/effect/ContractEventStore.ts:63](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L63)

Matches a single indexed field's byte value against a hex `prefix`. When `fieldName` is omitted,
the prefix matches if **any** of the event's indexed fields starts with it.

#### Properties

##### fieldName?

```ts
readonly fieldName?: string;
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:64](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L64)

##### prefix

```ts
readonly prefix: string;
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:74](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L74)

A hex string (with or without a leading `0x`), matched case-insensitively as a prefix of the
field's bytes. Matching is nibble-granular: use an **even-length** prefix for byte-accurate
matching (e.g. `'07'` matches only the byte `0x07`), since an odd-length prefix such as `'7'`
matches any field whose first byte is `0x70`–`0x7f`. An empty prefix matches any present field.
A prefix that is not valid hex fails the `query`/`subscribe` with a
[MalformedHexPrefixError.MalformedHexPrefixError](../MalformedHexPrefixError.md#malformedhexprefixerror) rather than silently matching nothing.

***

### StoredEvent

```ts
type StoredEvent = ContractEvent & object;
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:55](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L55)

A [ContractLog.ContractEvent](../ContractLog.md#contractevent) accumulated in a [ContractEventStore](#contracteventstore), tagged with the
monotonic `id` assigned on append (mirroring the indexer's `BIGSERIAL` cursor). The emitting
contract's `address` is carried on the event itself.

#### Type Declaration

##### id

```ts
readonly id: bigint;
```
