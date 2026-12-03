/*
 * This file is part of midnight-sdk.
 * Copyright (C) 2025 Midnight Foundation
 * SPDX-License-Identifier: Apache-2.0
 * Licensed under the Apache License, Version 2.0 (the "License");
 * You may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 * http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { Effect, type Types } from 'effect';

import type * as CompactContext from '../CompactContext.js';
import type { CompiledContract } from '../CompiledContract.js';
import { type Contract } from '../Contract.js';
import * as ContractRuntimeError from '../ContractRuntimeError.js';

// None of the declarations below carry an internal-marker JSDoc tag, deliberately.
// `CompiledContract`'s public interface indexes by `TypeId` and holds a `Partial<Context<C>>`, so
// under `stripInternal` the marker erases them from this module's `.d.ts` while
// `CompiledContract.d.ts` still names them — typings that only look sound because most consumers
// build with `skipLibCheck`. Privacy comes from `package.json` `exports` blocking
// `./effect/internal/*`; `verify-exports` fails the build if the marker comes back. See
// `internal/boundary.ts` for why this note does not spell the tag out.

// Registry-global and version-suffixed, not a bare `Symbol()`. A bare symbol is per-copy, so a
// contract built by a second installed copy carried the registry-global *public* brand while its
// context read back `undefined` — branded for everyone, readable only by its producer (#28). The
// suffix keeps the global key honest: bump it whenever `Context` changes shape, so a copy holding
// the older shape fails to match rather than matching a shape this one no longer reads.
export const TypeId = Symbol.for('compact-js/CompiledContract/context/v1');
export type TypeId = typeof TypeId;

export interface Context<C extends Contract.Any>
  extends CompactContext.Witnesses<C>, CompactContext.CompiledAssetsPath {
    readonly ctor: Types.Ctor<C>;
  }

const findContractContext = <C extends Contract<PS>, PS>(
  compiledContract: CompiledContract<C, PS>
): Required<Context<C>> | undefined => compiledContract[TypeId] as Required<Context<C>> | undefined;

const unreadableContextError = (tag: string): ContractRuntimeError.ContractRuntimeError =>
  ContractRuntimeError.make(
    `Compiled contract '${tag}' carries no context this copy of '@midnightntwrk/compact-js' can ` +
      'read, so its constructor, witnesses and compiled assets path are unavailable. It was built ' +
      'by another copy of the package — either a second one installed alongside this one, or one ' +
      'whose context predates this version. Deduplicate the dependency so a single copy is installed.'
  );

export const getContractContext: <C extends Contract<PS>, PS>(
  compiledContract: CompiledContract<C, PS>
) => Types.Simplify<Required<Context<C>>> = <C extends Contract<PS>, PS>(
  compiledContract: CompiledContract<C, PS>
) => {
  const context = findContractContext(compiledContract);

  if (context === undefined) throw unreadableContextError(compiledContract.tag);
  return context;
};

/**
 * Instantiates the compactc-generated contract class from a {@link CompiledContract}.
 *
 * @remarks
 * `Effect.try`, not `Effect.sync`, and the declared error channel is load-bearing. The generated
 * constructor **throws** a `CompactError` when the supplied witnesses are missing, misspelled or
 * not functions — an ordinary mistake in a hand-written `contract.config.ts`, not an invariant
 * breach. Under `Effect.sync` that throw became a *defect* on an effect declared `Effect<C>`: it
 * passed `ContractExecutable`'s `ContractExecutionError` channel, passed any consumer's `catchAll`
 * over it, and in the CLI — which runs with `disableErrorReporting` — produced exit 1 with no
 * output at all. The `Effect.mapError` that sat at the call site looked like the guard and could
 * never fire, because it was mapping a `never`.
 *
 * That message points at the witnesses, since those are the one part of a `CompiledContract` the
 * caller supplies — so only the construction itself sits inside the `try`. Reading the context used
 * to sit there too, which meant an unreadable context (#28) dereferenced `undefined`, and the
 * `ctor` guard below it could never be reached to say so.
 */
export const createContract: <C extends Contract<PS>, PS>(
  compiledContract: CompiledContract<C, PS>
) => Effect.Effect<C, ContractRuntimeError.ContractRuntimeError> = <C extends Contract<PS>, PS>(
  compiledContract: CompiledContract<C, PS>
) =>
  Effect.suspend(() => {
    const context = findContractContext(compiledContract);

    if (context === undefined) return Effect.fail(unreadableContextError(compiledContract.tag));
    if (!context.ctor) {
      return Effect.fail(
        ContractRuntimeError.make(`Compiled contract '${compiledContract.tag}' carries no constructor`)
      );
    }
    return Effect.try({
      try: () => new context.ctor(context.witnesses),
      catch: (err) =>
        ContractRuntimeError.make(
          `Failed to construct contract '${compiledContract.tag}'; check the witnesses supplied by ` +
            'the contract configuration',
          err
        )
    });
  });
