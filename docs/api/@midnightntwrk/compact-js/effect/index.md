[**@midnightntwrk/compact-js-sources**](../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../modules.md) / @midnightntwrk/compact-js/effect

# @midnightntwrk/compact-js/effect

The unsuffixed `/effect` entry, which targets whichever era this build is bound to — ledger 9
today.

## Remarks

Composed from the two capability levels rather than listing modules directly, so that an
era-scoped entry can take only the levels its runtime line supports
(midnight-sdk#387/#388):

- `eraNeutralSurface` — everything any bound era can provide.
- `contractEventsSurface` — contract events, which are era-impossible below ledger 9 (see that
  module for why) and so are absent from an older era's entry rather than present and failing
  at run time.

The composed surface is identical to what this entry exported before the split;
`LedgerEra.test.ts` pins both that equivalence and the split itself. When the bound era
advances past a level, drop the corresponding line here — do not re-add modules individually,
or the levels stop describing the eras.

## guards

### validateEvents()

```ts
function validateEvents(events): Effect<void, ContractEventValidationError>;
```

Defined in: [compact-js/src/effect/ContractEventValidator.ts:52](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractEventValidator.ts#L52)

Validates that `events` is a well-formed array of contract log events.

Events reach this boundary as untrusted input, so they are decoded from `unknown` with a
[Schema](https://effect.website/docs) — yielding both the structural validation and a typed failure, rather than
hand-rolled `in`/`instanceof` checks.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `events` | `unknown` | The value to validate. |

#### Returns

[`Effect`](https://effect.website/docs)\<`void`, [`ContractEventValidationError`](namespaces/ContractEventValidationError.md#contracteventvalidationerror)\>

An [Effect](https://effect.website/docs) that fails with a
[ContractEventValidationError.ContractEventValidationError](namespaces/ContractEventValidationError.md#contracteventvalidationerror) if `events` is not a valid
array of log events.

## Other

- [CompactContext](namespaces/CompactContext.md)
- [CompactRuntime](namespaces/CompactRuntime.md)
- [CompiledContract](namespaces/CompiledContract/index.md)
- [Contract](namespaces/Contract/index.md)
- [ContractConfigurationError](namespaces/ContractConfigurationError.md)
- [ContractEventStore](namespaces/ContractEventStore/index.md)
- [ContractEventValidationError](namespaces/ContractEventValidationError.md)
- [ContractExecutable](namespaces/ContractExecutable/index.md)
- [ContractExecutableRuntime](namespaces/ContractExecutableRuntime.md)
- [ContractKeyLocation](namespaces/ContractKeyLocation.md)
- [ContractLog](namespaces/ContractLog.md)
- [ContractRuntimeError](namespaces/ContractRuntimeError.md)
- [Ledger](namespaces/Ledger.md)
- [MalformedHexPrefixError](namespaces/MalformedHexPrefixError.md)
- [ZKConfiguration](namespaces/ZKConfiguration/index.md)
- [ZKConfigurationReadError](namespaces/ZKConfigurationReadError.md)
- [ZKManifest](namespaces/ZKManifest.md)
- [ZKManifestError](namespaces/ZKManifestError.md)
