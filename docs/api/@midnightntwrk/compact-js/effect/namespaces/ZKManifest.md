[**@midnightntwrk/compact-js-sources**](../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../modules.md) / [@midnightntwrk/compact-js/effect](../index.md) / ZKManifest

# ZKManifest

## constructors

### parse()

```ts
function parse(rawJson): Effect<ZKManifest, ZKManifestError>;
```

Defined in: [compact-js/src/effect/ZKManifest.ts:260](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKManifest.ts#L260)

Parses and validates the raw JSON contents of a ZK artifact manifest, flattening its
directory-nested entries into [ZKManifest.files](#files).

The manifest reaches this boundary as untrusted input, so it is decoded with a [Schema](https://effect.website/docs) —
yielding structural validation and a typed failure rather than hand-rolled checks. An unknown or
missing [manifest-version](#supported_manifest_version) fails the parse, since a manifest we
cannot interpret must not be treated as a passing integrity check.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `rawJson` | `string` | The raw JSON text of the manifest file. |

#### Returns

[`Effect`](https://effect.website/docs)\<[`ZKManifest`](#zkmanifest), [`ZKManifestError`](ZKManifestError.md#zkmanifesterror)\>

An [Effect](https://effect.website/docs) that yields a [ZKManifest](#zkmanifest), or fails with a
[ZKManifestError.ZKManifestError](ZKManifestError.md#zkmanifesterror).

## model

### SUPPORTED\_MANIFEST\_VERSION

```ts
const SUPPORTED_MANIFEST_VERSION: "1" = '1';
```

Defined in: [compact-js/src/effect/ZKManifest.ts:27](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKManifest.ts#L27)

The only manifest format version this parser understands.

***

### ZKManifest

Defined in: [compact-js/src/effect/ZKManifest.ts:57](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKManifest.ts#L57)

A parsed ZK artifact manifest — the integrity manifest emitted by `compactc` alongside the
compiled contract assets.

The on-disk format nests file entries under their directory (`keys`, `zkir`, `contract`,
`compiler`); this parsed form flattens them into [files](#files), keyed by their POSIX relative
path (e.g. `"keys/clear.verifier"`) so lookups line up with the paths assets are read from.

#### Properties

##### compilerVersion?

```ts
readonly compilerVersion?: string;
```

Defined in: [compact-js/src/effect/ZKManifest.ts:61](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKManifest.ts#L61)

The version of `compactc` that produced the assets, if recorded.

##### files

```ts
readonly files: ReadonlyMap<string, ZKManifestFile>;
```

Defined in: [compact-js/src/effect/ZKManifest.ts:67](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKManifest.ts#L67)

File integrity entries keyed by `"<dir>/<file>"` relative path.

##### languageVersion?

```ts
readonly languageVersion?: string;
```

Defined in: [compact-js/src/effect/ZKManifest.ts:63](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKManifest.ts#L63)

The Compact language version the source targeted, if recorded.

##### manifestVersion

```ts
readonly manifestVersion: "1";
```

Defined in: [compact-js/src/effect/ZKManifest.ts:59](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKManifest.ts#L59)

The manifest format version — always [SUPPORTED\_MANIFEST\_VERSION](#supported_manifest_version) for a successful parse.

##### runtimeVersion?

```ts
readonly runtimeVersion?: string;
```

Defined in: [compact-js/src/effect/ZKManifest.ts:65](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKManifest.ts#L65)

The `@midnight-ntwrk/compact-runtime` version the assets target, if recorded.

***

### ZKManifestFile

Defined in: [compact-js/src/effect/ZKManifest.ts:40](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKManifest.ts#L40)

Integrity metadata for a single generated file.

#### Properties

##### hash

```ts
readonly hash: string;
```

Defined in: [compact-js/src/effect/ZKManifest.ts:44](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKManifest.ts#L44)

The lower-case hex-encoded SHA-256 digest of the file's bytes.

##### size

```ts
readonly size: number;
```

Defined in: [compact-js/src/effect/ZKManifest.ts:42](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ZKManifest.ts#L42)

The size of the file, in bytes.
