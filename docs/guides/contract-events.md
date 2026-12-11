# Contract events

Contracts emit typed log events through Compact's `emit` expression (MIP-0002). They are
**non-consensus output**: useful for indexing and observation, not part of what the ledger agrees
on.

Ledger 9 and later only; [ledger 8 cannot emit events at all](eras.md#what-ledger-8-cannot-do), and
the modules below are absent from its entry rather than present and failing.

## Where events come from

Every circuit result carries the raw events for the whole call tree on `result.events`, each tagged
with its emitting contract's `address`. From the CLI, `--output-events` writes them as JSON.

Two modules turn that into something usable.

## `ContractLog` — decoding

`ContractLog.decode` turns one raw event into a typed, discriminated `ContractEvent`;
`ContractLog.decodeAll` does a batch.

> [!IMPORTANT]
> **Decoding never throws and never fails a batch.** An oversized, malformed, or dropped payload
> decodes to an event with `degraded: true` and no payload, per MIP-0002's graceful-degradation
> rule. One bad event cannot cost you the rest of the batch.

So discriminate on `degraded` first, then narrow on `eventType`:

```ts
for (const event of ContractLog.decodeAll(result.events)) {
  if (event.degraded) continue;
  switch (event.eventType) {
    case 'unshielded-mint': /* event.payload is typed here */ break;
  }
}
```

Event types cover the shielded and unshielded spend/receive/mint/burn families, plus lifecycle and
`misc`.

## `ContractEventStore` — accumulating and querying

An in-process store over decoded events. `append` assigns each event a monotonic `id` starting at
`1`; `query` filters history; `subscribe` returns a live, resumable stream that replays matching
history and then tails new events.

```ts
import { ContractEventStore, ContractLog } from '@midnightntwrk/compact-js/effect';
import { Effect, Stream } from 'effect';

const program = Effect.gen(function* () {
  const store = yield* ContractEventStore.ContractEventStore;

  // Decode a circuit result's raw events and accumulate them.
  const result = yield* contract.circuit(circuitId, ctx, ...args);
  yield* store.append(ContractLog.decodeAll(result.events));

  // Query accumulated events with a MIP-aligned filter.
  const mints = yield* store.query({ eventType: 'unshielded-mint' });

  // Or subscribe to a live, resumable feed (replay from a cursor, then tail).
  yield* store
    .subscribe({ eventType: 'unshielded-mint', fromId: 1n })
    .pipe(Stream.runForEach((event) => Effect.log(event.id)));

  return mints;
}).pipe(Effect.provide(ContractEventStore.layer));
```

### Filtering

All present criteria must match:

| Field | Restricts to |
| --- | --- |
| `contractAddress` | Events emitted by one contract |
| `eventType` | A single event type |
| `fieldPrefixes` | Events whose indexed fields match every given hex prefix |
| `fromId` | Events with `id >= fromId` — the resume cursor |

Indexed fields are determined by the event type, not marked by the author. Events whose type indexes
nothing — `misc`, lifecycle — and degraded events never match a field-prefix filter.

> [!WARNING]
> **Prefix matching is nibble-granular, so use even-length prefixes.** `'07'` matches only the byte
> `0x07`, but `'7'` matches any field whose first byte is `0x70`–`0x7f`. An invalid hex prefix fails
> the query with a `MalformedHexPrefixError` rather than silently matching nothing.

### The live feed drops, it does not block

The live feed uses a **sliding** buffer (`DEFAULT_CAPACITY` 1024, configurable via
`ContractEventStore.makeLayer(capacity)`). A subscriber that cannot keep up loses its **oldest**
un-consumed live events once more than `capacity` accumulate.

This is deliberate. `append` publishes while holding the append lock, so a back-pressuring buffer
would let one slow subscriber wedge the publish and block *every* subsequent append — including
those driven by circuit execution. A sliding buffer can never do that.

Full history is always retained, so a subscriber that fell behind recovers by re-querying or
resubscribing with a `fromId` cursor. Design around that rather than around never dropping.

## From the CLI

```bash
<binName> circuit --input state.bin --input-ps ps.json \
  --output-events events.json \
  <address> increment
```

`--output-events` is not written unless given, and is rejected by name on ledger 8.
