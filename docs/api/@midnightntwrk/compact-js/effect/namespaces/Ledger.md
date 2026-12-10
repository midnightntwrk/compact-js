[**@midnightntwrk/compact-js-sources**](../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../modules.md) / [@midnightntwrk/compact-js/effect](../index.md) / Ledger

# Ledger

## constructors

### contractOperationVersionOf()

```ts
function contractOperationVersionOf(verifierKey): ContractOperationVersion | undefined;
```

Defined in: [compact-js/src/effect/internal/ledger/v9.ts:211](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/ledger/v9.ts#L211)

The [ContractOperationVersion](#contractoperationversion) a key read off a `ContractOperation` is held at, or
`undefined` if no version this era holds accepts it — what a removal must name, since naming
every version the era can hold fails the whole maintenance update on chain
(midnightntwrk/compact-js#111). Resolved by wrapping because `verifierKey` exposes the latest
key but not its version, and only the ledger enforces the tag-to-version mapping.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `verifierKey` | `Uint8Array` |

#### Returns

[`ContractOperationVersion`](#contractoperationversion) \| `undefined`

***

### contractOperationVersions()

```ts
function contractOperationVersions(): readonly ContractOperationVersion[];
```

Defined in: [compact-js/src/effect/internal/ledger/v9.ts:199](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/ledger/v9.ts#L199)

Every [ContractOperationVersion](#contractoperationversion) this era can hold a key at, ascending. Built per call:
these are WASM objects, and importing an era entry must not compile WASM.

#### Returns

readonly [`ContractOperationVersion`](#contractoperationversion)[]

***

### makeContractOperationVersion()

```ts
function makeContractOperationVersion(): ContractOperationVersion;
```

Defined in: [compact-js/src/effect/internal/ledger/v9.ts:181](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/ledger/v9.ts#L181)

Creates the [ContractOperationVersion](#contractoperationversion) for this era. The version literal lives here so it
cannot leak into era-neutral code.

#### Returns

[`ContractOperationVersion`](#contractoperationversion)

***

### makeSigningKey()

```ts
function makeSigningKey(signingKey): SigningKey;
```

Defined in: [compact-js/src/effect/internal/ledger/v9.ts:231](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/ledger/v9.ts#L231)

Adapts a platform-js signing key to ledger 9's `SigningKey`.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `signingKey` | [`SigningKey`](https://github.com/midnightntwrk/platform-js) |

#### Returns

[`SigningKey`](#signingkey)

#### Remarks

Ledger 9 keys are tagged (`{ tag, value }`) and, as of platform-js@3.0.0, structurally identical
to platform-js's — so this is a field copy rather than a conversion. It is still the binding's
job: ledger 8 represents the same key as a bare hex string, so an era-neutral facade cannot know
the shape. The caller-supplied `tag` is preserved so an ECDSA-tagged key is never silently
treated as Schnorr.

Scheme admissibility is *not* checked here — that is era-neutral policy and stays in
`Ledger.fromPlatformSigningKey`, which consults [era](#era)'s allowlist before calling this.

***

### makeVersionedVerifierKey()

```ts
function makeVersionedVerifierKey(verifierKey): ContractOperationVersionedVerifierKey;
```

Defined in: [compact-js/src/effect/internal/ledger/v9.ts:190](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/ledger/v9.ts#L190)

Creates a [ContractOperationVersionedVerifierKey](#contractoperationversionedverifierkey) for `verifierKey` at this era's
operation version.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `verifierKey` | `Uint8Array` |

#### Returns

[`ContractOperationVersionedVerifierKey`](#contractoperationversionedverifierkey)

## conversions

### contractStateFromBytes

```ts
const contractStateFromBytes: (bytes) => Effect<ContractState, ContractRuntimeError> = conversions.contractStateFromBytes;
```

Defined in: [compact-js/src/effect/Ledger.ts:94](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L94)

Deserializes ledger-serialized bytes into this era's ledger `ContractState`.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `bytes` | `Uint8Array` |

#### Returns

[`Effect`](https://effect.website/docs)\<[`ContractState`](#contractstate), [`ContractRuntimeError`](ContractRuntimeError.md#contractruntimeerror)\>

***

### fromPlatformSigningKey

```ts
const fromPlatformSigningKey: (signingKey, contractState?) => Either<SigningKey, ContractConfigurationError> = conversions.fromPlatformSigningKey;
```

Defined in: [compact-js/src/effect/Ledger.ts:132](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L132)

Adapts a platform-js signing key to this era's ledger `SigningKey`, failing when the signature
scheme is not supported by the era's CMA path.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `signingKey` | [`SigningKey`](https://github.com/midnightntwrk/platform-js) |
| `contractState?` | [`ContractState`](CompactRuntime.md#contractstate) |

#### Returns

[`Either`](https://effect.website/docs)\<[`SigningKey`](#signingkey), [`ContractConfigurationError`](ContractConfigurationError.md#contractconfigurationerror)\>

***

### fromRuntimeContractState

```ts
const fromRuntimeContractState: (contractState) => Effect<ContractState, ContractRuntimeError> = conversions.fromRuntimeContractState;
```

Defined in: [compact-js/src/effect/Ledger.ts:80](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L80)

Converts a runtime `ContractState` to this era's ledger `ContractState`.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `contractState` | [`ContractState`](CompactRuntime.md#contractstate) |

#### Returns

[`Effect`](https://effect.website/docs)\<[`ContractState`](#contractstate), [`ContractRuntimeError`](ContractRuntimeError.md#contractruntimeerror)\>

***

### fromRuntimeMaintenanceAuthority

```ts
const fromRuntimeMaintenanceAuthority: (authority) => Effect<ContractMaintenanceAuthority, ContractRuntimeError> = conversions.fromRuntimeMaintenanceAuthority;
```

Defined in: [compact-js/src/effect/Ledger.ts:108](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L108)

Converts a runtime `ContractMaintenanceAuthority` to this era's ledger one.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `authority` | [`ContractMaintenanceAuthority`](CompactRuntime.md#contractmaintenanceauthority) |

#### Returns

[`Effect`](https://effect.website/docs)\<[`ContractMaintenanceAuthority`](#contractmaintenanceauthority), [`ContractRuntimeError`](ContractRuntimeError.md#contractruntimeerror)\>

***

### fromRuntimeQueryContext

```ts
const fromRuntimeQueryContext: (queryContext) => Effect<QueryContext, ContractRuntimeError> = conversions.fromRuntimeQueryContext;
```

Defined in: [compact-js/src/effect/Ledger.ts:124](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L124)

Converts a runtime `QueryContext` to this era's ledger `QueryContext`, carrying `state`,
`address`, `block`, `effects`, and the commitment indices (`comIndices`).

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `queryContext` | \{ `address`: `unknown`; `block`: `unknown`; `effects`: `unknown`; `state`: \{ `state`: \{ `encode`(): `unknown`; \}; \}; \} |
| `queryContext.address` | `unknown` |
| `queryContext.block` | `unknown` |
| `queryContext.effects` | `unknown` |
| `queryContext.state` | \{ `state`: \{ `encode`(): `unknown`; \}; \} |
| `queryContext.state.state` | \{ `encode`(): `unknown`; \} |
| `queryContext.state.state.encode` | () => `unknown` |

#### Returns

[`Effect`](https://effect.website/docs)\<[`QueryContext`](#querycontext), [`ContractRuntimeError`](ContractRuntimeError.md#contractruntimeerror)\>

***

### fromRuntimeStateValue

```ts
const fromRuntimeStateValue: (value) => Effect<StateValue, ContractRuntimeError> = conversions.fromRuntimeStateValue;
```

Defined in: [compact-js/src/effect/Ledger.ts:116](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L116)

Converts a runtime `StateValue` to this era's ledger `StateValue` via the shared binary
encoding.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | \{ `encode`(): `unknown`; \} |
| `value.encode` | () => `unknown` |

#### Returns

[`Effect`](https://effect.website/docs)\<[`StateValue`](#statevalue), [`ContractRuntimeError`](ContractRuntimeError.md#contractruntimeerror)\>

***

### operationForCircuit

```ts
const operationForCircuit: (contractState, circuitId, contractAddress) => Effect.Effect<ContractOperation, ContractRuntimeError>;
```

Defined in: [compact-js/src/effect/Ledger.ts:153](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L153)

Resolves the `ContractOperation` for a circuit from a contract's ledger state, failing with a
[ContractRuntimeError.ContractRuntimeError](ContractRuntimeError.md#contractruntimeerror) if absent. A state with no operation for the
requested circuit (e.g. a state file for the wrong contract) would otherwise be cast from
`undefined` and surface as an opaque native fault.

Era-independent, so it stays here rather than in the conversions factory: it reads the era's own
`ContractState` and needs no second binding.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `contractState` | [`ContractState`](#contractstate) |
| `circuitId` | `string` |
| `contractAddress` | `string` |

#### Returns

[`Effect.Effect`](https://effect.website/docs)\<[`ContractOperation`](#contractoperation), [`ContractRuntimeError`](ContractRuntimeError.md#contractruntimeerror)\>

#### Remarks

Both of the ways a bad state file fails here are held in the error channel. `operation()`
returning `undefined` is the wrong-contract case; `operation()` *throwing* is the
wrong-WASM-instance case (`expected instance of ContractState`), and since this function's
result is built while the caller's `Effect.gen` body runs, an unwrapped throw would be a defect
that escapes the caller's `catchAll` entirely — the opaque fault this function exists to
prevent.

***

### parametersFromBytes

```ts
const parametersFromBytes: (bytes) => Effect<LedgerParameters, ContractRuntimeError> = conversions.parametersFromBytes;
```

Defined in: [compact-js/src/effect/Ledger.ts:101](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L101)

Deserializes ledger-serialized bytes into this era's `LedgerParameters`.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `bytes` | `Uint8Array` |

#### Returns

[`Effect`](https://effect.website/docs)\<[`LedgerParameters`](#ledgerparameters), [`ContractRuntimeError`](ContractRuntimeError.md#contractruntimeerror)\>

***

### toRuntimeContractState

```ts
const toRuntimeContractState: (contractState) => Effect<ContractState, ContractRuntimeError> = conversions.toRuntimeContractState;
```

Defined in: [compact-js/src/effect/Ledger.ts:87](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L87)

Converts this era's ledger `ContractState` to a runtime `ContractState`.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `contractState` | [`ContractState`](#contractstate) |

#### Returns

[`Effect`](https://effect.website/docs)\<[`ContractState`](CompactRuntime.md#contractstate), [`ContractRuntimeError`](ContractRuntimeError.md#contractruntimeerror)\>

## composition

### proveTransaction

```ts
const proveTransaction: (transaction, provider, costModel) => Composed<Transaction<SignatureEnabled, Proof, PreBinding>> = composition.proveTransaction;
```

Defined in: [compact-js/src/effect/Ledger.ts:200](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L200)

Proves a transaction with this era's cost model, failing with a typed error rather than an
unhandled rejection.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `transaction` | [`UnprovenTransaction`](#unproventransaction) |
| `provider` | [`ProvingProvider`](#provingprovider) |
| `costModel` | [`CostModel`](#costmodel) |

#### Returns

[`Composed`](https://github.com/midnightntwrk/compact-js)\<[`Transaction`](#transaction)\<[`SignatureEnabled`](#signatureenabled), [`Proof`](#proof-1), [`PreBinding`](#prebinding)\>\>

***

### setIntentDustActions

```ts
const setIntentDustActions: (intent, dustActions) => Composed<UnprovenIntent> = composition.setIntentDustActions;
```

Defined in: [compact-js/src/effect/Ledger.ts:214](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L214)

Sets an intent's dust actions — its fee payment — in place, returning the same intent.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `intent` | [`UnprovenIntent`](#unprovenintent) |
| `dustActions` | [`DustActions`](#dustactions) |

#### Returns

[`Composed`](https://github.com/midnightntwrk/compact-js)\<[`UnprovenIntent`](#unprovenintent)\>

***

### setIntentFallibleUnshieldedOffer

```ts
const setIntentFallibleUnshieldedOffer: (intent, offer) => Composed<UnprovenIntent> = composition.setIntentFallibleUnshieldedOffer;
```

Defined in: [compact-js/src/effect/Ledger.ts:220](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L220)

Sets an intent's fallible unshielded offer in place, returning the same intent.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `intent` | [`UnprovenIntent`](#unprovenintent) |
| `offer` | [`UnshieldedOffer`](#unshieldedoffer) |

#### Returns

[`Composed`](https://github.com/midnightntwrk/compact-js)\<[`UnprovenIntent`](#unprovenintent)\>

***

### setIntentGuaranteedUnshieldedOffer

```ts
const setIntentGuaranteedUnshieldedOffer: (intent, offer) => Composed<UnprovenIntent> = composition.setIntentGuaranteedUnshieldedOffer;
```

Defined in: [compact-js/src/effect/Ledger.ts:217](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L217)

Sets an intent's guaranteed unshielded offer in place, returning the same intent.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `intent` | [`UnprovenIntent`](#unprovenintent) |
| `offer` | [`UnshieldedOffer`](#unshieldedoffer) |

#### Returns

[`Composed`](https://github.com/midnightntwrk/compact-js)\<[`UnprovenIntent`](#unprovenintent)\>

***

### setTransactionGuaranteedOffer

```ts
const setTransactionGuaranteedOffer: (transaction, offer) => Composed<UnprovenTransaction> = composition.setTransactionGuaranteedOffer;
```

Defined in: [compact-js/src/effect/Ledger.ts:211](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L211)

Sets a transaction's guaranteed Zswap offer in place, returning the same transaction.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `transaction` | [`UnprovenTransaction`](#unproventransaction) |
| `offer` | [`UnprovenOffer`](#unprovenoffer) |

#### Returns

[`Composed`](https://github.com/midnightntwrk/compact-js)\<[`UnprovenTransaction`](#unproventransaction)\>

#### Remarks

This and the `setIntent…` members below mutate their argument — the ledger has no copy — and
leave it as they found it when they fail.

***

### transactionFromParts

```ts
const transactionFromParts: (networkId, guaranteed?, fallible?, intent?) => Composed<UnprovenTransaction> = composition.transactionFromParts;
```

Defined in: [compact-js/src/effect/Ledger.ts:185](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L185)

Composes a transaction from its parts, failing if the ledger discarded one.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `networkId` | `string` |
| `guaranteed?` | [`UnprovenOffer`](#unprovenoffer) |
| `fallible?` | [`UnprovenOffer`](#unprovenoffer) |
| `intent?` | [`UnprovenIntent`](#unprovenintent) |

#### Returns

[`Composed`](https://github.com/midnightntwrk/compact-js)\<[`UnprovenTransaction`](#unproventransaction)\>

#### Remarks

The ledger takes these parts as `JsValue` and drops a failed downcast silently, so a handle built
by a second copy of the ledger package composes a transaction that is missing it — no throw, no
type error. See `internal/ledger/composition.ts` for which members this covers and which it
deliberately does not.

***

### transactionFromPartsRandomized

```ts
const transactionFromPartsRandomized: (networkId, guaranteed?, fallible?, intent?) => Composed<UnprovenTransaction> = composition.transactionFromPartsRandomized;
```

Defined in: [compact-js/src/effect/Ledger.ts:192](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/Ledger.ts#L192)

As [transactionFromParts](#transactionfromparts-1), with the segment ID randomized to allow merging.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `networkId` | `string` |
| `guaranteed?` | [`UnprovenOffer`](#unprovenoffer) |
| `fallible?` | [`UnprovenOffer`](#unprovenoffer) |
| `intent?` | [`UnprovenIntent`](#unprovenintent) |

#### Returns

[`Composed`](https://github.com/midnightntwrk/compact-js)\<[`UnprovenTransaction`](#unproventransaction)\>

## era

### CostModel

```ts
type CostModel = EraBranded<LedgerCostModel, 9>;
```

Defined in: [compact-js/src/effect/internal/ledger/v9.ts:103](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/ledger/v9.ts#L103)

This era's `CostModel`, branded with its ledger major.

#### Remarks

The one name here with no nominal separation of its own, so without a brand a consumer holding
both entries can cross the eras. Branding is a *cast*, not a wrapper: the value stays the
ledger's own class object, which `LedgerEra.test.ts` asserts by identity. It must also be the
ledger's rather than onchain-runtime's identical one, kept off that seam by its conformance.

***

### era

```ts
const era: object;
```

Defined in: [compact-js/src/effect/internal/ledger/v9.ts:148](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/ledger/v9.ts#L148)

The ledger 9 [Era](#era-1) descriptor.

#### Type Declaration

##### cmaSignatureKindsDescription

```ts
readonly cmaSignatureKindsDescription: string;
```

##### defaultCmaSignatureKind

```ts
readonly defaultCmaSignatureKind: "schnorr" = 'schnorr';
```

##### ledger

```ts
readonly ledger: 9 = 9;
```

##### runtime

```ts
readonly runtime: "0.22" = '0.22';
```

##### supportsCmaSignatureKind

```ts
readonly supportsCmaSignatureKind: (kind) => boolean;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `kind` | `"schnorr"` \| `"ecdsa"` |

###### Returns

`boolean`

***

### Era

```ts
type Era = { [L in LedgerMajor]: EraDescriptor<L> }[LedgerMajor];
```

Defined in: [compact-js/src/effect/internal/era.ts:144](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/era.ts#L144)

Describes a ledger era: the facts about a ledger generation that vary between generations and
that compact-js code must not hard-code. An era binding (e.g. `v9.ts`) supplies one of these
alongside its re-exported ledger API; everything outside `internal/ledger` reads era-varying
values from here rather than assuming them.

The union over bound majors rather than a single generic interface with a defaulted parameter:
a bare `satisfies Era` then still checks the ledger↔runtime pairing, where `Era<L = LedgerMajor>`
would have widened `runtime` back to every line and let a mismatched binding through.

This module sits above both seams rather than inside `internal/ledger/`, because an era is not
only a ledger generation: the ledger package, the compact-runtime line, and the onchain-runtime
WASM under it all move together, and `internal/runtime/` reads [RuntimeLine](CompactRuntime.md#runtimeline) from here too.

Part of the public `Ledger` facade surface (re-exported as `Ledger.Era`), so it must survive
`stripInternal` in the published typings.

## Other

### Binding

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1200

A Fiat-Shamir proof of exponent binding (or ephemerally signing) an
[Intent](#intent).

#### Properties

##### instance

```ts
instance: "binding";
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1205

#### Methods

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1202

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1204

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### Bindingish

```ts
type Bindingish = 
  | Binding
  | PreBinding
  | NoBinding;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1235

Whether an intent has binding cryptography applied or not. An intent's
content can no longer be modified after it is [Binding](#binding).

***

### ChargedState

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1047

Represents a [StateValue](#statevalue) with storage annotations.

These track the state usage that has been charged for so far.

#### Constructors

##### Constructor

```ts
new ChargedState(state): ChargedState;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1048

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `state` | [`StateValue`](#statevalue) |

###### Returns

[`ChargedState`](#chargedstate)

#### Properties

##### state

```ts
readonly state: StateValue;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1049

#### Methods

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1050

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### communicationCommitmentRandomness()

```ts
function communicationCommitmentRandomness(): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:416

Samples a new [CommunicationCommitmentRand](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) uniformly

#### Returns

`string`

***

### ContractAction

```ts
type ContractAction<P> = 
  | ContractCall<P>
  | ContractDeploy
  | MaintenanceUpdate;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1284

An interactions with a contract

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-p"></a> `P` *extends* [`Proofish`](#proofish) |

***

### ContractCall

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1972

A single contract call segment

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-p-1"></a> `P` *extends* [`Proofish`](#proofish) |

#### Properties

##### address

```ts
readonly address: string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1980

The address being called

##### communicationCommitment

```ts
readonly communicationCommitment: string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1984

The communication commitment of this call

##### entryPoint

```ts
readonly entryPoint: string | Uint8Array<ArrayBufferLike>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1988

The entry point being called

##### fallibleTranscript

```ts
readonly fallibleTranscript: 
  | Transcript<AlignedValue>
  | undefined;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1992

The fallible execution stage transcript

##### guaranteedTranscript

```ts
readonly guaranteedTranscript: 
  | Transcript<AlignedValue>
  | undefined;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1996

The guaranteed execution stage transcript

##### proof

```ts
readonly proof: P;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2000

The proof attached to this call

#### Methods

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1975

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### ContractCallPrototype

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2030

A [ContractCall](#contractcall) still being assembled

#### Constructors

##### Constructor

```ts
new ContractCallPrototype(
   address, 
   entry_point, 
   op, 
   guaranteed_public_transcript, 
   fallible_public_transcript, 
   private_transcript_outputs, 
   input, 
   output, 
   communication_commitment_rand, 
   key_location
): ContractCallPrototype;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2048

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `address` | `string` | The address being called |
| `entry_point` | `string` \| `Uint8Array`\<`ArrayBufferLike`\> | The entry point being called |
| `op` | [`ContractOperation`](#contractoperation) | The operation expected at this entry point |
| `guaranteed_public_transcript` | \| [`Transcript`](#transcript)\<[`AlignedValue`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\> \| `undefined` | The guaranteed transcript computed for this call |
| `fallible_public_transcript` | \| [`Transcript`](#transcript)\<[`AlignedValue`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\> \| `undefined` | The fallible transcript computed for this call |
| `private_transcript_outputs` | [`AlignedValue`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)[] | The private transcript recorded for this call |
| `input` | [`AlignedValue`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) | The input(s) provided to this call |
| `output` | [`AlignedValue`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) | The output(s) computed from this call |
| `communication_commitment_rand` | `string` | The communication randomness used for this call |
| `key_location` | `string` | An identifier for how the key for this call may be looked up |

###### Returns

[`ContractCallPrototype`](#contractcallprototype)

#### Methods

##### intoCall()

```ts
intoCall(parentBinding): ContractCall<PreProof>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2063

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `parentBinding` | [`PreBinding`](#prebinding) |

###### Returns

[`ContractCall`](#contractcall)\<[`PreProof`](#preproof)\>

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2061

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### ContractDeploy

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2348

A contract deployment segment, instructing the creation of a new contract
address, if not already present

#### Constructors

##### Constructor

```ts
new ContractDeploy(initial_state): ContractDeploy;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2354

Creates a deployment for an arbitrary contract state

The deployment and its address are randomised.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `initial_state` | [`ContractState`](#contractstate) |

###### Returns

[`ContractDeploy`](#contractdeploy)

#### Properties

##### address

```ts
readonly address: string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2361

The address this deployment will attempt to create

##### initialState

```ts
readonly initialState: ContractState;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2362

#### Methods

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2356

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### ContractMaintenanceAuthority

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:769

A committee permitted to make changes to this contract. If a threshold of
the public keys in this committee sign off, they can change the rules of
this contract, or recompile it for a new version.

If the threshold is greater than the number of committee members, it is
impossible for them to sign anything.

#### Constructors

##### Constructor

```ts
new ContractMaintenanceAuthority(
   committee, 
   threshold, 
   counter?
): ContractMaintenanceAuthority;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:779

Constructs a new authority from its components

If not supplied, `counter` will default to `0n`. Values should be
non-negative, and at most 2^32 - 1.

At deployment, `counter` must be `0n`, and any subsequent update should
set counter to exactly one greater than the current value.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `committee` | [`SignatureVerifyingKey`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)[] |
| `threshold` | `number` |
| `counter?` | `bigint` |

###### Returns

[`ContractMaintenanceAuthority`](#contractmaintenanceauthority)

#### Properties

##### committee

```ts
readonly committee: SignatureVerifyingKey[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:784

The committee public keys

##### counter

```ts
readonly counter: bigint;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:792

The replay protection counter

##### threshold

```ts
readonly threshold: number;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:788

How many keys must sign rule changes

#### Methods

##### deserialize()

```ts
static deserialize(raw): ContractMaintenanceAuthority;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:796

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `raw` | `Uint8Array` |

###### Returns

[`ContractMaintenanceAuthority`](#contractmaintenanceauthority)

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:794

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:798

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### ContractOperation

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:749

An individual operation, or entry point of a contract, consisting primarily
of a ZK verifier keys, potentially for different versions of the proving
system.

Only the latest available version is exposed to this API.

Note that the serialized form of the key is checked on initialization

#### Properties

##### verifierKey

```ts
verifierKey: Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:752

#### Methods

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:754

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:758

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### ContractOperationVersion

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2227

The version associated with a [ContractOperation](#contractoperation)

#### Properties

##### version

```ts
readonly version: "v4" | "v3";
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2230

#### Methods

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2232

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### ContractOperationVersionedVerifierKey

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2238

A versioned verifier key to be associated with a [ContractOperation](#contractoperation).

#### Properties

##### rawVk

```ts
readonly rawVk: Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2242

##### version

```ts
readonly version: "v4" | "v3";
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2241

#### Methods

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2244

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### ContractState

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:808

The state of a contract, consisting primarily of the [data](#data) accessible
directly to the contract, and the map of [ContractOperation](#contractoperation)s that can
be called on it, the keys of which can be accessed with [operations](#operations),
and the individual operations can be read with [operation](#operation) and written
to with [setOperation](#setoperation).

#### Constructors

##### Constructor

```ts
new ContractState(): ContractState;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:812

Creates a blank contract state

###### Returns

[`ContractState`](#contractstate)

#### Properties

##### balance

```ts
balance: Map<TokenType, bigint>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:852

The public balances held by this contract

##### data

```ts
data: ChargedState;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:844

The current value of the primary state of the contract

##### maintenanceAuthority

```ts
maintenanceAuthority: ContractMaintenanceAuthority;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:848

The maintenance authority associated with this contract

#### Methods

##### deserialize()

```ts
static deserialize(raw): ContractState;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:837

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `raw` | `Uint8Array` |

###### Returns

[`ContractState`](#contractstate)

##### operation()

```ts
operation(operation): ContractOperation | undefined;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:822

Get the operation at a specific entry point name

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `operation` | `string` \| `Uint8Array`\<`ArrayBufferLike`\> |

###### Returns

[`ContractOperation`](#contractoperation) \| `undefined`

##### operations()

```ts
operations(): (string | Uint8Array<ArrayBufferLike>)[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:817

Return a list of the entry points currently registered on this contract

###### Returns

(`string` \| `Uint8Array`\<`ArrayBufferLike`\>)[]

##### query()

```ts
query(query, cost_model): GatherResult[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:833

Runs a series of operations against the current state, and returns the
results

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `query` | [`Op`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\<`null`\>[] |
| `cost_model` | [`CostModel`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |

###### Returns

[`GatherResult`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)[]

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:835

###### Returns

`Uint8Array`

##### setOperation()

```ts
setOperation(operation, value): void;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:827

Set a specific entry point name to contain a given operation

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `operation` | `string` \| `Uint8Array`\<`ArrayBufferLike`\> |
| `value` | [`ContractOperation`](#contractoperation) |

###### Returns

`void`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:839

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### CostModel

Re-exports [CostModel](#costmodel)

***

### DustActions

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1560

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-s"></a> `S` *extends* [`Signaturish`](#signaturish) |
| <a id="type-parameter-p-2"></a> `P` *extends* [`Proofish`](#proofish) |

#### Constructors

##### Constructor

```ts
new DustActions<S, P>(
   markerS, 
   markerP, 
   ctime, 
   spends?, 
   registrations?
): DustActions<S, P>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1561

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `markerS` | `S`\[`"instance"`\] |
| `markerP` | `P`\[`"instance"`\] |
| `ctime` | `Date` |
| `spends?` | [`DustSpend`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\<`P`\>[] |
| `registrations?` | [`DustRegistration`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\<`S`\>[] |

###### Returns

[`DustActions`](#dustactions)\<`S`, `P`\>

#### Properties

##### ctime

```ts
ctime: Date;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1567

##### registrations

```ts
registrations: DustRegistration<S>[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1566

##### spends

```ts
spends: DustSpend<P>[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1565

#### Methods

##### deserialize()

```ts
static deserialize<S, P>(
   markerS, 
   markerP, 
   raw
): DustActions<S, P>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1563

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-s-1"></a> `S` *extends* [`Signaturish`](#signaturish) |
| <a id="type-parameter-p-3"></a> `P` *extends* [`Proofish`](#proofish) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `markerS` | `S`\[`"instance"`\] |
| `markerP` | `P`\[`"instance"`\] |
| `raw` | `Uint8Array` |

###### Returns

[`DustActions`](#dustactions)\<`S`, `P`\>

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1562

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1564

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### Intent

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2070

An intent is a potentially unbalanced partial transaction, that may be
combined with other intents to form a whole.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-s-2"></a> `S` *extends* [`Signaturish`](#signaturish) |
| <a id="type-parameter-p-4"></a> `P` *extends* [`Proofish`](#proofish) |
| <a id="type-parameter-b"></a> `B` *extends* [`Bindingish`](#bindingish) |

#### Properties

##### actions

```ts
actions: ContractAction<P>[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2144

The action sequence of this intent.

###### Throws

Writing throws if `B` is [Binding](#binding).

##### binding

```ts
readonly binding: B;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2155

##### dustActions

```ts
dustActions: DustActions<S, P> | undefined;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2149

The DUST interactions made by this intent

###### Throws

Writing throws if `B` is [Binding](#binding).

##### fallibleUnshieldedOffer

```ts
fallibleUnshieldedOffer: UnshieldedOffer<S> | undefined;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2139

The UTXO inputs and outputs in the fallible section of this intent.

###### Throws

Writing throws if `B` is [Binding](#binding), unless the only change
is in the signature set.

##### guaranteedUnshieldedOffer

```ts
guaranteedUnshieldedOffer: UnshieldedOffer<S> | undefined;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2133

The UTXO inputs and outputs in the guaranteed section of this intent.

###### Throws

Writing throws if `B` is [Binding](#binding), unless the only change
is in the signature set.

##### ttl

```ts
ttl: Date;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2154

The time this intent expires.

###### Throws

Writing throws if `B` is [Binding](#binding).

#### Methods

##### addCall()

```ts
addCall(call): Intent<S, PreProof, PreBinding>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2095

Adds a contract call to this intent.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `call` | [`ContractCallPrototype`](#contractcallprototype) |

###### Returns

[`Intent`](#intent)\<`S`, [`PreProof`](#preproof), [`PreBinding`](#prebinding)\>

##### addDeploy()

```ts
addDeploy(deploy): Intent<S, PreProof, PreBinding>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2100

Adds a contract deploy to this intent.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `deploy` | [`ContractDeploy`](#contractdeploy) |

###### Returns

[`Intent`](#intent)\<`S`, [`PreProof`](#preproof), [`PreBinding`](#prebinding)\>

##### addMaintenanceUpdate()

```ts
addMaintenanceUpdate(update): Intent<S, PreProof, PreBinding>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2105

Adds a maintenance update to this intent.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `update` | [`MaintenanceUpdate`](#maintenanceupdate) |

###### Returns

[`Intent`](#intent)\<`S`, [`PreProof`](#preproof), [`PreBinding`](#prebinding)\>

##### bind()

```ts
bind(segmentId): Intent<S, P, Binding>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2111

Enforces binding for this intent. This is irreversible.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `segmentId` | `number` |

###### Returns

[`Intent`](#intent)\<`S`, `P`, [`Binding`](#binding)\>

###### Throws

If `segmentId` is not a valid segment ID.

##### deserialize()

```ts
static deserialize<S, P, B>(
   markerS, 
   markerP, 
   markerB, 
   raw
): Intent<S, P, B>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2077

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-s-3"></a> `S` *extends* [`Signaturish`](#signaturish) |
| <a id="type-parameter-p-5"></a> `P` *extends* [`Proofish`](#proofish) |
| <a id="type-parameter-b-1"></a> `B` *extends* [`Bindingish`](#bindingish) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `markerS` | `S`\[`"instance"`\] |
| `markerP` | `P`\[`"instance"`\] |
| `markerB` | `B`\[`"instance"`\] |
| `raw` | `Uint8Array` |

###### Returns

[`Intent`](#intent)\<`S`, `P`, `B`\>

##### eraseProofs()

```ts
eraseProofs(): Intent<S, NoProof, NoBinding>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2116

Removes proofs from this intent.

###### Returns

[`Intent`](#intent)\<`S`, [`NoProof`](#noproof), [`NoBinding`](#nobinding)\>

##### eraseSignatures()

```ts
eraseSignatures(): Intent<SignatureErased, P, B>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2121

Removes signatures from this intent.

###### Returns

[`Intent`](#intent)\<[`SignatureErased`](#signatureerased), `P`, `B`\>

##### intentHash()

```ts
intentHash(segmentId): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2090

Returns the hash of this intent, for it's given segment ID.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `segmentId` | `number` |

###### Returns

`string`

##### new()

```ts
static new(ttl): UnprovenIntent;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2073

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ttl` | `Date` |

###### Returns

[`UnprovenIntent`](#unprovenintent)

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2075

###### Returns

`Uint8Array`

##### signatureData()

```ts
signatureData(segmentId): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2126

The raw data that is signed for unshielded inputs in this intent.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `segmentId` | `number` |

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2085

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### LedgerParameters

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2802

Parameters used by the Midnight ledger, including transaction fees and
bounds

#### Properties

##### dust

```ts
readonly dust: DustParameters;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2817

The parameters associated with DUST.

##### feePrices

```ts
readonly feePrices: FeePrices;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2844

The fee prices for transaction

##### transactionCostModel

```ts
readonly transactionCostModel: TransactionCostModel;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2813

The cost model used for transaction fees contained in these parameters

#### Methods

##### deserialize()

```ts
static deserialize(raw): LedgerParameters;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2830

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `raw` | `Uint8Array` |

###### Returns

[`LedgerParameters`](#ledgerparameters)

##### initialParameters()

```ts
static initialParameters(): LedgerParameters;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2808

The initial parameters of Midnight

###### Returns

[`LedgerParameters`](#ledgerparameters)

##### maxPriceAdjustment()

```ts
maxPriceAdjustment(): number;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2826

The maximum price adjustment per block with the current parameters, as a multiplicative
factor (that is: 1.1 would indicate a 10% adjustment). Will always return the positive (>1)
adjustment factor. Note that negative adjustments are the additive inverse (1.1 has a
corresponding 0.9 downward adjustment), *not* the multiplicative as might reasonably be
assumed.

###### Returns

`number`

##### normalizeFullness()

```ts
normalizeFullness(fullness): NormalizedCost;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2839

Normalizes a detailed block fullness cost to the block limits.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fullness` | [`SyntheticCost`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |

###### Returns

[`NormalizedCost`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)

###### Throws

if any of the block limits is exceeded

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2828

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2832

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### MaintenanceUpdate

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2312

A contract maintenance update, updating associated operations, or
changing the maintenance authority.

#### Constructors

##### Constructor

```ts
new MaintenanceUpdate(
   address, 
   updates, 
   counter
): MaintenanceUpdate;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2313

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `address` | `string` |
| `updates` | [`SingleUpdate`](#singleupdate)[] |
| `counter` | `bigint` |

###### Returns

[`MaintenanceUpdate`](#maintenanceupdate)

#### Properties

##### address

```ts
readonly address: string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2329

The address this deployment will attempt to create

##### counter

```ts
readonly counter: bigint;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2337

The counter this update is valid against

##### dataToSign

```ts
readonly dataToSign: Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2325

The raw data any valid signature must be over to approve this update.

##### signatures

```ts
readonly signatures: [bigint, Signature][];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2341

The signatures on this update

##### updates

```ts
readonly updates: SingleUpdate[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2333

The updates to carry out

#### Methods

##### addSignature()

```ts
addSignature(idx, signature): MaintenanceUpdate;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2318

Adds a new signature to this update

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `idx` | `bigint` |
| `signature` | [`Signature`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |

###### Returns

[`MaintenanceUpdate`](#maintenanceupdate)

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2320

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### NoBinding

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1222

#### Properties

##### instance

```ts
instance: "no-binding";
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1227

#### Methods

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1224

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1226

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### NoProof

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1179

A unit type used to indicate the absence of proofs.

#### Properties

##### instance

```ts
instance: "no-proof";
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1182

#### Methods

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1181

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### partitionTranscripts()

```ts
function partitionTranscripts(
   calls, 
   params, 
   expectedTxShape?
): PartitionedTranscript[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2699

Finalizes a set of programs against their initial contexts,
resulting in guaranteed and fallible [Transcript](#transcript)s, optimally
allocated, and heuristically covered for gas fees.

`expectedTxShape` replaces the shape [TransactionShape.forCalls](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) would
derive for `calls`.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `calls` | [`PreTranscript`](#pretranscript)[] |
| `params` | [`LedgerParameters`](#ledgerparameters) |
| `expectedTxShape?` | [`TransactionShape`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |

#### Returns

[`PartitionedTranscript`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)[]

***

### PreBinding

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1213

Information that will be used to bind an [Intent](#intent) in the future, but
does not yet prevent modification of it.

#### Properties

##### instance

```ts
instance: "pre-binding";
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1218

#### Methods

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1215

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1217

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### PreProof

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1167

The preimage, or data required to produce, a [Proof](#proof-1).

#### Properties

##### instance

```ts
instance: "pre-proof";
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1172

#### Methods

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1169

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1171

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### PreTranscript

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2678

A transcript prior to partitioning, consisting of the context to run it in, the program that
will make up the transcript, and optionally a communication commitment to bind calls together.

#### Constructors

##### Constructor

```ts
new PreTranscript(
   context, 
   program, 
   comm_comm?
): PreTranscript;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2679

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `context` | [`QueryContext`](#querycontext) |
| `program` | [`Op`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\<[`AlignedValue`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\>[] |
| `comm_comm?` | `string` |

###### Returns

[`PreTranscript`](#pretranscript)

#### Methods

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2681

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### Proof

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1155

A zero-knowledge proof.

#### Properties

##### instance

```ts
instance: "proof";
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1160

#### Methods

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1157

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1159

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### Proofish

```ts
type Proofish = Proof | PreProof | NoProof;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1194

How proofs are currently being represented, between:
- Actual zero-knowledge proofs, as should be transmitted to the network
- The data required to *produce* proofs, for constructing and preparing
  transactions.
- Proofs not being provided, largely for testing use or replaying already
  validated transactions.

***

### ProvingKeyMaterial

```ts
type ProvingKeyMaterial = object;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1318

Contains the raw file contents required for proving

#### Properties

##### ir

```ts
ir: Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1321

##### proverKey

```ts
proverKey: Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1319

##### verifierKey

```ts
verifierKey: Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1320

***

### ProvingProvider

```ts
type ProvingProvider = object;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2365

#### Methods

##### check()

```ts
check(serializedPreimage, keyLocation): Promise<(bigint | undefined)[]>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2366

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `serializedPreimage` | `Uint8Array` |
| `keyLocation` | `string` |

###### Returns

`Promise`\<(`bigint` \| `undefined`)[]\>

##### lookupKey()

```ts
lookupKey(keyLocation): Promise<ProvingKeyMaterial | undefined>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2375

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `keyLocation` | `string` |

###### Returns

`Promise`\<[`ProvingKeyMaterial`](#provingkeymaterial) \| `undefined`\>

##### prove()

```ts
prove(
   serializedPreimage, 
   keyLocation, 
   overwriteBindingInput?
): Promise<Uint8Array<ArrayBufferLike>>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2370

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `serializedPreimage` | `Uint8Array` |
| `keyLocation` | `string` |
| `overwriteBindingInput?` | `bigint` |

###### Returns

`Promise`\<`Uint8Array`\<`ArrayBufferLike`\>\>

***

### QueryContext

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:860

Provides the information needed to fully process a transaction, including
information about the rest of the transaction, and the state of the chain at
the time of execution.

#### Constructors

##### Constructor

```ts
new QueryContext(state, address): QueryContext;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:865

Construct a basic context from a contract's address and current state
value

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `state` | [`ChargedState`](#chargedstate) |
| `address` | `string` |

###### Returns

[`QueryContext`](#querycontext)

#### Properties

##### address

```ts
readonly address: string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:905

The address of the contract

##### block

```ts
block: CallContext;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:909

The block-level information accessible to the contract

##### comIndices

```ts
readonly comIndices: Map<string, bigint>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:914

The commitment indices map accessible to the contract, primarily via
[qualify](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)

##### effects

```ts
effects: Effects;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:919

The effects that occurred during execution against this context, should
match those declared in a [Transcript](#transcript)

##### state

```ts
readonly state: ChargedState;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:923

The current contract state retained in the context

#### Methods

##### insertCommitment()

```ts
insertCommitment(comm, index): QueryContext;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:872

Register a given coin commitment as being accessible at a specific index,
for use when receiving coins in-contract, and needing to record their
index to later spend them

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `comm` | `string` |
| `index` | `bigint` |

###### Returns

[`QueryContext`](#querycontext)

##### query()

```ts
query(
   ops, 
   cost_model, 
   gas_limit?
): QueryResults;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:893

Runs a sequence of operations in gather mode, returning the results of the
gather.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ops` | [`Op`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\<`null`\>[] |
| `cost_model` | [`CostModel`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |
| `gas_limit?` | [`RunningCost`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |

###### Returns

[`QueryResults`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)

##### runTranscript()

```ts
runTranscript(transcript, cost_model): QueryContext;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:887

Runs a transcript in verifying mode against the current query context,
outputting a new query context, with the [state](#state-1) and [effects](#effects)
from after the execution.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `transcript` | [`Transcript`](#transcript)\<[`AlignedValue`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\> |
| `cost_model` | [`CostModel`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |

###### Returns

[`QueryContext`](#querycontext)

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:900

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

##### toVmStack()

```ts
toVmStack(): VmStack;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:898

Converts the QueryContext to [VmStack](https://www.npmjs.com/package/@midnightntwrk/ledger-v9).

###### Returns

[`VmStack`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)

***

### ReplaceAuthority

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2251

An update instruction to replace the current contract maintenance authority
with a new one.

#### Constructors

##### Constructor

```ts
new ReplaceAuthority(authority): ReplaceAuthority;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2252

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `authority` | [`ContractMaintenanceAuthority`](#contractmaintenanceauthority) |

###### Returns

[`ReplaceAuthority`](#replaceauthority)

#### Properties

##### authority

```ts
readonly authority: ContractMaintenanceAuthority;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2254

#### Methods

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2256

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### SignatureEnabled

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1237

#### Properties

##### instance

```ts
readonly instance: "signature";
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1242

##### value

```ts
readonly value: Signature;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1244

#### Methods

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1239

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1241

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### SignatureErased

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1247

#### Properties

##### instance

```ts
readonly instance: "signature-erased";
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1250

#### Methods

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1249

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### Signaturish

```ts
type Signaturish = 
  | SignatureEnabled
  | SignatureErased;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1254

***

### signData()

```ts
function signData(key, data): Signature;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:447

Signs arbitrary data with the given signing key.

WARNING: Do not expose access to this function for valuable keys for data
that is not strictly controlled!

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | [`SigningKey`](#signingkey) |
| `data` | `Uint8Array` |

#### Returns

[`Signature`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)

***

### SigningKey

```ts
type SigningKey = object;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:150

A hex-encoded signing key annotated with its kind

#### Properties

##### tag

```ts
tag: SignatureKind;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:150

##### value

```ts
value: string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:150

***

### SingleUpdate

```ts
type SingleUpdate = 
  | ReplaceAuthority
  | VerifierKeyRemove
  | VerifierKeyInsert
  | IrRemove
  | IrInsert;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2222

A single update instruction in a [MaintenanceUpdate](#maintenanceupdate).

***

### StateValue

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1067

Represents the core of a contract's state, and recursively represents each
of its components.

There are different *classes* of state values:
- `null`
- Cells of [AlignedValue](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)s
- Maps from [AlignedValue](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)s to state values
- Bounded Merkle trees containing [AlignedValue](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) leaves
- Short (\<= 15 element) arrays of state values

State values are *immutable*, any operations that mutate states will return
a new state instead.

#### Methods

##### arrayPush()

```ts
arrayPush(value): StateValue;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1082

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | [`StateValue`](#statevalue) |

###### Returns

[`StateValue`](#statevalue)

##### asArray()

```ts
asArray(): StateValue[] | undefined;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1090

###### Returns

[`StateValue`](#statevalue)[] \| `undefined`

##### asBoundedMerkleTree()

```ts
asBoundedMerkleTree(): 
  | StateBoundedMerkleTree
  | undefined;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1088

###### Returns

  \| [`StateBoundedMerkleTree`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)
  \| `undefined`

##### asCell()

```ts
asCell(): AlignedValue;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1084

###### Returns

[`AlignedValue`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)

##### asMap()

```ts
asMap(): 
  | StateMap
  | undefined;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1086

###### Returns

  \| [`StateMap`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)
  \| `undefined`

##### logSize()

```ts
logSize(): number;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1092

###### Returns

`number`

##### newArray()

```ts
static newArray(): StateValue;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1080

###### Returns

[`StateValue`](#statevalue)

##### newBoundedMerkleTree()

```ts
static newBoundedMerkleTree(tree): StateValue;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1078

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `tree` | [`StateBoundedMerkleTree`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |

###### Returns

[`StateValue`](#statevalue)

##### newCell()

```ts
static newCell(value): StateValue;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1074

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | [`AlignedValue`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |

###### Returns

[`StateValue`](#statevalue)

##### newMap()

```ts
static newMap(map): StateValue;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1076

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `map` | [`StateMap`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |

###### Returns

[`StateValue`](#statevalue)

##### newNull()

```ts
static newNull(): StateValue;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1072

###### Returns

[`StateValue`](#statevalue)

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1094

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

##### type()

```ts
type(): "cell" | "null" | "map" | "array" | "boundedMerkleTree";
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1070

###### Returns

`"cell"` \| `"null"` \| `"map"` \| `"array"` \| `"boundedMerkleTree"`

***

### Transaction

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2460

A Midnight transaction, consisting a section of [ContractAction](#contractaction)s, and a guaranteed and fallible [ZswapOffer](#zswapoffer).

The guaranteed section are run first, and fee payment is taken during this
part. If it succeeds, the fallible section is also run, and atomically
rolled back if it fails.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-s-4"></a> `S` *extends* [`Signaturish`](#signaturish) |
| <a id="type-parameter-p-6"></a> `P` *extends* [`Proofish`](#proofish) |
| <a id="type-parameter-b-2"></a> `B` *extends* [`Bindingish`](#bindingish) |

#### Properties

##### bindingRandomness

```ts
readonly bindingRandomness: bigint;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2671

The binding randomness associated with this transaction

##### fallibleOffer

```ts
fallibleOffer: Map<number, ZswapOffer<P>> | undefined;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2655

The fallible Zswap offer

Note that writing to this re-computes binding information if and only if
this transaction is unbound *and* unproven. If this is not the case,
creating or removing offer components will lead to a binding error down
the line.

###### Throws

On writing if `B` is [Binding](#binding) or this is not a standard
transaction

##### guaranteedOffer

```ts
guaranteedOffer: ZswapOffer<P> | undefined;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2667

The guaranteed Zswap offer

Note that writing to this re-computes binding information if and only if
this transaction is unbound *and* unproven. If this is not the case,
creating or removing offer components will lead to a binding error down
the line.

###### Throws

On writing if `B` is [Binding](#binding) or this is not a standard
transaction

##### intents

```ts
intents: Map<number, Intent<S, P, B>> | undefined;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2643

The intents contained in this transaction

Note that writing to this re-computes binding information if and only if
this transaction is unbound *and* unproven. If this is not the case,
creating or removing intents will lead to a binding error down the line,
but modifying existing intents will succeed.

###### Throws

On writing if `B` is [Binding](#binding) or this is not a standard
transaction

##### rewards

```ts
readonly rewards: 
  | ClaimRewardsTransaction<S>
  | undefined;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2631

The rewards this transaction represents, if applicable

#### Methods

##### addCalls()

```ts
addCalls(
   segment, 
   calls, 
   params, 
   ttl, 
   zswapInputs?, 
   zswapOutputs?, 
   zswapTransient?, 
   expectedTxShape?
): Transaction<S, P, B>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2512

Adds a set of new calls to the transaction.

In contrast to [Intent.addCall](https://www.npmjs.com/package/@midnightntwrk/ledger-v9), this takes calls *before*
transcript partitioning ([partitionTranscripts](#partitiontranscripts)), will create the
target intent where needed, and will ensure that relevant Zswap parts are
placed in the same section as contract interactions with them.

`expectedTxShape` is passed on to [partitionTranscripts](#partitiontranscripts); the
default shape also counts the Zswap parts given.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `segment` | [`SegmentSpecifier`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |
| `calls` | [`PrePartitionContractCall`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)[] |
| `params` | [`LedgerParameters`](#ledgerparameters) |
| `ttl` | `Date` |
| `zswapInputs?` | [`ZswapInput`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\<[`PreProof`](#preproof)\>[] |
| `zswapOutputs?` | [`ZswapOutput`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\<[`PreProof`](#preproof)\>[] |
| `zswapTransient?` | [`ZswapTransient`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\<[`PreProof`](#preproof)\>[] |
| `expectedTxShape?` | [`TransactionShape`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |

###### Returns

[`Transaction`](#transaction)\<`S`, `P`, `B`\>

###### Throws

If called on bound, proven, or proof-erased transactions.

##### addIntent()

```ts
addIntent(segment, intent): Transaction<S, P, B>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2538

Adds provided intent to the segment specified.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `segment` | [`SegmentSpecifier`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |
| `intent` | [`Intent`](#intent)\<`S`, `P`, `B`\> \| `undefined` |

###### Returns

[`Transaction`](#transaction)\<`S`, `P`, `B`\>

###### Throws

If called on bound transactions.

##### addZswapOffer()

```ts
addZswapOffer(segment, offer): Transaction<S, P, B>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2528

Adds Zswap offer to the segment specified.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `segment` | [`SegmentSpecifier`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |
| `offer` | [`UnprovenOffer`](#unprovenoffer) \| `undefined` |

###### Returns

[`Transaction`](#transaction)\<`S`, `P`, `B`\>

###### Throws

If called on bound transactions.

##### bind()

```ts
bind(): Transaction<S, P, Binding>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2556

Enforces binding for this transaction. This is irreversible.

###### Returns

[`Transaction`](#transaction)\<`S`, `P`, [`Binding`](#binding)\>

##### cost()

```ts
cost(params, enforceTimeToDismiss?): SyntheticCost;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2607

The underlying resource cost of this transaction.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `params` | [`LedgerParameters`](#ledgerparameters) |
| `enforceTimeToDismiss?` | `boolean` |

###### Returns

[`SyntheticCost`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)

##### deserialize()

```ts
static deserialize<S, P, B>(
   markerS, 
   markerP, 
   markerB, 
   raw
): Transaction<S, P, B>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2588

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-s-5"></a> `S` *extends* [`Signaturish`](#signaturish) |
| <a id="type-parameter-p-7"></a> `P` *extends* [`Proofish`](#proofish) |
| <a id="type-parameter-b-3"></a> `B` *extends* [`Bindingish`](#bindingish) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `markerS` | `S`\[`"instance"`\] |
| `markerP` | `P`\[`"instance"`\] |
| `markerB` | `B`\[`"instance"`\] |
| `raw` | `Uint8Array` |

###### Returns

[`Transaction`](#transaction)\<`S`, `P`, `B`\>

##### eraseProofs()

```ts
eraseProofs(): Transaction<S, NoProof, NoBinding>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2546

Erases the proofs contained in this transaction

###### Returns

[`Transaction`](#transaction)\<`S`, [`NoProof`](#noproof), [`NoBinding`](#nobinding)\>

##### eraseSignatures()

```ts
eraseSignatures(): Transaction<SignatureErased, P, B>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2551

Removes signatures from this transaction.

###### Returns

[`Transaction`](#transaction)\<[`SignatureErased`](#signatureerased), `P`, `B`\>

##### fees()

```ts
fees(params, enforceTimeToDismiss?): bigint;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2614

The cost of this transaction, in SPECKs.

Note that this is *only* accurate when called with proven transactions.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `params` | [`LedgerParameters`](#ledgerparameters) |
| `enforceTimeToDismiss?` | `boolean` |

###### Returns

`bigint`

##### feesWithMargin()

```ts
feesWithMargin(params, margin): bigint;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2624

The cost of this transaction, in SPECKs, with a safety margin of `n` blocks applied.

As with [fees](https://www.npmjs.com/package/@midnightntwrk/ledger-v9), this is only accurate for proven transactions.

Warning: `n` must be a non-negative integer, and it is an exponent, it is
very easy to get a completely unreasonable margin here!

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `params` | [`LedgerParameters`](#ledgerparameters) |
| `margin` | `number` |

###### Returns

`bigint`

##### fromParts()

```ts
static fromParts(
   network_id, 
   guaranteed?, 
   fallible?, 
   intent?
): UnprovenTransaction;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2466

Creates a transaction from its parts.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `network_id` | `string` |
| `guaranteed?` | [`UnprovenOffer`](#unprovenoffer) |
| `fallible?` | [`UnprovenOffer`](#unprovenoffer) |
| `intent?` | [`UnprovenIntent`](#unprovenintent) |

###### Returns

[`UnprovenTransaction`](#unproventransaction)

##### fromPartsRandomized()

```ts
static fromPartsRandomized(
   network_id, 
   guaranteed?, 
   fallible?, 
   intent?
): UnprovenTransaction;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2472

Creates a transaction from its parts, randomizing the segment ID to better
allow merging.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `network_id` | `string` |
| `guaranteed?` | [`UnprovenOffer`](#unprovenoffer) |
| `fallible?` | [`UnprovenOffer`](#unprovenoffer) |
| `intent?` | [`UnprovenIntent`](#unprovenintent) |

###### Returns

[`UnprovenTransaction`](#unproventransaction)

##### fromRewards()

```ts
static fromRewards<S>(rewards): Transaction<S, PreProof, Binding>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2478

Creates a rewards claim transaction, the funds claimed must have been
legitimately rewarded previously.

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-s-6"></a> `S` *extends* [`Signaturish`](#signaturish) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `rewards` | [`ClaimRewardsTransaction`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\<`S`\> |

###### Returns

[`Transaction`](#transaction)\<`S`, [`PreProof`](#preproof), [`Binding`](#binding)\>

##### identifiers()

```ts
identifiers(): string[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2576

Returns the set of identifiers contained within this transaction. Any of
these *may* be used to watch for a specific transaction.

###### Returns

`string`[]

##### imbalances()

```ts
imbalances(segment, fees?): Map<TokenType, bigint>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2602

For given fees, and a given section (guaranteed/fallible), what the
surplus or deficit of this transaction in any token type is.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `segment` | `number` |
| `fees?` | `bigint` |

###### Returns

`Map`\<[`TokenType`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9), `bigint`\>

###### Throws

If `segment` is not a valid segment ID

##### merge()

```ts
merge(other): Transaction<S, P, B>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2584

Merges this transaction with another

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `other` | [`Transaction`](#transaction)\<`S`, `P`, `B`\> |

###### Returns

[`Transaction`](#transaction)\<`S`, `P`, `B`\>

###### Throws

If both transactions have contract interactions, or they spend the
same coins

##### mockProve()

```ts
mockProve(): Transaction<S, Proof, Binding>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2490

Mocks proving, producing a 'proven' transaction that, while it will
*not* verify, is accurate for fee computation purposes.

Due to the variability in proof sizes, this *only* works for transactions
that do not contain unproven contract calls.

###### Returns

[`Transaction`](#transaction)\<`S`, [`Proof`](#proof-1), [`Binding`](#binding)\>

###### Throws

If called on bound, proven, or proof-erased transactions, or if the
transaction contains unproven contract calls.

##### prove()

```ts
prove(provider, cost_model): Promise<Transaction<S, Proof, B>>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2497

Proves the transaction, with access to a low-level proving provider.
This may *only* be called for `P = PreProof`.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `provider` | [`ProvingProvider`](#provingprovider) |
| `cost_model` | [`CostModel`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |

###### Returns

`Promise`\<[`Transaction`](#transaction)\<`S`, [`Proof`](#proof-1), `B`\>\>

###### Throws

If called on bound, proven, or proof-erased transactions.

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2586

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2626

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

##### transactionHash()

```ts
transactionHash(): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2570

Returns the hash associated with this transaction. Due to the ability to
merge transactions, this should not be used to watch for a specific
transaction.

###### Returns

`string`

##### wellFormed()

```ts
wellFormed(
   ref_state, 
   strictness, 
   tblock
): VerifiedTransaction;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2563

Tests well-formedness criteria, optionally including transaction balancing

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ref_state` | [`LedgerState`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |
| `strictness` | [`WellFormedStrictness`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) |
| `tblock` | `Date` |

###### Returns

[`VerifiedTransaction`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)

###### Throws

If the transaction is not well-formed for any reason

***

### Transcript

```ts
type Transcript<R> = object;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:276

A transcript of operations, to be recorded in a transaction

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-r"></a> `R` |

#### Properties

##### effects

```ts
effects: Effects;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:286

The effects of the transcript, which are checked before execution, and
must match those constructed by [program](#program)

##### gas

```ts
gas: RunningCost;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:281

The execution budget for this transcript, which [program](#program) must not
exceed

##### program

```ts
program: Op<R>[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:290

The sequence of operations that this transcript captured

***

### tryConvert

```ts
const tryConvert: <A>(message, evaluate) => Effect.Effect<A, ContractRuntimeError>;
```

Defined in: [compact-js/src/effect/internal/boundary.ts:60](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/boundary.ts#L60)

Wraps a call across a WASM boundary so that a rejection becomes a typed failure rather than a
defect.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-__typea"></a> `A` |

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `message` | `string` | A message describing the operation, used as the failure's message. |
| `evaluate` | () => `A` *extends* `PromiseLike`\<`unknown`\> ? `never` : `A` | A synchronous thunk that performs the boundary call. |

#### Returns

[`Effect.Effect`](https://effect.website/docs)\<`A`, [`ContractRuntimeError`](ContractRuntimeError.md#contractruntimeerror)\>

An `Effect` that yields the result of `evaluate`, failing with a
[ContractRuntimeError.ContractRuntimeError](ContractRuntimeError.md#contractruntimeerror) if the boundary rejects it.

#### Remarks

Both era seams need this, and it lives above both rather than in either. The dependency between
the facades runs one way — `Ledger` imports `CompactRuntime` (it is where the two era-paired
halves meet), not the reverse — so a wrapper owned by `Ledger` would make `CompactRuntime`'s
import of it a cycle. Owning it in `CompactRuntime` would not cycle, but it would route every
*ledger* rejection through the runtime facade and make the runtime seam load-bearing for the
ledger one, which is the layering the two-seam split exists to avoid. Each facade re-exports it
under the name that documents its own package's failure mode — `Ledger.tryConvert` and
`CompactRuntime.tryRuntime` — so there is exactly one copy of the boundary handling.

Every ledger and compact-runtime binding signals rejection by throwing. A throw evaluated in an
`Effect.gen` body (or a bare `Effect.map` callback) is a defect, and a defect escapes the
caller's declared error channel: a dApp's `catchAll` over `ContractExecutionError` never sees
it, and the CLI — which runs with `disableErrorReporting` — exits non-zero printing nothing at
all.

`evaluate` is constrained to a synchronous thunk. `Effect.try` does not await, so an `async`
thunk would infer `A = Promise<X>`: the effect *succeeds* carrying a pending promise, the
rejection never reaches the error channel, and the caller gets an unhandled rejection plus a
`Promise` where a value was expected — the very defect this function exists to prevent, arrived
at through the wrapper meant to stop it. Use `Effect.tryPromise` for an async boundary call.

***

### UnprovenIntent

```ts
type UnprovenIntent = Intent<SignatureEnabled, PreProof, PreBinding>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1279

A type representing an intent that has not been proven yet.

***

### UnprovenOffer

```ts
type UnprovenOffer = ZswapOffer<PreProof>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:1274

A type representing an offer that has not been proven yet.

***

### UnprovenTransaction

```ts
type UnprovenTransaction = Transaction<SignatureEnabled, PreProof, PreBinding>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:3426

A transaction that has not yet been proven.

***

### UnshieldedOffer

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2163

An unshielded offer consists of inputs, outputs, and signatures that
authorize the inputs. The data the signatures sign is provided by [Intent.signatureData](#signaturedata).

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-s-7"></a> `S` *extends* [`Signaturish`](#signaturish) |

#### Properties

##### inputs

```ts
readonly inputs: UtxoSpend[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2174

##### outputs

```ts
readonly outputs: UtxoOutput[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2175

##### signatures

```ts
readonly signatures: S[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2176

#### Methods

##### addSignatures()

```ts
addSignatures(signatures): UnshieldedOffer<S>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2168

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `signatures` | `S`[] |

###### Returns

[`UnshieldedOffer`](#unshieldedoffer)\<`S`\>

##### eraseSignatures()

```ts
eraseSignatures(): UnshieldedOffer<SignatureErased>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2170

###### Returns

[`UnshieldedOffer`](#unshieldedoffer)\<[`SignatureErased`](#signatureerased)\>

##### new()

```ts
static new(
   inputs, 
   outputs, 
   signatures
): UnshieldedOffer<SignatureEnabled>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2166

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `inputs` | [`UtxoSpend`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)[] |
| `outputs` | [`UtxoOutput`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)[] |
| `signatures` | [`SignatureEnabled`](#signatureenabled)[] |

###### Returns

[`UnshieldedOffer`](#unshieldedoffer)\<[`SignatureEnabled`](#signatureenabled)\>

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2172

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### VerifierKeyInsert

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2276

An update instruction to insert a verifier key at a specific operation and
version.

#### Constructors

##### Constructor

```ts
new VerifierKeyInsert(operation, vk): VerifierKeyInsert;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2277

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `operation` | `string` \| `Uint8Array`\<`ArrayBufferLike`\> |
| `vk` | [`ContractOperationVersionedVerifierKey`](#contractoperationversionedverifierkey) |

###### Returns

[`VerifierKeyInsert`](#verifierkeyinsert)

#### Properties

##### operation

```ts
readonly operation: string | Uint8Array<ArrayBufferLike>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2279

##### vk

```ts
readonly vk: ContractOperationVersionedVerifierKey;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2280

#### Methods

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2282

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### VerifierKeyRemove

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2263

An update instruction to remove a verifier key of a specific operation and
version.

#### Constructors

##### Constructor

```ts
new VerifierKeyRemove(operation, version): VerifierKeyRemove;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2264

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `operation` | `string` \| `Uint8Array`\<`ArrayBufferLike`\> |
| `version` | [`ContractOperationVersion`](#contractoperationversion) |

###### Returns

[`VerifierKeyRemove`](#verifierkeyremove)

#### Properties

##### operation

```ts
readonly operation: string | Uint8Array<ArrayBufferLike>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2266

##### version

```ts
readonly version: ContractOperationVersion;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2267

#### Methods

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:2269

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### ZswapOffer

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:3354

A full Zswap offer; the zswap part of a transaction

Consists of sets of [ZswapInput](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)s, [ZswapOutput](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)s, and [ZswapTransient](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)s,
as well as a [deltas](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) vector of the transaction value

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-p-8"></a> `P` *extends* [`Proofish`](#proofish) |

#### Properties

##### deltas

```ts
readonly deltas: Map<string, bigint>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:3395

The value of this offer for each token type; note that this may be
negative

This is input coin values - output coin values, for value vectors

##### inputs

```ts
readonly inputs: ZswapInput<P>[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:3399

The inputs this offer is composed of

##### outputs

```ts
readonly outputs: ZswapOutput<P>[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:3403

The outputs this offer is composed of

##### transients

```ts
readonly transients: ZswapTransient<P>[];
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:3407

The transients this offer is composed of

#### Methods

##### deserialize()

```ts
static deserialize<P>(markerP, raw): ZswapOffer<P>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:3385

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-p-9"></a> `P` *extends* [`Proofish`](#proofish) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `markerP` | `P`\[`"instance"`\] |
| `raw` | `Uint8Array` |

###### Returns

[`ZswapOffer`](#zswapoffer)\<`P`\>

##### fromInput()

```ts
static fromInput<P>(
   input, 
   type_?, 
   value?
): ZswapOffer<P>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:3363

Creates a singleton offer, from an [ZswapInput](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) and its value
vector

The `type_` and `value` parameters are deprecated and will be ignored.

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-p-10"></a> `P` *extends* [`Proofish`](#proofish) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | [`ZswapInput`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\<`P`\> |
| `type_?` | `string` |
| `value?` | `bigint` |

###### Returns

[`ZswapOffer`](#zswapoffer)\<`P`\>

##### fromOutput()

```ts
static fromOutput<P>(
   output, 
   type_?, 
   value?
): ZswapOffer<P>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:3371

Creates a singleton offer, from an [ZswapOutput](https://www.npmjs.com/package/@midnightntwrk/ledger-v9) and its value
vector

The `type_` and `value` parameters are deprecated and will be ignored.

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-p-11"></a> `P` *extends* [`Proofish`](#proofish) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `output` | [`ZswapOutput`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\<`P`\> |
| `type_?` | `string` |
| `value?` | `bigint` |

###### Returns

[`ZswapOffer`](#zswapoffer)\<`P`\>

##### fromTransient()

```ts
static fromTransient<P>(transient): ZswapOffer<P>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:3376

Creates a singleton offer, from a [ZswapTransient](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-p-12"></a> `P` *extends* [`Proofish`](#proofish) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `transient` | [`ZswapTransient`](https://www.npmjs.com/package/@midnightntwrk/ledger-v9)\<`P`\> |

###### Returns

[`ZswapOffer`](#zswapoffer)\<`P`\>

##### merge()

```ts
merge(other): ZswapOffer<P>;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:3381

Combine this offer with another

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `other` | [`ZswapOffer`](#zswapoffer)\<`P`\> |

###### Returns

[`ZswapOffer`](#zswapoffer)\<`P`\>

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:3383

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/ledger-v9/ledger-v9.d.ts:3387

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`
