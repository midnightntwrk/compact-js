[**@midnightntwrk/compact-js-sources**](../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../modules.md) / [@midnightntwrk/compact-js/effect](../index.md) / CompactRuntime

# CompactRuntime

The **era-neutral** half of the `/effect` surface: the era-free core, plus the members that work
on whichever era this build bound.

## Remarks

Split out from `effect/index.ts` so an era-scoped entry composes only the levels its runtime line
can actually provide (midnight-sdk#387/#388). This barrel is what the *unsuffixed* entry uses:
the three members added below reach `Ledger.js`/`CompactRuntime.js`, so they resolve through each
seam's `current.ts` and describe the build's bound era rather than a named one.

An era-pinned entry therefore composes `eraFreeSurface.ts` plus its **own** binding, not this
module — see `src/v8/effect.ts` and `src/v9/effect.ts`. Re-exporting this barrel from `/v8` would
hand back ledger-9-bound objects from a path named v8, and re-exporting it from `/v9` is what
previously made `/v9` an alias that silently followed an era swap.

#388 requires that a member which cannot exist on an older era is *absent* from that era's entry
rather than present and failing at run time. The contract-event modules are absent from every
barrel here and live in `contractEventsSurface.ts`, composed only by entries whose era can emit
events. `LedgerEra.test.ts` asserts both halves of that.

Internal by design: consumers reach these through `@midnightntwrk/compact-js/effect` or an
era-pinned entry, and `package.json` `exports` blocks `./effect/internal/*` with `null`. The
era entry files under the `src/v<N>` directories are package-internal source, so they may
import it.

Keep alphabetized, matching `effect/index.ts`.

No internal-marker JSDoc tag — see `eraFreeSurface.ts` for why a module docblock must not carry
one here.

## constructors

### makeSampleSigningKey()

```ts
function makeSampleSigningKey(kind): SigningKey;
```

Defined in: [compact-js/src/effect/internal/runtime/v0\_22.ts:126](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/runtime/v0_22.ts#L126)

Samples a fresh signing key for `kind`.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `kind` | `"schnorr"` \| `"ecdsa"` |

#### Returns

[`SigningKey`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4)

#### Remarks

A thin pass-through on this line: onchain-runtime-v4 keys are already tagged (`{ tag, value }`)
and `sampleSigningKey` already takes the scheme. The wrapper exists so the *older* line can
present the same shape — see `v0_16.ts`, where the underlying call takes no argument and returns
a bare hex string — and so era-neutral code reads `.value` without branching.

## combinators

### tryRuntime

```ts
const tryRuntime: <A>(message, evaluate) => Effect.Effect<A, ContractRuntimeError> = boundary.tryBoundary;
```

Defined in: [compact-js/src/effect/CompactRuntime.ts:94](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/CompactRuntime.ts#L94)

Wraps a call across the compact-runtime (WASM) boundary so that a rejection becomes a typed
failure rather than a defect.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-__typea"></a> `A` |

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `message` | `string` | A message describing the operation, used as the failure's message. |
| `evaluate` | () => `A` *extends* `PromiseLike`\<`unknown`\> ? `never` : `A` | A thunk that performs the runtime call. |

#### Returns

[`Effect.Effect`](https://effect.website/docs)\<`A`, [`ContractRuntimeError`](ContractRuntimeError.md#contractruntimeerror)\>

An `Effect` that yields the result of `evaluate`, failing with a
[ContractRuntimeError.ContractRuntimeError](ContractRuntimeError.md#contractruntimeerror) if the runtime rejects it.

#### Remarks

Routing a call through this facade makes it *look* protected without making it so: the seam only
changes where the binding is resolved, and compact-runtime still signals rejection by throwing.
A throw evaluated in an `Effect.gen` body is a defect, which escapes the caller's declared error
channel — `ContractExecutable.circuit`'s `ContractExecutionError` becomes unsound at that point,
and the CLI (which runs with `disableErrorReporting`) exits non-zero printing nothing at all.
Every runtime call is held in the error channel one of three ways: inside an
`Effect.try`/`Effect.tryPromise` callback, through this wrapper, or — in `ContractExecutable`'s
synchronous `Either`-returning maintenance helpers, which have no `Effect` to wrap — inside a
plain `try`/`catch` yielding a `ContractConfigurationError`. Reach for this one by default; the
third applies only where the surrounding function is not an `Effect`.

This is the ledger seam's [Ledger.tryConvert](Ledger.md#tryconvert) under the name the runtime side knows it by
— one copy of the boundary handling, shared (see `internal/boundary.ts` for why it lives above
both facades rather than in either).

## conversions

### signingKeyHex()

```ts
function signingKeyHex(key): string;
```

Defined in: [compact-js/src/effect/internal/runtime/v0\_22.ts:229](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/runtime/v0_22.ts#L229)

Extracts the hex value of a ledger 9 era signing key.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | [`SigningKey`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4) |

#### Returns

`string`

#### Remarks

onchain-runtime-v4 keys are tagged, so the hex lives under `value`. The 0.16 binding's
counterpart is the identity, its keys being bare hex strings already.

## execution

### CallTraceEntry

```ts
type CallTraceEntry = CallProofDataView<QueryContext, AlignedValue, Op<AlignedValue>, EncodedZswapLocalState, CommunicationCommitmentData>;
```

Defined in: [compact-js/src/effect/internal/runtime/v0\_22.ts:129](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/runtime/v0_22.ts#L129)

This line's instantiation of the era-neutral call-trace entry.

***

### createExecutionContext()

```ts
function createExecutionContext<PS>(params): CircuitContext<PS>;
```

Defined in: [compact-js/src/effect/internal/runtime/v0\_22.ts:164](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/runtime/v0_22.ts#L164)

Builds a circuit-execution context for this line.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-ps-4"></a> `PS` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `params` | [`ExecutionContextParams`](https://github.com/midnightntwrk/compact-js)\<`PS`, [`ContractState`](#contractstate), [`EncodedZswapLocalState`](#encodedzswaplocalstate), [`ContractStateProvider`](#contractstateprovider), [`ContractModuleProvider`](#contractmoduleprovider)\> |

#### Returns

[`CircuitContext`](#circuitcontext)\<`PS`\>

#### Remarks

A direct pass-through: 0.22 *is* the call-tree model the era-neutral view is modelled on, so this
only renames parameters into `createCircuitContext`'s options and pairs the two providers into
its `crossContract`. The one gap, `costModel`, keeps the runtime's own default. `costModel` is not
one a caller could fill: `CostModel` has a private constructor and one static factory, whose
result *is* that default.

#### Throws

If exactly one provider is supplied. The runtime would accept half a pair and fail only
at the first cross-contract call, far from the caller that dropped the other half.

***

### Execution

```ts
type Execution<Result, PrivateState> = ExecutionView<Result, PrivateState, CallTraceEntry, EncodedZswapLocalState | undefined, LogEvent, Record<string, RunningCost>>;
```

Defined in: [compact-js/src/effect/internal/runtime/v0\_22.ts:138](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/runtime/v0_22.ts#L138)

This line's instantiation of the era-neutral execution view.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-result"></a> `Result` |
| <a id="type-parameter-privatestate"></a> `PrivateState` |

***

### readExecution()

```ts
function readExecution<Result, PS>(results): Execution<Result, PS | undefined>;
```

Defined in: [compact-js/src/effect/internal/runtime/v0\_22.ts:201](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/runtime/v0_22.ts#L201)

Projects this line's circuit results into the era-neutral execution view.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-result-1"></a> `Result` |
| <a id="type-parameter-ps-5"></a> `PS` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `results` | [`CircuitResults`](#circuitresults)\<`PS`, `Result`\> |

#### Returns

[`Execution`](#execution)\<`Result`, `PS` \| `undefined`\>

#### Remarks

Also a pass-through: the trace, root private state, root zswap state and event list are all
already on the 0.22 context. `zswapLocalState` is asserted non-`undefined` by the caller, which
owns the typed failure — this function stays total.

## era

### line

```ts
const line: "0.22";
```

Defined in: [compact-js/src/effect/internal/runtime/v0\_22.ts:113](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/runtime/v0_22.ts#L113)

The compact-runtime line this binding targets. Read by the era-pairing check rather than
hard-coded at any call site, so a runtime swap is a one-line edit here plus `current.ts`.

`as const satisfies` rather than a `: RuntimeLine` annotation, matching the ledger twin
(`internal/ledger/v9.ts`): an annotation widens `typeof CompactRuntime.line` to the whole union
at every consumer and in the emitted `.d.ts`, which forecloses any compile-time use of the
pairing. The two coincide while the union is a singleton and stop coinciding the moment a second
line is bound.

***

### RuntimeLine

```ts
type RuntimeLine = EraPairing[LedgerMajor];
```

Defined in: [compact-js/src/effect/internal/era.ts:81](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/internal/era.ts#L81)

The `@midnight-ntwrk/compact-runtime` lines this codebase has a runtime binding for. Derived
from [EraPairing](https://github.com/midnightntwrk/compact-js) rather than written out, so the set of lines and the ledger↔runtime
pairing cannot drift apart.

## Other

### AlignedValue

```ts
type AlignedValue = object;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:21

An onchain data value, in field-aligned binary format, annotated with its
alignment.

#### Properties

##### alignment

```ts
alignment: Alignment;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:21

##### value

```ts
value: Value;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:21

***

### CallContext

```ts
type CallContext = object;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:299

The context information of a call provided to the VM.

#### Properties

##### balance

```ts
balance: Map<TokenType, bigint>;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:321

The balances held by the called contract at the time it was called.

##### caller?

```ts
caller?: PublicAddress;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:325

A public address identifying an entity.

##### comIndices

```ts
comIndices: Map<CoinCommitment, number>;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:304

The commitment indices map accessible to the contract.

##### lastBlockTime

```ts
lastBlockTime: bigint;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:329

The [secondsSinceEpoch](#secondssinceepoch) of the previous block

##### ownAddress

```ts
ownAddress: ContractAddress;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:300

##### parentBlockHash

```ts
parentBlockHash: string;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:317

The hash of the block prior to this transaction, as a hex-encoded string

##### secondsSinceEpoch

```ts
secondsSinceEpoch: bigint;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:308

The seconds since the UNIX epoch that have elapsed

##### secondsSinceEpochErr

```ts
secondsSinceEpochErr: number;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:313

The maximum error on [secondsSinceEpoch](#secondssinceepoch) that should occur, as a
positive seconds value

***

### CallProofData

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:16

#### Extends

- `ProofData`

#### Properties

##### circuitId

```ts
circuitId: string;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:20

The ID of the circuit that was called.

##### commCommData?

```ts
commCommData?: CommunicationCommitmentData;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:41

Data included by the parent call only if this was a sub-call

##### contractAddress

```ts
contractAddress: string;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:24

The address of the contract defining the circuit for which this proof data is pertinent.

##### finalQueryContext

```ts
finalQueryContext: QueryContext;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:32

The ledger state of the contract when the circuit finished.

##### initialQueryContext

```ts
initialQueryContext: QueryContext;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:28

The ledger state of the contract before the circuit was called.

##### input

```ts
input: AlignedValue;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/proof-data.d.ts:9

The inputs to a circuit

###### Inherited from

`ProofData.input`

##### output

```ts
output: AlignedValue;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/proof-data.d.ts:26

The outputs from a circuit

###### Inherited from

`ProofData.output`

##### privateTranscriptOutputs

```ts
privateTranscriptOutputs: AlignedValue[];
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/proof-data.d.ts:17

The transcript of the witness call outputs

###### Inherited from

`ProofData.privateTranscriptOutputs`

##### publicTranscript

```ts
publicTranscript: Op<AlignedValue>[];
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/proof-data.d.ts:13

The public transcript of operations

###### Inherited from

`ProofData.publicTranscript`

##### zswapLocalState

```ts
zswapLocalState: EncodedZswapLocalState;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:37

The shielded coins this contract consumed and produced. Recorded per call, not just for the
root, so an input or output can be attributed to the contract that made it.

***

### CircuitContext

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:100

The external information accessible from within a Compact circuit call

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-ps"></a> `PS` | `any` |

#### Properties

##### activeContracts?

```ts
activeContracts?: Set<string>;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:153

The contract addresses currently executing: the entry contract, plus every callee whose call
has not returned. Shared by reference across the call tree, so crossContractCall can
reject re-entry (`A -> A`, `A -> B -> A`) from any depth.

##### callContext

```ts
callContext: CallContext<PS>;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:104

The context for the current call.

##### callProofDataTrace

```ts
callProofDataTrace: CallProofDataTrace;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:134

Sequence of calls made during the execution of the circuit (including the call for the root circuit).

##### contractStates?

```ts
contractStates?: Record<string, ContractState>;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:126

The deployed state of every cross-contract callee, keyed by address and filled on first
resolution. The cached query context keeps only ledger data, so this is where a callee's
verifier keys are read from, for any of its circuits and on every call. The entry contract is
always on the call stack, so the re-entrancy guard keeps it out of callee position and it never
appears here.

##### costModel

```ts
costModel: CostModel;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:130

The cost model to use for the execution.

##### events

```ts
events: LogEvent[];
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:158

Events the VM emitted from `log` operations, each tagged with the contract that emitted it.
One list for the whole call tree, threaded like [callProofDataTrace](#callproofdatatrace).

##### gasCosts

```ts
gasCosts: Record<ocrt.ContractAddress, RunningCost>;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:112

The current gas costs for every contract in the call tree.

##### gasLimit?

```ts
gasLimit?: RunningCost;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:138

The gas limit for this circuit.

##### moduleProvider?

```ts
moduleProvider?: ContractModuleProvider;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:147

The [ContractModuleProvider](#contractmoduleprovider). Absent unless the execution can make cross-contract calls;
reaching crossContractCall without one is a `ModuleProviderAbsent` failure.

##### queryContexts

```ts
queryContexts: Record<ocrt.ContractAddress, QueryContext>;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:108

The current query context of every contract in the call tree.

##### stateProvider?

```ts
stateProvider?: ContractStateProvider;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:142

Can fetch the current state of a contract from the blockchain.

##### zswapLocalStates

```ts
zswapLocalStates: Record<ocrt.ContractAddress, EncodedZswapLocalState>;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:118

The current Zswap local state of every contract in the call tree, keyed like
[queryContexts](#querycontexts). Each contract has its own `currentIndex`, `inputs` and `outputs`; only
the submitter's `coinPublicKey` is shared, since one wallet pays for the transaction.

***

### CircuitResults

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:220

The results of the call to a Compact circuit

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-ps-1"></a> `PS` | `any` |
| <a id="type-parameter-r"></a> `R` | `any` |

#### Properties

##### context

```ts
context: CircuitContext<PS>;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:229

The updated context after the circuit execution, that can be used to
inform further runs

##### gasCost

```ts
gasCost: RunningCost;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:233

The gas consumption of the circuit execution

##### result

```ts
result: R;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:224

The primary result, as returned from Compact

***

### CoinCommitment

```ts
type CoinCommitment = string;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:29

A Zswap coin commitment, as a hex-encoded 256-bit bitstring

***

### CommunicationCommitmentData

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:6

#### Properties

##### commComm

```ts
commComm: string;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:10

Communication commitment computed by the parent.

##### commCommRand

```ts
commCommRand: string;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:14

Randomness used by the parent in the commitment.

***

### CompactError

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/error.d.ts:4

An error originating from code generated by the Compact compiler

#### Extends

- `Error`

#### Constructors

##### Constructor

```ts
new CompactError(msg): CompactError;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/error.d.ts:6

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `msg` | `string` |

###### Returns

[`CompactError`](#compacterror)

###### Overrides

`Error.constructor`

#### Properties

##### cause?

```ts
cause?: unknown;
```

Defined in: node\_modules/typescript/lib/lib.es2022.error.d.ts:24

###### Inherited from

`Error.cause`

##### isCompactError

```ts
readonly isCompactError: true = true;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/error.d.ts:5

##### message

```ts
message: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1075

###### Inherited from

`Error.message`

##### name

```ts
name: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1074

###### Inherited from

`Error.name`

##### stack?

```ts
stack?: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1076

###### Inherited from

`Error.stack`

##### stackTraceLimit

```ts
static stackTraceLimit: number;
```

Defined in: node\_modules/@types/node/globals.d.ts:67

The `Error.stackTraceLimit` property specifies the number of stack frames
collected by a stack trace (whether generated by `new Error().stack` or
`Error.captureStackTrace(obj)`).

The default value is `10` but may be set to any valid JavaScript number. Changes
will affect any stack trace captured _after_ the value has been changed.

If set to a non-number value, or set to a negative number, stack traces will
not capture any frames.

###### Inherited from

`Error.stackTraceLimit`

#### Methods

##### captureStackTrace()

```ts
static captureStackTrace(targetObject, constructorOpt?): void;
```

Defined in: node\_modules/@types/node/globals.d.ts:51

Creates a `.stack` property on `targetObject`, which when accessed returns
a string representing the location in the code at which
`Error.captureStackTrace()` was called.

```js
const myObject = {};
Error.captureStackTrace(myObject);
myObject.stack;  // Similar to `new Error().stack`
```

The first line of the trace will be prefixed with
`${myObject.name}: ${myObject.message}`.

The optional `constructorOpt` argument accepts a function. If given, all frames
above `constructorOpt`, including `constructorOpt`, will be omitted from the
generated stack trace.

The `constructorOpt` argument is useful for hiding implementation
details of error generation from the user. For instance:

```js
function a() {
  b();
}

function b() {
  c();
}

function c() {
  // Create an error without stack trace to avoid calculating the stack trace twice.
  const { stackTraceLimit } = Error;
  Error.stackTraceLimit = 0;
  const error = new Error();
  Error.stackTraceLimit = stackTraceLimit;

  // Capture the stack trace above function b
  Error.captureStackTrace(error, b); // Neither function c, nor b is included in the stack trace
  throw error;
}

a();
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `targetObject` | `object` |
| `constructorOpt?` | `Function` |

###### Returns

`void`

###### Inherited from

`Error.captureStackTrace`

##### is()

```ts
static is(u): u is CompactError;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/error.d.ts:12

Recognizes instances across copies of this package, subclasses included, where `instanceof`
would not: a generated contract module resolves the runtime from its own location, so the copy
that throws is not the copy an application catches with.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `u` | `unknown` |

###### Returns

`u is CompactError`

##### prepareStackTrace()

```ts
static prepareStackTrace(err, stackTraces): any;
```

Defined in: node\_modules/@types/node/globals.d.ts:55

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `err` | `Error` |
| `stackTraces` | `CallSite`[] |

###### Returns

`any`

###### See

https://v8.dev/docs/stack-trace-api#customizing-stack-traces

###### Inherited from

`Error.prepareStackTrace`

***

### ConstructorContext

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/constructor-context.d.ts:6

Passed to the constructor of a contract. Used to compute the contract's initial ledger state.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-ps-2"></a> `PS` | `any` |

#### Properties

##### initialPrivateState

```ts
initialPrivateState: PS;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/constructor-context.d.ts:10

The private state we would like to use to execute the contract's constructor.

##### initialZswapLocalState

```ts
initialZswapLocalState: EncodedZswapLocalState;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/constructor-context.d.ts:14

An initial (usually empty) Zswap local state to use to execute the contract's constructor.

***

### ConstructorResult

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/constructor-context.d.ts:26

The result of executing a contract constructor.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-ps-3"></a> `PS` | `any` |

#### Properties

##### currentContractState

```ts
currentContractState: ContractState;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/constructor-context.d.ts:30

The contract's initial ledger (public state).

##### currentPrivateState

```ts
currentPrivateState: PS;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/constructor-context.d.ts:34

The contract's initial private state. Potentially different from the private state passed in [ConstructorContext](#constructorcontext).

##### currentZswapLocalState

```ts
currentZswapLocalState: EncodedZswapLocalState;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/constructor-context.d.ts:38

The contract's initial Zswap local state. Potentially includes outputs created in the contract's constructor.

***

### ContractMaintenanceAuthority

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:769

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

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:779

Constructs a new authority from its components

If not supplied, `counter` will default to `0n`. Values should be
non-negative, and at most 2^32 - 1.

At deployment, `counter` must be `0n`, and any subsequent update should
set counter to exactly one greater than the current value.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `committee` | [`SignatureVerifyingKey`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4)[] |
| `threshold` | `number` |
| `counter?` | `bigint` |

###### Returns

[`ContractMaintenanceAuthority`](#contractmaintenanceauthority)

#### Properties

##### committee

```ts
readonly committee: SignatureVerifyingKey[];
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:784

The committee public keys

##### counter

```ts
readonly counter: bigint;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:792

The replay protection counter

##### threshold

```ts
readonly threshold: number;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:788

How many keys must sign rule changes

#### Methods

##### deserialize()

```ts
static deserialize(raw): ContractMaintenanceAuthority;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:796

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

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:794

###### Returns

`Uint8Array`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:798

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### ContractModuleProvider

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/providers.d.ts:23

A user-provided lookup from a cross-contract callee's address to the module implementing the
contract deployed there.

`resolve` is synchronous and total: loading is deferred into the thunk, and an address with no
binding returns `undefined` rather than throwing, so the runtime classifies every failure of this
seam and an application sees one vocabulary rather than one per provider. Calling a circuit the
contract type never declared is not one of them — that is the caller's own source disagreeing
with itself, which compilation should have refused, and it throws a plain `CompactError`.

#### Methods

##### resolve()

```ts
resolve(calleeAddress): ModuleThunk | undefined;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/providers.d.ts:24

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `calleeAddress` | `string` |

###### Returns

[`ModuleThunk`](#modulethunk) \| `undefined`

***

### ContractState

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:808

The state of a contract, consisting primarily of the [data](#data) accessible
directly to the contract, and the map of [ContractOperation](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4)s that can
be called on it, the keys of which can be accessed with [operations](#operations),
and the individual operations can be read with [operation](#operation) and written
to with [setOperation](#setoperation).

#### Constructors

##### Constructor

```ts
new ContractState(): ContractState;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:812

Creates a blank contract state

###### Returns

[`ContractState`](#contractstate)

#### Properties

##### balance

```ts
balance: Map<TokenType, bigint>;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:852

The public balances held by this contract

##### data

```ts
data: ChargedState;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:844

The current value of the primary state of the contract

##### maintenanceAuthority

```ts
maintenanceAuthority: ContractMaintenanceAuthority;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:848

The maintenance authority associated with this contract

#### Methods

##### deserialize()

```ts
static deserialize(raw): ContractState;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:837

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `raw` | `Uint8Array` |

###### Returns

[`ContractState`](#contractstate)

##### operation()

```ts
operation(operation): 
  | ContractOperation
  | undefined;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:822

Get the operation at a specific entry point name

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `operation` | `string` \| `Uint8Array`\<`ArrayBufferLike`\> |

###### Returns

  \| [`ContractOperation`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4)
  \| `undefined`

##### operations()

```ts
operations(): (string | Uint8Array<ArrayBufferLike>)[];
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:817

Return a list of the entry points currently registered on this contract

###### Returns

(`string` \| `Uint8Array`\<`ArrayBufferLike`\>)[]

##### query()

```ts
query(query, cost_model): GatherResult[];
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:833

Runs a series of operations against the current state, and returns the
results

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `query` | [`Op`](#op)\<`null`\>[] |
| `cost_model` | [`CostModel`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4) |

###### Returns

[`GatherResult`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4)[]

##### serialize()

```ts
serialize(): Uint8Array;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:835

###### Returns

`Uint8Array`

##### setOperation()

```ts
setOperation(operation, value): void;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:827

Set a specific entry point name to contain a given operation

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `operation` | `string` \| `Uint8Array`\<`ArrayBufferLike`\> |
| `value` | [`ContractOperation`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4) |

###### Returns

`void`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:839

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `compact?` | `boolean` |

###### Returns

`string`

***

### ContractStateProvider

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/providers.d.ts:8

A user-provided fetch of a contract's public state at a block hash, used only for cross-contract
call targets. The state returned must be post-block-evaluation; `blockHash` is the
`parentBlockHash` from the circuit context.

#### Methods

##### getContractState()

```ts
getContractState(blockHash, address): Promise<ContractState | undefined>;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/providers.d.ts:9

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `blockHash` | `string` |
| `address` | `string` |

###### Returns

`Promise`\<[`ContractState`](#contractstate) \| `undefined`\>

***

### createCircuitContext

```ts
const createCircuitContext: <PS>({ circuitId, contractAddress: suppliedAddress, coinPublicKeyOrZswapState, contractState, privateState, gasLimit, costModel, time, parentBlockHash, crossContract, }) => CircuitContext<PS>;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:199

Entry point for constructing the [CircuitContext](#circuitcontext) to pass as an argument to a circuit. Always
use this function to set up the initial circuit context.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-__typeps"></a> `PS` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `{ circuitId, contractAddress: suppliedAddress, coinPublicKeyOrZswapState, contractState, privateState, gasLimit, costModel, time, parentBlockHash, crossContract, }` | `CircuitContextOptions`\<`PS`\> |

#### Returns

[`CircuitContext`](#circuitcontext)\<`PS`\>

***

### createConstructorContext

```ts
const createConstructorContext: <PS>(initialPrivateState, coinPublicKey) => ConstructorContext<PS>;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/constructor-context.d.ts:22

Creates a new [ConstructorContext](#constructorcontext) with the given initial private state and an empty Zswap local state.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-__typeps-1"></a> `PS` |

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `initialPrivateState` | `PS` | The private state to use to execute the contract's constructor. |
| `coinPublicKey` | \| [`ocrt.CoinPublicKey`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4) \| `EncodedCoinPublicKey` | The Zswap coin public key of the user executing the contract. |

#### Returns

[`ConstructorContext`](#constructorcontext)\<`PS`\>

***

### decodeZswapLocalState

```ts
const decodeZswapLocalState: (state) => ZswapLocalState;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/zswap.d.ts:158

Converts an [EncodedZswapLocalState](#encodedzswaplocalstate) to a [ZswapLocalState](#zswaplocalstate-1). Used when we need to use data from contract
execution to construct transactions.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `state` | [`EncodedZswapLocalState`](#encodedzswaplocalstate) | The encoded Zswap local state. |

#### Returns

[`ZswapLocalState`](#zswaplocalstate-1)

***

### Effects

```ts
type Effects = object;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:356

The contract-external effects of a transcript.

#### Properties

##### claimedContractCalls

```ts
claimedContractCalls: [bigint, ContractAddress, string, Fr][];
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:379

The contracts called from this contract. The values are, in order:

- The sequence number of this call
- The contract being called
- The entry point being called
- The communications commitment

##### claimedNullifiers

```ts
claimedNullifiers: Nullifier[];
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:360

The nullifiers (spends) this contract call requires

##### claimedShieldedReceives

```ts
claimedShieldedReceives: CoinCommitment[];
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:365

The coin commitments (outputs) this contract call requires, as coins
received

##### claimedShieldedSpends

```ts
claimedShieldedSpends: CoinCommitment[];
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:370

The coin commitments (outputs) this contract call requires, as coins
sent

##### claimedUnshieldedSpends

```ts
claimedUnshieldedSpends: Map<[TokenType, PublicAddress], bigint>;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:401

The unshielded UTXO outputs this contract expects to be present.

##### shieldedMints

```ts
shieldedMints: Map<string, bigint>;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:384

The shielded tokens minted in this call, as a map from hex-encoded 256-bit domain
separators to unsigned 64-bit integers.

##### unshieldedInputs

```ts
unshieldedInputs: Map<TokenType, bigint>;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:393

The unshielded inputs this contract expects.

##### unshieldedMints

```ts
unshieldedMints: Map<string, bigint>;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:389

The unshielded tokens minted in this call, as a map from hex-encoded 256-bit domain
separators to unsigned 64-bit integers.

##### unshieldedOutputs

```ts
unshieldedOutputs: Map<TokenType, bigint>;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:397

The unshielded outputs this contract authorizes.

***

### emptyZswapLocalState

```ts
const emptyZswapLocalState: (coinPublicKey) => EncodedZswapLocalState;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/zswap.d.ts:137

Constructs a new [EncodedZswapLocalState](#encodedzswaplocalstate) with the given coin public key. The result can be used to create a
[ConstructorContext](#constructorcontext).

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `coinPublicKey` | \| [`ocrt.CoinPublicKey`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4) \| `EncodedCoinPublicKey` | The Zswap coin public key of the user executing the circuit. |

#### Returns

[`EncodedZswapLocalState`](#encodedzswaplocalstate)

***

### EncodedStateValue

```ts
type EncodedStateValue = 
  | {
  tag: "null";
}
  | {
  content: AlignedValue;
  tag: "cell";
}
  | {
  content: Map<AlignedValue, EncodedStateValue>;
  tag: "map";
}
  | {
  content: EncodedStateValue[];
  tag: "array";
}
  | {
  content: [number, Map<bigint, [Uint8Array, undefined]>];
  tag: "boundedMerkleTree";
};
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:268

An alternative encoding of [StateValue](#statevalue) for use in [Op](#op) for
technical reasons

***

### EncodedZswapLocalState

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/zswap.d.ts:110

Tracks the coins consumed and produced throughout circuit execution.

#### Properties

##### coinPublicKey

```ts
coinPublicKey: EncodedCoinPublicKey;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/zswap.d.ts:114

The Zswap coin public key of the user executing the circuit.

##### currentIndex

```ts
currentIndex: bigint;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/zswap.d.ts:118

The Merkle tree index of the next coin produced.

##### inputs

```ts
inputs: EncodedQualifiedShieldedCoinInfo[];
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/zswap.d.ts:122

The coins consumed as inputs to the circuit.

##### outputs

```ts
outputs: object[];
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/zswap.d.ts:126

The coins produced as outputs from the circuit.

###### coinInfo

```ts
coinInfo: EncodedShieldedCoinInfo;
```

###### recipient

```ts
recipient: EncodedRecipient;
```

***

### encodeZswapLocalState

```ts
const encodeZswapLocalState: (state) => EncodedZswapLocalState;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/zswap.d.ts:151

Converts a [ZswapLocalState](#zswaplocalstate-1) to an [EncodedZswapLocalState](#encodedzswaplocalstate). Useful for testing.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `state` | [`ZswapLocalState`](#zswaplocalstate-1) | The decoded Zswap local state. |

#### Returns

[`EncodedZswapLocalState`](#encodedzswaplocalstate)

***

### LogEvent

```ts
type LogEvent = Extract<ocrt.GatherResult, {
  tag: "log";
}>["content"] & object;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/circuit-context.d.ts:92

A `GatherResult` narrowed to log emissions, tagged with the address of the contract
that emitted it; `content` is the encoded `VersionedLogItem` array.

#### Type Declaration

##### address

```ts
address: ocrt.ContractAddress;
```

***

### Module

```ts
type Module = object;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/module.d.ts:29

The exports of a generated `contract/index.js` that the runtime needs from a cross-contract
callee. A module missing the data exports predates dynamic resolution.

#### Properties

##### circuitSignatures

```ts
readonly circuitSignatures: CircuitSignatures;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/module.d.ts:34

What this module implements.

##### Contract

```ts
readonly Contract: ContractCtor;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/module.d.ts:30

##### declaredInterfaces

```ts
readonly declaredInterfaces: DeclaredInterfaces;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/module.d.ts:36

The contract types this module itself calls through.

##### expectedVk

```ts
readonly expectedVk: Readonly<Record<CircuitId, string>>;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/module.d.ts:32

Verifier-key fingerprints by external circuit name, compared against what is deployed.

***

### ModuleThunk

```ts
type ModuleThunk = () => Promise<Module>;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/providers.d.ts:12

A deferred load of a generated contract module: evaluated only when a call resolves to it.

#### Returns

`Promise`\<[`Module`](#module)\>

***

### Op

```ts
type Op<R> = 
  | {
  noop: {
     n: number;
  };
}
  | "lt"
  | "eq"
  | "type"
  | "size"
  | "new"
  | "and"
  | "or"
  | "neg"
  | "log"
  | "root"
  | "pop"
  | {
  popeq: {
     cached: boolean;
     result: R;
  };
}
  | {
  addi: {
     immediate: number;
  };
}
  | {
  subi: {
     immediate: number;
  };
}
  | {
  push: {
     storage: boolean;
     value: EncodedStateValue;
  };
}
  | {
  branch: {
     skip: number;
  };
}
  | {
  jmp: {
     skip: number;
  };
}
  | "add"
  | "sub"
  | {
  concat: {
     cached: boolean;
     n: number;
  };
}
  | "member"
  | {
  rem: {
     cached: boolean;
  };
}
  | {
  dup: {
     n: number;
  };
}
  | {
  swap: {
     n: number;
  };
}
  | {
  idx: {
     cached: boolean;
     path: Key[];
     pushPath: boolean;
  };
}
  | {
  ins: {
     cached: boolean;
     n: number;
  };
}
  | "ckpt";
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:216

An individual operation in the onchain VM

#### Type Parameters

| Type Parameter | Description |
| ------ | ------ |
| <a id="type-parameter-r-1"></a> `R` | `null` or [AlignedValue](#alignedvalue), for gathering and verifying mode respectively |

***

### QueryContext

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:860

Provides the information needed to fully process a transaction, including
information about the rest of the transaction, and the state of the chain at
the time of execution.

#### Properties

##### address

```ts
readonly address: string;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:905

The address of the contract

##### block

```ts
block: CallContext;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:909

The block-level information accessible to the contract

##### comIndices

```ts
readonly comIndices: Map<string, bigint>;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:914

The commitment indices map accessible to the contract, primarily via
[qualify](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4)

##### effects

```ts
effects: Effects;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:919

The effects that occurred during execution against this context, should
match those declared in a [Transcript](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4)

##### state

```ts
readonly state: ChargedState;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:923

The current contract state retained in the context

#### Methods

##### insertCommitment()

```ts
insertCommitment(comm, index): QueryContext;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:872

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

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:893

Runs a sequence of operations in gather mode, returning the results of the
gather.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `ops` | [`Op`](#op)\<`null`\>[] |
| `cost_model` | [`CostModel`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4) |
| `gas_limit?` | [`RunningCost`](#runningcost) |

###### Returns

[`QueryResults`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4)

##### runTranscript()

```ts
runTranscript(transcript, cost_model): QueryContext;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:887

Runs a transcript in verifying mode against the current query context,
outputting a new query context, with the [state](#state) and [effects](#effects-1)
from after the execution.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `transcript` | [`Transcript`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4)\<[`AlignedValue`](#alignedvalue)\> |
| `cost_model` | [`CostModel`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4) |

###### Returns

[`QueryContext`](#querycontext)

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:900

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

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:898

Converts the QueryContext to [VmStack](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4).

###### Returns

[`VmStack`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4)

***

### RunningCost

```ts
type RunningCost = object;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:71

A running tally of synthetic resource costs.

#### Properties

##### bytesDeleted

```ts
bytesDeleted: bigint;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:87

The number of (modelled) bytes deleted.

##### bytesWritten

```ts
bytesWritten: bigint;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:83

The number of (modelled) bytes written.

##### computeTime

```ts
computeTime: bigint;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:79

The amount of (modelled) time spent in single-threaded compute, measured in picoseconds.

##### readTime

```ts
readTime: bigint;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:75

The amount of (modelled) time spent reading from disk, measured in picoseconds.

***

### signatureVerifyingKey()

```ts
function signatureVerifyingKey(sk): SignatureVerifyingKey;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:452

Returns the verifying key for a given signing key

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `sk` | [`SigningKey`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4) |

#### Returns

[`SignatureVerifyingKey`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4)

***

### StateValue

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:1067

Represents the core of a contract's state, and recursively represents each
of its components.

There are different *classes* of state values:
- `null`
- Cells of [AlignedValue](#alignedvalue)s
- Maps from [AlignedValue](#alignedvalue)s to state values
- Bounded Merkle trees containing [AlignedValue](#alignedvalue) leaves
- Short (\<= 15 element) arrays of state values

State values are *immutable*, any operations that mutate states will return
a new state instead.

#### Methods

##### arrayPush()

```ts
arrayPush(value): StateValue;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:1082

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

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:1090

###### Returns

[`StateValue`](#statevalue)[] \| `undefined`

##### asBoundedMerkleTree()

```ts
asBoundedMerkleTree(): 
  | StateBoundedMerkleTree
  | undefined;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:1088

###### Returns

  \| [`StateBoundedMerkleTree`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4)
  \| `undefined`

##### asCell()

```ts
asCell(): AlignedValue;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:1084

###### Returns

[`AlignedValue`](#alignedvalue)

##### asMap()

```ts
asMap(): 
  | StateMap
  | undefined;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:1086

###### Returns

  \| [`StateMap`](https://www.npmjs.com/package/@midnightntwrk/onchain-runtime-v4)
  \| `undefined`

##### logSize()

```ts
logSize(): number;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:1092

###### Returns

`number`

##### toString()

```ts
toString(compact?): string;
```

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:1094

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

Defined in: node\_modules/@midnightntwrk/onchain-runtime-v4/onchain-runtime-v4.d.ts:1070

###### Returns

`"cell"` \| `"null"` \| `"map"` \| `"array"` \| `"boundedMerkleTree"`

***

### WitnessContext

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/witness.d.ts:5

The external information accessible from within a Compact witness call

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-l"></a> `L` | `any` |
| <a id="type-parameter-ps-6"></a> `PS` | `any` |

#### Properties

##### contractAddress

```ts
readonly contractAddress: string;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/witness.d.ts:18

The address of the contract being called

##### ledger

```ts
readonly ledger: L;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/witness.d.ts:10

The projected ledger state, if the transaction were to run against the
ledger state as you locally see it currently

##### privateState

```ts
readonly privateState: PS;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/witness.d.ts:14

The current private state for the contract

***

### ZswapLocalState

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/zswap.d.ts:23

Tracks the coins consumed and produced throughout circuit execution.

#### Properties

##### coinPublicKey

```ts
coinPublicKey: string;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/zswap.d.ts:27

The Zswap coin public key of the user executing the circuit.

##### currentIndex

```ts
currentIndex: bigint;
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/zswap.d.ts:31

The Merkle tree index of the next coin produced.

##### inputs

```ts
inputs: QualifiedShieldedCoinInfo[];
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/zswap.d.ts:35

The coins consumed as inputs to the circuit.

##### outputs

```ts
outputs: object[];
```

Defined in: node\_modules/@midnight-ntwrk/compact-runtime/dist/zswap.d.ts:39

The coins produced as outputs from the circuit.

###### coinInfo

```ts
coinInfo: ShieldedCoinInfo;
```

###### recipient

```ts
recipient: Recipient;
```
