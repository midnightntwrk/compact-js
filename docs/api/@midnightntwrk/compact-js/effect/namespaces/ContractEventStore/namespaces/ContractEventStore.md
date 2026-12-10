[**@midnightntwrk/compact-js-sources**](../../../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../../../modules.md) / [@midnightntwrk/compact-js/effect](../../../index.md) / [ContractEventStore](../index.md) / ContractEventStore

# ContractEventStore

Types describing the [ContractEventStore](../index.md#contracteventstore) service.

## Interfaces

### Service

Defined in: [compact-js/src/effect/ContractEventStore.ts:114](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L114)

Provides an in-process store, query surface, and subscription feed for contract log events.

#### Properties

##### append

```ts
readonly append: (events) => Effect<readonly StoredEvent[]>;
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:122](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L122)

Appends events to the store, assigning each a monotonic `id`, and returns them as
[StoredEvent](../index.md#storedevent)s in append order.

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `events` | readonly [`ContractEvent`](../../ContractLog.md#contractevent)\<[`LogEvent`](../../ContractLog.md#logevent)\>[] | The decoded events to append (e.g. `ContractLog.decodeAll(result.events)`). |

###### Returns

[`Effect`](https://effect.website/docs)\<readonly [`StoredEvent`](../index.md#storedevent)[]\>

An `Effect` yielding the stored events, each tagged with its assigned `id`.

##### query

```ts
readonly query: (filter?) => Effect<readonly StoredEvent[], MalformedHexPrefixError>;
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:132](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L132)

Returns the accumulated events matching `filter`, in ascending `id` order.

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `filter?` | [`ContractEventFilter`](../index.md#contracteventfilter) | The criteria to match; when omitted, all events are returned. |

###### Returns

[`Effect`](https://effect.website/docs)\<readonly [`StoredEvent`](../index.md#storedevent)[], [`MalformedHexPrefixError`](../../MalformedHexPrefixError.md#malformedhexprefixerror)\>

An `Effect` yielding the matching events, or failing with a
[MalformedHexPrefixError.MalformedHexPrefixError](../../MalformedHexPrefixError.md#malformedhexprefixerror) if any `fieldPrefixes` prefix is not
valid hex.

##### subscribe

```ts
readonly subscribe: (filter?) => Stream<StoredEvent, MalformedHexPrefixError>;
```

Defined in: [compact-js/src/effect/ContractEventStore.ts:158](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventStore.ts#L158)

Subscribes to a live, filtered, resumable feed of events in ascending `id` order.

The stream first **replays** matching history (from `filter.fromId`, if given), then **tails**
newly appended events — with no gap or duplicate at the boundary. The same `filter` is applied
to both phases. The subscription is scope-managed: it is torn down automatically when the
enclosing `Scope` closes.

To resume after a disconnect, pass **`lastSeenId + 1n`** as `filter.fromId`: the cursor is
**inclusive** (`id >= fromId`), so passing the last-seen id itself would redeliver that event.

Under sustained backpressure the live feed may drop the oldest un-consumed events (see
[makeLayer](../index.md#makelayer)). There is **no programmatic drop signal** — a filter-induced `id` skip and
a drop-induced one are indistinguishable on the stream — so a subscriber that must not miss
events should periodically reconcile via `query`, and after falling behind reconnect with an
updated `fromId` to backfill the missed events from the retained history.

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `filter?` | [`ContractEventFilter`](../index.md#contracteventfilter) | The criteria to match; when omitted, every event is delivered. A `fieldPrefixes` prefix that is not valid hex fails the stream with a [MalformedHexPrefixError.MalformedHexPrefixError](../../MalformedHexPrefixError.md#malformedhexprefixerror). |

###### Returns

[`Stream`](https://effect.website/docs)\<[`StoredEvent`](../index.md#storedevent), [`MalformedHexPrefixError`](../../MalformedHexPrefixError.md#malformedhexprefixerror)\>

A `Stream` of matching events.
