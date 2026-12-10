[**@midnightntwrk/compact-js-sources**](../../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../../modules.md) / [@midnightntwrk/compact-js/effect](../index.md) / CompactContext

# CompactContext

The **era-free** core of the `/effect` surface: modules whose runtime behaviour has no ledger or
compact-runtime dependency at all, so every era entry can re-export the same objects.

## Remarks

The distinction against `eraNeutralSurface.ts` is not stylistic. "Era-neutral" means *works on
whichever era the build bound* — those modules reach `Ledger.js`/`CompactRuntime.js` and so
resolve through each seam's `current.ts`. "Era-free" means the module graph never reaches either
facade, so the same compiled object is correct on every era simultaneously. Only the second kind
can be re-exported from an era-pinned entry without mislabelling what it returns.

Membership is a verifiable property, not a judgement: take the transitive `import` closure of a
module in the **built** output (types erased) and check it contains neither `CompactRuntime.js`
nor `Ledger.js`. Two members look era-coupled in source and are not — `Contract.ts` and
`ContractConfigurationError.ts` import runtime types with `import type`, which is erased. Their
*type parameters* still name the bound era's shapes; that is a type-level inaccuracy for an older
era, tracked with the executable's parameterisation, and it does not make the values era-bound.

`ContractExecutable` is deliberately **not** here: it is the one module in the public surface with
value-level imports of both facades, which is why `/v8/effect` cannot yet offer it
(midnight-sdk#388). The contract-event modules are also absent, but for the opposite reason —
they are era-free at run time yet meaningless on a line that cannot emit events, so they live in
`contractEventsSurface.ts` and are composed only by entries whose era supports them.

Internal by design: consumers reach these through `@midnightntwrk/compact-js/effect` or an
era-pinned entry, and `package.json` `exports` blocks `./effect/internal/*` with `null`. The era
entry files under `src/v<N>` are package-internal source, so they may import it.

Keep alphabetized, matching `effect/index.ts`.

This docblock carries no internal-marker JSDoc tag: a module docblock attaches to the file's
first statement, so under `stripInternal` the marker deletes the first export below — silently,
since the ESM emit keeps it. Privacy comes from `package.json` `exports` blocking
`./effect/internal/*` instead, and `verify-exports` fails the build if the marker comes back.
See `internal/boundary.ts` for why this note does not spell the tag out.

## model

### CompiledAssetsPath

```ts
type CompiledAssetsPath = object;
```

Defined in: [compact-js/src/effect/CompactContext.ts:35](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/CompactContext.ts#L35)

Compiled asset path configuration.

#### Properties

##### compiledAssetsPath

```ts
readonly compiledAssetsPath: string;
```

Defined in: [compact-js/src/effect/CompactContext.ts:39](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/CompactContext.ts#L39)

A path to the compiled assets produced by the Compact compiler.

***

### Witnesses

```ts
type Witnesses<C, W> = object;
```

Defined in: [compact-js/src/effect/CompactContext.ts:23](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/CompactContext.ts#L23)

Witness configuration.

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="type-parameter-c"></a> `C` *extends* [`Any`](Contract/namespaces/Contract.md#any) | - |
| <a id="type-parameter-w"></a> `W` | [`Witnesses`](Contract/namespaces/Contract.md#witnesses)\<`C`\> |

#### Properties

##### witnesses

```ts
readonly witnesses: W;
```

Defined in: [compact-js/src/effect/CompactContext.ts:27](https://github.com/midnightntwrk/compact-js/blob/main/compact-js/src/effect/CompactContext.ts#L27)

An implementation of the witnesses of `C`.
