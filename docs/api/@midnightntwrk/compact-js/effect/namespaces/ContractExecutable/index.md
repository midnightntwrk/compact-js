[**@midnightntwrk/compact-js-sources**](../../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../../modules.md) / [@midnightntwrk/compact-js/effect](../../index.md) / ContractExecutable

# ContractExecutable

Contract execution for the era this build binds.

## Remarks

The bodies live in `internal/executable.ts`, which takes an era pair as arguments; this module is
that factory applied to the [Ledger](../Ledger.md) and [CompactRuntime](../CompactRuntime.md) facades — so it follows
each seam's `current.ts`, exactly as it did when it held the implementation itself. Consumers
see no difference: the type and function names, their parameters and their results are unchanged.

What changed is that this is no longer the *only* application. `internal/era/v8Executable.ts` and
`internal/era/v9Executable.ts` apply the same factory to a pinned era pair, which is what lets
`/v8/effect` and `/v9/effect` export an executable that genuinely belongs to the era its path
names rather than to whichever era the build bound (midnight-sdk#387/#388).

## constructors

### make

```ts
const make: <C, PS>(compiledContract) => ContractExecutable<Ledger, CompactRuntime, C, PS, ContractExecutionError, Context> = executable.make;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:130](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L130)

Takes a Compact compiled contract, and makes it executable.

Takes a Compact compiled contract, and makes it executable against this era pair.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-__typec"></a> `C` *extends* [`Contract`](../Contract/index.md#contract)\<`PS`, [`Witnesses`](../Contract/index.md#witnesses-1)\<`PS`\>\> |
| <a id="type-parameter-__typeps"></a> `PS` |

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `compiledContract` | [`CompiledContract`](../CompiledContract/index.md#compiledcontract)\<`C`, `PS`, `never`\> | A `CompiledContract`. |

#### Returns

[`ContractExecutable`](https://github.com/midnightntwrk/compact-js)\<[`Ledger`](../Ledger.md), [`CompactRuntime`](../CompactRuntime.md), `C`, `PS`, [`ContractExecutionError`](https://github.com/midnightntwrk/compact-js), [`Context`](https://github.com/midnightntwrk/compact-js)\>

A `ContractExecutable` for `compiledContract`.

#### Param

**compiledContract**

A [CompiledContract](../CompiledContract/index.md)

#### Returns

A [ContractExecutable](#contractexecutable) for `compiledContract`.

## combinators

### provide

```ts
const provide: {
  <LA, LE, LR>(layer): <C, PS, E, Rq>(self) => ContractExecutable<Ledger, CompactRuntime, C, PS, LE | E, LR | Exclude<Rq, LA>>;
  <C, PS, E, Rq, LA, LE, LR>(self, layer): ContractExecutable<Ledger, CompactRuntime, C, PS, E | LE, LR | Exclude<Rq, LA>>;
} = executable.provide;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:137](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L137)

Provides a layer to the executable contract.

#### Call Signature

```ts
<LA, LE, LR>(layer): <C, PS, E, Rq>(self) => ContractExecutable<Ledger, CompactRuntime, C, PS, LE | E, LR | Exclude<Rq, LA>>;
```

##### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-__typela"></a> `LA` |
| <a id="type-parameter-__typele"></a> `LE` |
| <a id="type-parameter-__typelr"></a> `LR` |

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `layer` | [`Layer`](https://effect.website/docs)\<`LA`, `LE`, `LR`\> |

##### Returns

\<`C`, `PS`, `E`, `Rq`\>(`self`) => [`ContractExecutable`](https://github.com/midnightntwrk/compact-js)\<[`Ledger`](../Ledger.md), [`CompactRuntime`](../CompactRuntime.md), `C`, `PS`, `LE` \| `E`, `LR` \| `Exclude`\<`Rq`, `LA`\>\>

#### Call Signature

```ts
<C, PS, E, Rq, LA, LE, LR>(self, layer): ContractExecutable<Ledger, CompactRuntime, C, PS, E | LE, LR | Exclude<Rq, LA>>;
```

##### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-__typec-1"></a> `C` *extends* [`Contract`](../Contract/index.md#contract)\<`PS`, [`Witnesses`](../Contract/index.md#witnesses-1)\<`PS`\>\> |
| <a id="type-parameter-__typeps-1"></a> `PS` |
| <a id="type-parameter-__typee"></a> `E` |
| <a id="type-parameter-__typerq"></a> `Rq` |
| <a id="type-parameter-__typela-1"></a> `LA` |
| <a id="type-parameter-__typele-1"></a> `LE` |
| <a id="type-parameter-__typelr-1"></a> `LR` |

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `self` | [`ContractExecutable`](https://github.com/midnightntwrk/compact-js)\<[`Ledger`](../Ledger.md), [`CompactRuntime`](../CompactRuntime.md), `C`, `PS`, `E`, `Rq`\> |
| `layer` | [`Layer`](https://effect.website/docs)\<`LA`, `LE`, `LR`\> |

##### Returns

[`ContractExecutable`](https://github.com/midnightntwrk/compact-js)\<[`Ledger`](../Ledger.md), [`CompactRuntime`](../CompactRuntime.md), `C`, `PS`, `E` \| `LE`, `LR` \| `Exclude`\<`Rq`, `LA`\>\>

## errors

### ContractExecutionError

```ts
type ContractExecutionError = Internal.ContractExecutionError;
```

Defined in: [compact-js/src/effect/ContractExecutable.ts:120](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L120)

An error occurred while executing a constructor, or a circuit, of an executable contract.

## model

### ContractExecutable

Defined in: [compact-js/src/effect/ContractExecutable.ts:49](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutable.ts#L49)

An executable form of a Compact compiled contract, bound to one era pair.

#### Extends

- [`ContractExecutable`](https://github.com/midnightntwrk/compact-js)\<[`BoundLedger`](https://github.com/midnightntwrk/compact-js), [`BoundRuntime`](https://github.com/midnightntwrk/compact-js), `C`, `PS`, `E`, `R`\>

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-c"></a> `C` *extends* [`Contract`](../Contract/index.md#contract)\<`PS`\> | - |
| <a id="type-parameter-ps"></a> `PS` | - |
| <a id="type-parameter-e"></a> `E` | `never` |
| <a id="type-parameter-r"></a> `R` | `never` |

#### Properties

##### compiledContract

```ts
readonly compiledContract: CompiledContract<C, PS>;
```

Defined in: [compact-js/src/effect/internal/executable.ts:422](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/executable.ts#L422)

###### Inherited from

`Internal.ContractExecutable.compiledContract`

##### era

```ts
readonly era: object;
```

Defined in: [compact-js/src/effect/internal/executable.ts:437](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/executable.ts#L437)

The era this executable executes against — the `era` descriptor of the ledger binding it was
built from.

###### cmaSignatureKindsDescription

```ts
readonly cmaSignatureKindsDescription: string;
```

###### defaultCmaSignatureKind

```ts
readonly defaultCmaSignatureKind: "schnorr" = 'schnorr';
```

###### ledger

```ts
readonly ledger: 9 = 9;
```

###### runtime

```ts
readonly runtime: "0.22" = '0.22';
```

###### supportsCmaSignatureKind

```ts
readonly supportsCmaSignatureKind: (kind) => boolean;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `kind` | `"schnorr"` \| `"ecdsa"` |

###### Returns

`boolean`

###### Remarks

An executable's era is fixed when [makeExecutable](https://github.com/midnightntwrk/compact-js) is applied, which happens at an
*import*: a consumer picks it by importing `/v8/effect` or `/v9/effect`. A host that selects an
era by some other route — `compact-js-command`'s `--ledger-era`, which chooses the era of the
intents and state files it builds — therefore has two era choices to reconcile, and no way to
see the second one without this. Comparing them turns a mismatch into a named failure at the
start of the command, instead of a WASM rejection several conversions later whose message names
neither era.

###### Inherited from

`Internal.ContractExecutable.era`

#### Methods

##### addOrReplaceContractOperation()

```ts
addOrReplaceContractOperation(
   provableCircuitId, 
   verifierKey, 
   contractContext
): Effect<MaintenanceResult<Ledger, CompactRuntime>, E, R>;
```

Defined in: [compact-js/src/effect/internal/executable.ts:472](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/executable.ts#L472)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `provableCircuitId` | [`ProvableCircuitId`](../Contract/index.md#provablecircuitid-1)\<`C`\> |
| `verifierKey` | [`VerifierKey`](../Contract/index.md#verifierkey-1) |
| `contractContext` | [`ContractContext`](https://github.com/midnightntwrk/compact-js)\<[`Ledger`](../Ledger.md), [`CompactRuntime`](../CompactRuntime.md)\> |

###### Returns

[`Effect`](https://effect.website/docs)\<[`MaintenanceResult`](https://github.com/midnightntwrk/compact-js)\<[`Ledger`](../Ledger.md), [`CompactRuntime`](../CompactRuntime.md)\>, `E`, `R`\>

###### Inherited from

`Internal.ContractExecutable.addOrReplaceContractOperation`

##### circuit()

```ts
circuit<K>(
   provableCircuitId, 
   circuitContext, 
   ...args
): Effect<CallResult<Ledger, CompactRuntime, C, PS, K>, E, R>;
```

Defined in: [compact-js/src/effect/internal/executable.ts:444](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/executable.ts#L444)

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-k"></a> `K` *extends* `string` & [`Brand`](https://effect.website/docs)\<`"ProvableCircuitId"`\> | [`ProvableCircuitId`](../Contract/index.md#provablecircuitid-1)\<`C`, [`ProvableCircuitId`](../Contract/namespaces/Contract.md#provablecircuitid)\<`C`\>\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `provableCircuitId` | `K` |
| `circuitContext` | [`CircuitContext`](https://github.com/midnightntwrk/compact-js)\<[`Ledger`](../Ledger.md), [`CompactRuntime`](../CompactRuntime.md), `PS`\> |
| ...`args` | [`CircuitParameters`](../Contract/namespaces/Contract.md#circuitparameters)\<`C`, `K`\> |

###### Returns

[`Effect`](https://effect.website/docs)\<[`CallResult`](https://github.com/midnightntwrk/compact-js)\<[`Ledger`](../Ledger.md), [`CompactRuntime`](../CompactRuntime.md), `C`, `PS`, `K`\>, `E`, `R`\>

###### Inherited from

`Internal.ContractExecutable.circuit`

##### circuitId()

```ts
circuitId<K>(id): ProvableCircuitId<C, K>;
```

Defined in: [compact-js/src/effect/internal/executable.ts:458](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/executable.ts#L458)

Brands one of this contract's circuit ids, narrowed to the circuit it names.

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-k-1"></a> `K` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `id` | `K` |

###### Returns

[`ProvableCircuitId`](../Contract/index.md#provablecircuitid-1)\<`C`, `K`\>

###### Remarks

The narrowing route that infers: `C` comes from the executable and `K` from the literal, so
neither is written. [circuit](https://github.com/midnightntwrk/compact-js) then checks the arguments against that one circuit rather
than against the union over every circuit, which is all a widely-branded id can support.

###### Inherited from

`Internal.ContractExecutable.circuitId`

##### getProvableCircuitIds()

```ts
getProvableCircuitIds(): ProvableCircuitId<C, ProvableCircuitId<C>>[];
```

Defined in: [compact-js/src/effect/internal/executable.ts:460](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/executable.ts#L460)

###### Returns

[`ProvableCircuitId`](../Contract/index.md#provablecircuitid-1)\<`C`, [`ProvableCircuitId`](../Contract/namespaces/Contract.md#provablecircuitid)\<`C`\>\>[]

###### Inherited from

`Internal.ContractExecutable.getProvableCircuitIds`

##### initialize()

```ts
initialize(initialPrivateState, ...args): Effect<DeployResult<Ledger, CompactRuntime, PS>, E, R>;
```

Defined in: [compact-js/src/effect/internal/executable.ts:439](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/executable.ts#L439)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `initialPrivateState` | `PS` |
| ...`args` | [`InitializeParameters`](../Contract/namespaces/Contract.md#initializeparameters)\<`C`\> |

###### Returns

[`Effect`](https://effect.website/docs)\<[`DeployResult`](https://github.com/midnightntwrk/compact-js)\<[`Ledger`](../Ledger.md), [`CompactRuntime`](../CompactRuntime.md), `PS`\>, `E`, `R`\>

###### Inherited from

`Internal.ContractExecutable.initialize`

##### pipe()

###### Call Signature

```ts
pipe<A>(this): A;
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B>(this, ab): B;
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C>(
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
| <a id="type-parameter-c-1"></a> `C` | `never` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `this` | `A` |
| `ab` | (`_`) => `B` |
| `bc` | (`_`) => `C` |

###### Returns

`C`

###### Inherited from

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D>(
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
| <a id="type-parameter-c-2"></a> `C` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E>(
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
| <a id="type-parameter-c-3"></a> `C` | `never` |
| <a id="type-parameter-d-1"></a> `D` | `never` |
| <a id="type-parameter-e-1"></a> `E` | `never` |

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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F>(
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
| <a id="type-parameter-c-4"></a> `C` | `never` |
| <a id="type-parameter-d-2"></a> `D` | `never` |
| <a id="type-parameter-e-2"></a> `E` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G>(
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
| <a id="type-parameter-c-5"></a> `C` | `never` |
| <a id="type-parameter-d-3"></a> `D` | `never` |
| <a id="type-parameter-e-3"></a> `E` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H>(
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
| <a id="type-parameter-c-6"></a> `C` | `never` |
| <a id="type-parameter-d-4"></a> `D` | `never` |
| <a id="type-parameter-e-4"></a> `E` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I>(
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
| <a id="type-parameter-c-7"></a> `C` | `never` |
| <a id="type-parameter-d-5"></a> `D` | `never` |
| <a id="type-parameter-e-5"></a> `E` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I, J>(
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
| <a id="type-parameter-c-8"></a> `C` | `never` |
| <a id="type-parameter-d-6"></a> `D` | `never` |
| <a id="type-parameter-e-6"></a> `E` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I, J, K>(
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
| <a id="type-parameter-c-9"></a> `C` | `never` |
| <a id="type-parameter-d-7"></a> `D` | `never` |
| <a id="type-parameter-e-7"></a> `E` | `never` |
| <a id="type-parameter-f-5"></a> `F` | `never` |
| <a id="type-parameter-g-4"></a> `G` | `never` |
| <a id="type-parameter-h-3"></a> `H` | `never` |
| <a id="type-parameter-i-2"></a> `I` | `never` |
| <a id="type-parameter-j-1"></a> `J` | `never` |
| <a id="type-parameter-k-2"></a> `K` | `never` |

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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I, J, K, L>(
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
| <a id="type-parameter-c-10"></a> `C` | `never` |
| <a id="type-parameter-d-8"></a> `D` | `never` |
| <a id="type-parameter-e-8"></a> `E` | `never` |
| <a id="type-parameter-f-6"></a> `F` | `never` |
| <a id="type-parameter-g-5"></a> `G` | `never` |
| <a id="type-parameter-h-4"></a> `H` | `never` |
| <a id="type-parameter-i-3"></a> `I` | `never` |
| <a id="type-parameter-j-2"></a> `J` | `never` |
| <a id="type-parameter-k-3"></a> `K` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I, J, K, L, M>(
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
| <a id="type-parameter-c-11"></a> `C` | `never` |
| <a id="type-parameter-d-9"></a> `D` | `never` |
| <a id="type-parameter-e-9"></a> `E` | `never` |
| <a id="type-parameter-f-7"></a> `F` | `never` |
| <a id="type-parameter-g-6"></a> `G` | `never` |
| <a id="type-parameter-h-5"></a> `H` | `never` |
| <a id="type-parameter-i-4"></a> `I` | `never` |
| <a id="type-parameter-j-3"></a> `J` | `never` |
| <a id="type-parameter-k-4"></a> `K` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N>(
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
| <a id="type-parameter-c-12"></a> `C` | `never` |
| <a id="type-parameter-d-10"></a> `D` | `never` |
| <a id="type-parameter-e-10"></a> `E` | `never` |
| <a id="type-parameter-f-8"></a> `F` | `never` |
| <a id="type-parameter-g-7"></a> `G` | `never` |
| <a id="type-parameter-h-6"></a> `H` | `never` |
| <a id="type-parameter-i-5"></a> `I` | `never` |
| <a id="type-parameter-j-4"></a> `J` | `never` |
| <a id="type-parameter-k-5"></a> `K` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O>(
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
| <a id="type-parameter-c-13"></a> `C` | `never` |
| <a id="type-parameter-d-11"></a> `D` | `never` |
| <a id="type-parameter-e-11"></a> `E` | `never` |
| <a id="type-parameter-f-9"></a> `F` | `never` |
| <a id="type-parameter-g-8"></a> `G` | `never` |
| <a id="type-parameter-h-7"></a> `H` | `never` |
| <a id="type-parameter-i-6"></a> `I` | `never` |
| <a id="type-parameter-j-5"></a> `J` | `never` |
| <a id="type-parameter-k-6"></a> `K` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P>(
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
| <a id="type-parameter-c-14"></a> `C` | `never` |
| <a id="type-parameter-d-12"></a> `D` | `never` |
| <a id="type-parameter-e-12"></a> `E` | `never` |
| <a id="type-parameter-f-10"></a> `F` | `never` |
| <a id="type-parameter-g-9"></a> `G` | `never` |
| <a id="type-parameter-h-8"></a> `H` | `never` |
| <a id="type-parameter-i-7"></a> `I` | `never` |
| <a id="type-parameter-j-6"></a> `J` | `never` |
| <a id="type-parameter-k-7"></a> `K` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q>(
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
| <a id="type-parameter-c-15"></a> `C` | `never` |
| <a id="type-parameter-d-13"></a> `D` | `never` |
| <a id="type-parameter-e-13"></a> `E` | `never` |
| <a id="type-parameter-f-11"></a> `F` | `never` |
| <a id="type-parameter-g-10"></a> `G` | `never` |
| <a id="type-parameter-h-9"></a> `H` | `never` |
| <a id="type-parameter-i-8"></a> `I` | `never` |
| <a id="type-parameter-j-7"></a> `J` | `never` |
| <a id="type-parameter-k-8"></a> `K` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R>(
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
| <a id="type-parameter-c-16"></a> `C` | `never` |
| <a id="type-parameter-d-14"></a> `D` | `never` |
| <a id="type-parameter-e-14"></a> `E` | `never` |
| <a id="type-parameter-f-12"></a> `F` | `never` |
| <a id="type-parameter-g-11"></a> `G` | `never` |
| <a id="type-parameter-h-10"></a> `H` | `never` |
| <a id="type-parameter-i-9"></a> `I` | `never` |
| <a id="type-parameter-j-8"></a> `J` | `never` |
| <a id="type-parameter-k-9"></a> `K` | `never` |
| <a id="type-parameter-l-6"></a> `L` | `never` |
| <a id="type-parameter-m-5"></a> `M` | `never` |
| <a id="type-parameter-n-4"></a> `N` | `never` |
| <a id="type-parameter-o-3"></a> `O` | `never` |
| <a id="type-parameter-p-2"></a> `P` | `never` |
| <a id="type-parameter-q-1"></a> `Q` | `never` |
| <a id="type-parameter-r-1"></a> `R` | `never` |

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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S>(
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
| <a id="type-parameter-c-17"></a> `C` | `never` |
| <a id="type-parameter-d-15"></a> `D` | `never` |
| <a id="type-parameter-e-15"></a> `E` | `never` |
| <a id="type-parameter-f-13"></a> `F` | `never` |
| <a id="type-parameter-g-12"></a> `G` | `never` |
| <a id="type-parameter-h-11"></a> `H` | `never` |
| <a id="type-parameter-i-10"></a> `I` | `never` |
| <a id="type-parameter-j-9"></a> `J` | `never` |
| <a id="type-parameter-k-10"></a> `K` | `never` |
| <a id="type-parameter-l-7"></a> `L` | `never` |
| <a id="type-parameter-m-6"></a> `M` | `never` |
| <a id="type-parameter-n-5"></a> `N` | `never` |
| <a id="type-parameter-o-4"></a> `O` | `never` |
| <a id="type-parameter-p-3"></a> `P` | `never` |
| <a id="type-parameter-q-2"></a> `Q` | `never` |
| <a id="type-parameter-r-2"></a> `R` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T>(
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
| <a id="type-parameter-c-18"></a> `C` | `never` |
| <a id="type-parameter-d-16"></a> `D` | `never` |
| <a id="type-parameter-e-16"></a> `E` | `never` |
| <a id="type-parameter-f-14"></a> `F` | `never` |
| <a id="type-parameter-g-13"></a> `G` | `never` |
| <a id="type-parameter-h-12"></a> `H` | `never` |
| <a id="type-parameter-i-11"></a> `I` | `never` |
| <a id="type-parameter-j-10"></a> `J` | `never` |
| <a id="type-parameter-k-11"></a> `K` | `never` |
| <a id="type-parameter-l-8"></a> `L` | `never` |
| <a id="type-parameter-m-7"></a> `M` | `never` |
| <a id="type-parameter-n-6"></a> `N` | `never` |
| <a id="type-parameter-o-5"></a> `O` | `never` |
| <a id="type-parameter-p-4"></a> `P` | `never` |
| <a id="type-parameter-q-3"></a> `Q` | `never` |
| <a id="type-parameter-r-3"></a> `R` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U>(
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
| <a id="type-parameter-c-19"></a> `C` | `never` |
| <a id="type-parameter-d-17"></a> `D` | `never` |
| <a id="type-parameter-e-17"></a> `E` | `never` |
| <a id="type-parameter-f-15"></a> `F` | `never` |
| <a id="type-parameter-g-14"></a> `G` | `never` |
| <a id="type-parameter-h-13"></a> `H` | `never` |
| <a id="type-parameter-i-12"></a> `I` | `never` |
| <a id="type-parameter-j-11"></a> `J` | `never` |
| <a id="type-parameter-k-12"></a> `K` | `never` |
| <a id="type-parameter-l-9"></a> `L` | `never` |
| <a id="type-parameter-m-8"></a> `M` | `never` |
| <a id="type-parameter-n-7"></a> `N` | `never` |
| <a id="type-parameter-o-6"></a> `O` | `never` |
| <a id="type-parameter-p-5"></a> `P` | `never` |
| <a id="type-parameter-q-4"></a> `Q` | `never` |
| <a id="type-parameter-r-4"></a> `R` | `never` |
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

`Internal.ContractExecutable.pipe`

###### Call Signature

```ts
pipe<A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U>(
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
| <a id="type-parameter-c-20"></a> `C` | `never` |
| <a id="type-parameter-d-18"></a> `D` | `never` |
| <a id="type-parameter-e-18"></a> `E` | `never` |
| <a id="type-parameter-f-16"></a> `F` | `never` |
| <a id="type-parameter-g-15"></a> `G` | `never` |
| <a id="type-parameter-h-14"></a> `H` | `never` |
| <a id="type-parameter-i-13"></a> `I` | `never` |
| <a id="type-parameter-j-12"></a> `J` | `never` |
| <a id="type-parameter-k-13"></a> `K` | `never` |
| <a id="type-parameter-l-10"></a> `L` | `never` |
| <a id="type-parameter-m-9"></a> `M` | `never` |
| <a id="type-parameter-n-8"></a> `N` | `never` |
| <a id="type-parameter-o-7"></a> `O` | `never` |
| <a id="type-parameter-p-6"></a> `P` | `never` |
| <a id="type-parameter-q-5"></a> `Q` | `never` |
| <a id="type-parameter-r-5"></a> `R` | `never` |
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

`Internal.ContractExecutable.pipe`

##### removeContractOperation()

```ts
removeContractOperation(provableCircuitId, contractContext): Effect<MaintenanceResult<Ledger, CompactRuntime>, E, R>;
```

Defined in: [compact-js/src/effect/internal/executable.ts:467](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/executable.ts#L467)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `provableCircuitId` | [`ProvableCircuitId`](../Contract/index.md#provablecircuitid-1)\<`C`\> |
| `contractContext` | [`ContractContext`](https://github.com/midnightntwrk/compact-js)\<[`Ledger`](../Ledger.md), [`CompactRuntime`](../CompactRuntime.md)\> |

###### Returns

[`Effect`](https://effect.website/docs)\<[`MaintenanceResult`](https://github.com/midnightntwrk/compact-js)\<[`Ledger`](../Ledger.md), [`CompactRuntime`](../CompactRuntime.md)\>, `E`, `R`\>

###### Inherited from

`Internal.ContractExecutable.removeContractOperation`

##### replaceContractMaintenanceAuthority()

```ts
replaceContractMaintenanceAuthority(newSigningKey, contractContext): Effect<MaintenanceResult<Ledger, CompactRuntime>, E, R>;
```

Defined in: [compact-js/src/effect/internal/executable.ts:462](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/executable.ts#L462)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `newSigningKey` | [`Option`](https://effect.website/docs)\<[`SigningKey`](https://github.com/midnightntwrk/platform-js)\> |
| `contractContext` | [`ContractContext`](https://github.com/midnightntwrk/compact-js)\<[`Ledger`](../Ledger.md), [`CompactRuntime`](../CompactRuntime.md)\> |

###### Returns

[`Effect`](https://effect.website/docs)\<[`MaintenanceResult`](https://github.com/midnightntwrk/compact-js)\<[`Ledger`](../Ledger.md), [`CompactRuntime`](../CompactRuntime.md)\>, `E`, `R`\>

###### Inherited from

`Internal.ContractExecutable.replaceContractMaintenanceAuthority`
