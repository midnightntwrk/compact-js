[**@midnightntwrk/compact-js-sources**](../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../modules.md) / [compact-js-node/src/effect](../index.md) / FileSystemContractModuleProvider

# FileSystemContractModuleProvider

## constructors

### make()

```ts
function make<R>(baseFolderPath, options?): object;
```

Defined in: [compact-js-node/src/effect/FileSystemContractModuleProvider.ts:153](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractModuleProvider.ts#L153)

A [CompactRuntime.ContractModuleProvider](../../../../@midnightntwrk/compact-js/effect/namespaces/CompactRuntime.md#contractmoduleprovider) that resolves generated contract modules lazily
from the file system.

Each callee's module is imported from `<baseFolderPath>/<address>/contract/index.js` — the layout
`compactc` writes, with the managed output directory named by the address it is deployed at.
Modules are imported **on demand**: a module is loaded only once a call actually resolves to its
address, so a directory may hold more contracts than any one execution reaches, and none is paid
for until it is called.

An address with nothing on disk resolves to `undefined`, which the runtime reports as an
unsupported implementation. A module that is there but cannot be loaded, such as a link whose
target was removed, fails the load instead, naming the path.

A generated module imports `@midnight-ntwrk/compact-runtime` by bare specifier, and Node resolves
that from the module's real path. A module copied outside the project therefore cannot load, and
one inside another project loads a second copy of the runtime. Keep `baseFolderPath` inside the
project, or fill it with symlinks to compiled directories there.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-r"></a> `R` *extends* [`ProviderRuntime`](#providerruntime) | [`CompactRuntime`](../../../../@midnightntwrk/compact-js/effect/namespaces/CompactRuntime.md) |

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `baseFolderPath` | `string` | The folder holding one managed contract directory per address. |
| `options?` | [`Options`](#options)\<`R`\> | The on-disk layout and the era; see [Options](#options). |

#### Returns

`object`

A [CompactRuntime.ContractModuleProvider](../../../../@midnightntwrk/compact-js/effect/namespaces/CompactRuntime.md#contractmoduleprovider) for `options.runtime`'s era, backed by `baseFolderPath`.

##### resolve

```ts
resolve: (address) => (() => Promise<ModuleOf<R>>) | undefined;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `address` | `string` |

###### Returns

(() => `Promise`\<[`ModuleOf`](#moduleof)\<`R`\>\>) \| `undefined`

## model

### ModuleOf

```ts
type ModuleOf<R> = Parameters<R["createExecutionContext"]>[0] extends object ? NonNullable<P> extends object ? M : never : never;
```

Defined in: [compact-js-node/src/effect/FileSystemContractModuleProvider.ts:53](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractModuleProvider.ts#L53)

The module `R`'s cross-contract calls resolve to, as the executable reads it. On a line without
them it is `unknown`, which no circuit context accepts.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-r-1"></a> `R` *extends* [`ProviderRuntime`](#providerruntime) |

***

### Options

Defined in: [compact-js-node/src/effect/FileSystemContractModuleProvider.ts:66](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractModuleProvider.ts#L66)

Options for [make](#make).

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-r-2"></a> `R` *extends* [`ProviderRuntime`](#providerruntime) |

#### Properties

##### modulePathForAddress?

```ts
readonly modulePathForAddress?: (address) => string;
```

Defined in: [compact-js-node/src/effect/FileSystemContractModuleProvider.ts:68](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractModuleProvider.ts#L68)

Maps a contract address to its module's path within the base folder. Defaults to `compactc`'s layout.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `address` | `string` |

###### Returns

`string`

##### runtime?

```ts
readonly runtime?: R;
```

Defined in: [compact-js-node/src/effect/FileSystemContractModuleProvider.ts:70](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractModuleProvider.ts#L70)

The era whose circuit contexts the provider is for. Defaults to the era this build binds.

***

### ProviderRuntime

Defined in: [compact-js-node/src/effect/FileSystemContractModuleProvider.ts:42](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractModuleProvider.ts#L42)

The part of an era's `CompactRuntime` this provider is typed from, which `/v9/effect`'s satisfies as
well as the bound one. A module provider joins a state provider in one circuit context, therefore
it is told its era as `FileSystemContractStateProvider` is told its ledger.

#### Properties

##### createExecutionContext

```ts
readonly createExecutionContext: (params) => unknown;
```

Defined in: [compact-js-node/src/effect/FileSystemContractModuleProvider.ts:44](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractModuleProvider.ts#L44)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `params` | `never` |

###### Returns

`unknown`

##### line

```ts
readonly line: string;
```

Defined in: [compact-js-node/src/effect/FileSystemContractModuleProvider.ts:43](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/FileSystemContractModuleProvider.ts#L43)
