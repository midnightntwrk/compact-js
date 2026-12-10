[**@midnightntwrk/compact-js-sources**](../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../modules.md) / [@midnightntwrk/compact-js/effect](../index.md) / ContractKeyLocation

# ContractKeyLocation

## conversions

### encodeContractKeyLocation()

```ts
function encodeContractKeyLocation(location): string;
```

Defined in: [compact-js/src/effect/ContractKeyLocation.ts:79](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractKeyLocation.ts#L79)

Encodes a [ContractKeyLocation](#contractkeylocation) into the canonical grammar.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `location` | [`ContractKeyLocation`](#contractkeylocation) |

#### Returns

`string`

#### Throws

Error If any component fails validation; an invalid component can never be a key
location, and silently encoding one would produce a location no prover can resolve.

***

### hashVerifierKey()

```ts
function hashVerifierKey(verifierKey): string;
```

Defined in: [compact-js/src/effect/ContractKeyLocation.ts:69](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractKeyLocation.ts#L69)

Computes the lowercase hex SHA-256 digest of a raw verifier key.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `verifierKey` | `Uint8Array` | The raw verifier key bytes, exactly as deployed in the contract's operation. |

#### Returns

`string`

***

### parseContractKeyLocation()

```ts
function parseContractKeyLocation(keyLocation): ContractKeyLocation | undefined;
```

Defined in: [compact-js/src/effect/ContractKeyLocation.ts:106](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractKeyLocation.ts#L106)

Parses a canonical key location, returning `undefined` when the input is not in the canonical
grammar (e.g. a bare circuit name, or a `midnight/` protocol builtin). Parsing is strict:
a string that begins with `contract:` but deviates from the grammar is rejected rather than
repaired, so that assembler and prover can never disagree about a location's meaning.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `keyLocation` | `string` |

#### Returns

[`ContractKeyLocation`](#contractkeylocation) \| `undefined`

## model

### ContractKeyLocation

Defined in: [compact-js/src/effect/ContractKeyLocation.ts:47](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractKeyLocation.ts#L47)

The canonical key-location grammar for contract calls.

A transaction carries one proof per contract call, and each call prototype carries a
`key_location` string that routes the call to the proving material (prover key, verifier key,
ZKIR) for its circuit. The ledger treats `key_location` as opaque prover-routing metadata: it is
written by the transaction assembler, round-tripped verbatim to the proving provider, and never
enters consensus. Historically the bare circuit name was used, which collides when two contracts
in the same transaction deploy identically named circuits.

The canonical grammar is:

```
contract:<contract-address-hex>/<circuitId>?vk=<sha-256 of the deployed raw verifier key, hex>
```

- `<contract-address-hex>` is the 64-character hex encoding of the contract's address;
- `<circuitId>` is the circuit's identifier, restricted to `[A-Za-z0-9_]+` so that locations
  can never traverse paths when a prover maps them onto a file system;
- `vk` is the lowercase hex SHA-256 digest of the raw verifier key bytes deployed for the
  circuit, allowing provers to resolve key material by verifier-key content (a vk-join) rather
  than trusting a name.

The `midnight/` prefix is reserved for protocol builtins (e.g. `midnight/zswap/spend`) and is
never produced or parsed by this codec.

#### Properties

##### circuitId

```ts
readonly circuitId: string;
```

Defined in: [compact-js/src/effect/ContractKeyLocation.ts:51](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractKeyLocation.ts#L51)

The identifier of the circuit being invoked.

##### contractAddress

```ts
readonly contractAddress: string;
```

Defined in: [compact-js/src/effect/ContractKeyLocation.ts:49](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractKeyLocation.ts#L49)

The hex-encoded address of the contract being called.

##### verifierKeyHash

```ts
readonly verifierKeyHash: string;
```

Defined in: [compact-js/src/effect/ContractKeyLocation.ts:53](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractKeyLocation.ts#L53)

The lowercase hex SHA-256 digest of the circuit's deployed raw verifier key.
