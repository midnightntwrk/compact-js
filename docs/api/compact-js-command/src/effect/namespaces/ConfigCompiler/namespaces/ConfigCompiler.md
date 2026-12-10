[**@midnightntwrk/compact-js-sources**](../../../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../../../modules.md) / [compact-js-command/src/effect](../../../index.md) / [ConfigCompiler](../index.md) / ConfigCompiler

# ConfigCompiler

Types describing a compiled contract configuration module.

## Interfaces

### Service

Defined in: [compact-js-command/src/effect/ConfigCompiler.ts:72](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/ConfigCompiler.ts#L72)

#### Properties

##### compile

```ts
readonly compile: (filePath) => Effect<ModuleSpec<any>, 
  | ConfigCompilationError
| ConfigError>;
```

Defined in: [compact-js-command/src/effect/ConfigCompiler.ts:81](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/ConfigCompiler.ts#L81)

Compiles a contract configuration file.

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `filePath` | `string` | A file path to the contract configuration file. |

###### Returns

[`Effect`](https://effect.website/docs)\<[`ModuleSpec`](#modulespec)\<`any`\>, 
  \| [`ConfigCompilationError`](../../ConfigCompilationError.md#configcompilationerror)
  \| [`ConfigError`](../../ConfigError.md#configerror)\>

An `Effect` that yields a [ModuleSpec](#modulespec); or fails with a
[ConfigError](../../ConfigError.md#configerror) or a 
[ConfigCompilationError](../../ConfigCompilationError.md#configcompilationerror).

## Type Aliases

### ModuleExport

```ts
type ModuleExport<PS> = object;
```

Defined in: [compact-js-command/src/effect/ConfigCompiler.ts:56](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/ConfigCompiler.ts#L56)

Represents the _shape_ of an exported configuration module.

#### Remarks

`contractExecutable` is described **era-agnostically** ([EraBinding.CommandExecutable](https://github.com/midnightntwrk/compact-js)),
not as the bound era's `ContractExecutable`. A configuration fixes its own era by importing
`@midnightntwrk/compact-js/v8/effect` or `/v9/effect`, and the CLI selects its era separately
with `--ledger-era`; naming one era here would declare a configuration written against the
other to be the wrong type, which is backwards. Both are accepted, and
`internal/command.ts`'s `invocationHandler` reconciles the two choices at run time.

The view is a structural supertype of every era's `ContractExecutable`, so an existing
configuration type-checks unchanged.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-ps"></a> `PS` | `any` |

#### Properties

##### default

```ts
default: object;
```

Defined in: [compact-js-command/src/effect/ConfigCompiler.ts:57](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/ConfigCompiler.ts#L57)

###### config

```ts
config: Record<string, any>;
```

###### contractExecutable

```ts
contractExecutable: EraBinding.CommandExecutable<PS>;
```

###### createInitialPrivateState

```ts
createInitialPrivateState: () => PS;
```

###### Returns

`PS`

***

### ModuleSpec

```ts
type ModuleSpec<PS> = object;
```

Defined in: [compact-js-command/src/effect/ConfigCompiler.ts:67](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/ConfigCompiler.ts#L67)

Describes a configuration module, the JavaScript module compiled from a contract configuration file.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-ps-1"></a> `PS` | `any` |

#### Properties

##### module

```ts
module: ModuleExport<PS>;
```

Defined in: [compact-js-command/src/effect/ConfigCompiler.ts:69](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/ConfigCompiler.ts#L69)

##### moduleImportDirectoryPath

```ts
moduleImportDirectoryPath: string;
```

Defined in: [compact-js-command/src/effect/ConfigCompiler.ts:68](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/ConfigCompiler.ts#L68)
