[**@midnightntwrk/compact-js-sources**](../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../modules.md) / [compact-js-node/src/effect](../index.md) / ZKFileConfiguration

# ZKFileConfiguration

## layers

### layer()

```ts
function layer(baseAssetFolderPath?): Layer<ZKConfiguration, never, Path | FileSystem>;
```

Defined in: [compact-js-node/src/effect/ZKFileConfiguration.ts:101](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-node/src/effect/ZKFileConfiguration.ts#L101)

A [ZKConfiguration](../../../../@midnightntwrk/compact-js/effect/namespaces/ZKConfiguration/index.md#zkconfiguration) implementation that reads ZK assets from the
file system.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `baseAssetFolderPath?` | `string` | `'.'` | A base path to a folder containing the compiled contract assets. |

#### Returns

[`Layer`](https://effect.website/docs)\<[`ZKConfiguration`](../../../../@midnightntwrk/compact-js/effect/namespaces/ZKConfiguration/index.md#zkconfiguration), `never`, `Path` \| `FileSystem`\>
