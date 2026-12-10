[**@midnightntwrk/compact-js-sources**](../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../modules.md) / [@midnightntwrk/compact-js/effect](../index.md) / ContractLog

# ContractLog

Typed domain model for the contract log events emitted from Compact contracts via the `emit`
expression (MIP-0002).

Events flow from contract emission → ledger wrapping → indexer storage → DApp queries. This
module turns the raw, on-chain-encoded [LogEvent](#logevent) surfaced on a circuit result into a
typed, discriminated [ContractEvent](#contractevent) whose `payload` is decoded per event type.

## Remarks

- **Event version**: Phase-1 wire format is `version: 1`. Version `0` is reserved on-chain for
  the decoder's malformed-input fallback, so it is treated here as degraded/unknown, never an
  error.
- **Graceful degradation** (MIP-0002): an oversized or malformed payload is dropped on-chain
  (surfaced as an empty `{ tag: 'null' }` `data`, or a short buffer). Decoding **never throws**
  and never fails a batch — such events decode to a [ContractEvent](#contractevent) with `degraded: true`
  and `payload: undefined`. Absence is normal.
- **Indexed fields** are derived from the event type (not marked by the author); see
  [indexedFields](#indexedfields). `Misc` and lifecycle events index nothing.
- **Non-consensus**: events are NOT consensus state; retention is a downstream (indexer) policy.
- **Wire layout**: the intra-`data` field byte-offsets read by [decode](#decode) follow the
  corrected field-aligned layout from issue #278 — a 65-byte `Either` (`[is_left:1][left:32][right:32]`,
  `is_left=1` → coin-public-key), little-endian `Uint<128>` with trailing zeros stripped (buffers
  are right-padded to canonical width before slicing), and the post-compact#590 `shielded-receive`
  field order `(commitment, ciphertext, contractAddress)`. See the layout table in
  `test/effect/logEventFixtures.ts`. The authoritative reference is the indexer's Rust decoder
  (`ledger_state.rs`); the end-to-end cross-check against a live `emit` (see that file's provenance
  note) is the final validation gate. A wrong offset decodes **silently** to a wrong value rather
  than degrading.

## conversions

### decode()

```ts
function decode<E>(raw): ContractEvent<E>;
```

Defined in: [compact-js/src/effect/ContractLog.ts:407](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L407)

Decode a single raw [LogEvent](#logevent) into a typed [ContractEvent](#contractevent).

This is a total, pure function: it **never throws**. A dropped (`{ tag: 'null' }`), truncated,
or `version: 0` payload — or a malformed envelope address — decodes to a [DegradedEvent](#degradedevent)
(`degraded: true`, `payload: undefined`) per the MIP-0002 graceful-degradation rule; the raw
event remains on `raw`.

The `payload` field byte-offsets follow the corrected layout from issue #278 (see the module-level
remarks). The end-to-end cross-check against a live `emit` is the final validation gate; a wrong
offset decodes silently to a wrong value rather than degrading.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-e-2"></a> `E` *extends* [`LogEvent`](#logevent) |

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `raw` | `E` | The raw log event surfaced on a circuit result. |

#### Returns

[`ContractEvent`](#contractevent)\<`E`\>

The decoded, typed event.

***

### decodeAll()

```ts
function decodeAll<E>(events): ContractEvent<E>[];
```

Defined in: [compact-js/src/effect/ContractLog.ts:442](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L442)

Decode a batch of raw [LogEvent](#logevent)s (e.g. `result.events`) into typed [ContractEvent](#contractevent)s.

Like [decode](#decode), this never throws — degraded events are preserved in place rather than
dropped, so the returned array is index-aligned with the input.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-e-3"></a> `E` *extends* [`LogEvent`](#logevent) |

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `events` | readonly `E`[] | The raw log events to decode. |

#### Returns

[`ContractEvent`](#contractevent)\<`E`\>[]

The decoded, typed events, in input order.

***

### indexedFields()

```ts
function indexedFields(event): Record<string, Uint8Array>;
```

Defined in: [compact-js/src/effect/ContractLog.ts:461](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L461)

Derive the indexable fields of a decoded event, as raw byte values keyed by field name.

Indexed fields are determined by the event type (MIP-0002), not marked by the author:
- `shielded-spend`/`shielded-burn` → `nullifier`
- `shielded-receive` → `commitment`
- `shielded-mint` → `commitment`, `domainSep`
- `unshielded-spend`/`unshielded-burn` → `sender`, `tokenType`
- `unshielded-receive` → `recipient`, `tokenType`
- `unshielded-mint` → `domainSep`, `tokenType`
- `paused`/`unpaused`/`misc` and any degraded event → none

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `event` | [`ContractEvent`](#contractevent) | The decoded event. |

#### Returns

`Record`\<`string`, `Uint8Array`\>

A map of indexable field name to its raw bytes; empty when the type indexes nothing.

## model

### ContractEvent

```ts
type ContractEvent<E> = 
  | DecodedEvent<E>
| DegradedEvent<E>;
```

Defined in: [compact-js/src/effect/ContractLog.ts:259](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L259)

A typed contract event: either a [DecodedEvent](#decodedevent) or a [DegradedEvent](#degradedevent). Discriminate
on `degraded`, then narrow on `eventType`.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-e"></a> `E` *extends* [`LogEvent`](#logevent) | [`LogEvent`](#logevent) |

***

### ContractEventBase

Defined in: [compact-js/src/effect/ContractLog.ts:211](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L211)

The common fields carried by every [ContractEvent](#contractevent).

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-e-1"></a> `E` *extends* [`LogEvent`](#logevent) | [`LogEvent`](#logevent) |

#### Properties

##### address

```ts
readonly address: ContractAddress;
```

Defined in: [compact-js/src/effect/ContractLog.ts:221](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L221)

The address of the contract that emitted the event. Always a validated
[ContractAddress.ContractAddress](https://github.com/midnightntwrk/platform-js) on a [DecodedEvent](#decodedevent); on a [DegradedEvent](#degradedevent)
whose degradation was caused by a malformed envelope address, this is the unvalidated raw
string as supplied by the runtime (also available on `raw.address`).

##### raw

```ts
readonly raw: E;
```

Defined in: [compact-js/src/effect/ContractLog.ts:223](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L223)

The original, undecoded log event.

##### version

```ts
readonly version: number;
```

Defined in: [compact-js/src/effect/ContractLog.ts:213](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L213)

The wire-format version (`1` for Phase 1).

***

### DecodedEvent

```ts
type DecodedEvent<E> = { [K in LogEventType]: ContractEventBase<E> & { degraded: false; eventType: K; payload: PayloadMap[K] } }[LogEventType];
```

Defined in: [compact-js/src/effect/ContractLog.ts:231](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L231)

A successfully decoded contract event. Narrow on `eventType` to obtain the typed `payload`.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-e-4"></a> `E` *extends* [`LogEvent`](#logevent) | [`LogEvent`](#logevent) |

***

### DegradedEvent

```ts
type DegradedEvent<E> = ContractEventBase<E> & object;
```

Defined in: [compact-js/src/effect/ContractLog.ts:247](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L247)

An event whose payload could not be decoded — dropped on-chain (`{ tag: 'null' }` data),
truncated, carrying the reserved fallback `version: 0`, or bearing a malformed envelope address.
Per MIP-0002 this is normal, not an error; the raw event is still available via
[ContractEventBase.raw](#raw).

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-e-5"></a> `E` *extends* [`LogEvent`](#logevent) | [`LogEvent`](#logevent) |

#### Type Declaration

##### degraded

```ts
readonly degraded: true;
```

##### eventType

```ts
readonly eventType: LogEventType;
```

##### payload

```ts
readonly payload: undefined;
```

***

### EitherAddress

Defined in: [compact-js/src/effect/ContractLog.ts:129](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L129)

The recipient/sender side of an unshielded event — an `Either<ZswapCoinPublicKey, ContractAddress>`.
`kind` is the `Either` discriminant; `bytes` are the raw 32-byte address.

#### Properties

##### bytes

```ts
readonly bytes: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:131](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L131)

##### kind

```ts
readonly kind: "coin-public-key" | "contract-address";
```

Defined in: [compact-js/src/effect/ContractLog.ts:130](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L130)

***

### LifecyclePayload

```ts
type LifecyclePayload = Record<never, never>;
```

Defined in: [compact-js/src/effect/ContractLog.ts:184](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L184)

Lifecycle events (`paused`/`unpaused`) carry no payload fields.

***

### LogEvent

Defined in: [compact-js/src/effect/ContractLog.ts:85](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L85)

The raw log event a circuit result carries — stated **era-free**, as the structural minimum this
module reads.

#### Remarks

This used to be re-exported from the [CompactRuntime](CompactRuntime.md) seam, which resolves
`internal/runtime/current.ts`. That made it the one era-varying type on an era-pinned entry that
was *not* derived from a binding argument: `/v9/effect` exported `ContractExecutable`'s
`CallResult.events` as ledger 9's (correctly derived) while its `ContractLog` would have followed
the build's bound era. Harmless while the two coincide, and wrong in exactly the situation the
era-pinned entries exist for — a fork window, where a consumer holds the retained era and the new
one in one process and the retained era's path is the one that must keep working
(midnight-sdk#388).

Stating the minimum rather than naming a line is the same choice `Contract.CircuitResults` makes,
and it costs nothing here: [decode](#decode) and [decodeAll](#decodeall) are generic in the event they are
given, so a caller passing an era's own `LogEvent` gets it back on [ContractEventBase.raw](#raw)
unchanged. `internal/runtime/conformance.ts` asserts each events-capable line still satisfies it.

#### Properties

##### address

```ts
readonly address: string;
```

Defined in: [compact-js/src/effect/ContractLog.ts:89](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L89)

The emitting contract's address, unvalidated as the runtime supplied it.

##### data

```ts
readonly data: LogEventData;
```

Defined in: [compact-js/src/effect/ContractLog.ts:91](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L91)

##### eventType

```ts
readonly eventType: 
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

Defined in: [compact-js/src/effect/ContractLog.ts:90](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L90)

##### version

```ts
readonly version: number;
```

Defined in: [compact-js/src/effect/ContractLog.ts:87](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L87)

The wire-format version (`1` for Phase 1; `0` is the reserved fallback).

***

### LogEventData

```ts
type LogEventData = 
  | {
  content: {
     value: readonly Uint8Array[];
  };
  tag: "cell";
}
  | {
  tag: "null" | "map" | "array" | "boundedMerkleTree";
};
```

Defined in: [compact-js/src/effect/ContractLog.ts:60](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L60)

The `EncodedStateValue` arms this module discriminates.

#### Remarks

Only the `cell` arm carries a payload to decode; every other arm means the event's data was
dropped on-chain or is not a byte buffer, which [decode](#decode) surfaces as a degraded event. The
remaining tags are named rather than widened to `string` so that `data.tag === 'cell'` narrows.

***

### LogEventType

```ts
type LogEventType = typeof LogEventTypeSchema.Type;
```

Defined in: [compact-js/src/effect/ContractLog.ts:119](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L119)

The standard event types emitted by Compact contracts.

***

### LogEventTypeSchema

```ts
const LogEventTypeSchema: Literal<["shielded-spend", "shielded-receive", "shielded-mint", "shielded-burn", "unshielded-spend", "unshielded-receive", "unshielded-mint", "unshielded-burn", "paused", "unpaused", "misc"]>;
```

Defined in: [compact-js/src/effect/ContractLog.ts:100](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L100)

Schema for the standard `LogEventType` discriminants emitted by Compact contracts — the single
source of truth for the event-type literals, imported by `ContractEventValidator`.

***

### MiscPayload

Defined in: [compact-js/src/effect/ContractLog.ts:186](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L186)

#### Properties

##### name

```ts
readonly name: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:187](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L187)

##### payload

```ts
readonly payload: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:188](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L188)

***

### PayloadMap

Defined in: [compact-js/src/effect/ContractLog.ts:196](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L196)

Maps each [LogEventType](#logeventtype) to its decoded payload type.

#### Properties

##### misc

```ts
readonly misc: MiscPayload;
```

Defined in: [compact-js/src/effect/ContractLog.ts:207](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L207)

##### paused

```ts
readonly paused: LifecyclePayload;
```

Defined in: [compact-js/src/effect/ContractLog.ts:205](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L205)

##### shielded-burn

```ts
readonly "shielded-burn": ShieldedBurnPayload;
```

Defined in: [compact-js/src/effect/ContractLog.ts:200](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L200)

##### shielded-mint

```ts
readonly "shielded-mint": ShieldedMintPayload;
```

Defined in: [compact-js/src/effect/ContractLog.ts:199](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L199)

##### shielded-receive

```ts
readonly "shielded-receive": ShieldedReceivePayload;
```

Defined in: [compact-js/src/effect/ContractLog.ts:198](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L198)

##### shielded-spend

```ts
readonly "shielded-spend": ShieldedSpendPayload;
```

Defined in: [compact-js/src/effect/ContractLog.ts:197](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L197)

##### unpaused

```ts
readonly unpaused: LifecyclePayload;
```

Defined in: [compact-js/src/effect/ContractLog.ts:206](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L206)

##### unshielded-burn

```ts
readonly "unshielded-burn": UnshieldedBurnPayload;
```

Defined in: [compact-js/src/effect/ContractLog.ts:204](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L204)

##### unshielded-mint

```ts
readonly "unshielded-mint": UnshieldedMintPayload;
```

Defined in: [compact-js/src/effect/ContractLog.ts:203](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L203)

##### unshielded-receive

```ts
readonly "unshielded-receive": UnshieldedReceivePayload;
```

Defined in: [compact-js/src/effect/ContractLog.ts:202](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L202)

##### unshielded-spend

```ts
readonly "unshielded-spend": UnshieldedSpendPayload;
```

Defined in: [compact-js/src/effect/ContractLog.ts:201](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L201)

***

### ShieldedBurnPayload

Defined in: [compact-js/src/effect/ContractLog.ts:151](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L151)

#### Properties

##### amount

```ts
readonly amount: Option<bigint>;
```

Defined in: [compact-js/src/effect/ContractLog.ts:153](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L153)

##### nullifier

```ts
readonly nullifier: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:152](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L152)

***

### ShieldedMintPayload

Defined in: [compact-js/src/effect/ContractLog.ts:145](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L145)

#### Properties

##### amount

```ts
readonly amount: Option<bigint>;
```

Defined in: [compact-js/src/effect/ContractLog.ts:148](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L148)

##### commitment

```ts
readonly commitment: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:146](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L146)

##### domainSep

```ts
readonly domainSep: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:147](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L147)

***

### ShieldedReceivePayload

Defined in: [compact-js/src/effect/ContractLog.ts:139](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L139)

#### Properties

##### ciphertext

```ts
readonly ciphertext: Option<Uint8Array<ArrayBufferLike>>;
```

Defined in: [compact-js/src/effect/ContractLog.ts:142](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L142)

##### commitment

```ts
readonly commitment: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:140](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L140)

##### contractAddress

```ts
readonly contractAddress: Option<Uint8Array<ArrayBufferLike>>;
```

Defined in: [compact-js/src/effect/ContractLog.ts:141](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L141)

***

### ShieldedSpendPayload

Defined in: [compact-js/src/effect/ContractLog.ts:135](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L135)

#### Properties

##### nullifier

```ts
readonly nullifier: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:136](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L136)

***

### UnshieldedBurnPayload

Defined in: [compact-js/src/effect/ContractLog.ts:178](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L178)

#### Properties

##### amount

```ts
readonly amount: bigint;
```

Defined in: [compact-js/src/effect/ContractLog.ts:181](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L181)

##### sender

```ts
readonly sender: EitherAddress;
```

Defined in: [compact-js/src/effect/ContractLog.ts:179](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L179)

##### tokenType

```ts
readonly tokenType: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:180](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L180)

***

### UnshieldedMintPayload

Defined in: [compact-js/src/effect/ContractLog.ts:172](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L172)

#### Properties

##### amount

```ts
readonly amount: bigint;
```

Defined in: [compact-js/src/effect/ContractLog.ts:175](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L175)

##### domainSep

```ts
readonly domainSep: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:173](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L173)

##### tokenType

```ts
readonly tokenType: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:174](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L174)

***

### UnshieldedReceivePayload

Defined in: [compact-js/src/effect/ContractLog.ts:164](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L164)

#### Properties

##### amount

```ts
readonly amount: bigint;
```

Defined in: [compact-js/src/effect/ContractLog.ts:169](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L169)

##### domainSep

```ts
readonly domainSep: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:167](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L167)

The 32-byte domain separator carried on the wire (not an indexed field).

##### recipient

```ts
readonly recipient: EitherAddress;
```

Defined in: [compact-js/src/effect/ContractLog.ts:165](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L165)

##### tokenType

```ts
readonly tokenType: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:168](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L168)

***

### UnshieldedSpendPayload

Defined in: [compact-js/src/effect/ContractLog.ts:156](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L156)

#### Properties

##### amount

```ts
readonly amount: bigint;
```

Defined in: [compact-js/src/effect/ContractLog.ts:161](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L161)

##### domainSep

```ts
readonly domainSep: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:159](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L159)

The 32-byte domain separator carried on the wire (not an indexed field).

##### sender

```ts
readonly sender: EitherAddress;
```

Defined in: [compact-js/src/effect/ContractLog.ts:157](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L157)

##### tokenType

```ts
readonly tokenType: Uint8Array;
```

Defined in: [compact-js/src/effect/ContractLog.ts:160](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractLog.ts#L160)
