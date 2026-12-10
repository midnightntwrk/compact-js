[**@midnightntwrk/compact-js-sources**](../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../modules.md) / [@midnightntwrk/compact-js/effect](../index.md) / ContractExecutableRuntime

# ContractExecutableRuntime

## constructors

### make()

```ts
function make<E>(layer): ManagedRuntime<Context, E>;
```

Defined in: [compact-js/src/effect/ContractExecutableRuntime.ts:25](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/ContractExecutableRuntime.ts#L25)

Creates a `ManagedRuntime` providing the services a [ContractExecutable](ContractExecutable/index.md#contractexecutable) requires.

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-e"></a> `E` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `layer` | [`Layer`](https://effect.website/docs)\<[`Context`](https://github.com/midnightntwrk/compact-js), `E`\> |

#### Returns

[`ManagedRuntime`](https://effect.website/docs)\<[`Context`](https://github.com/midnightntwrk/compact-js), `E`\>
