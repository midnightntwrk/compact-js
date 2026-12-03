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

import { resolve } from 'node:path';

import { NodeContext } from '@effect/platform-node';
import { describe, expect, it } from '@effect/vitest';
import { CompiledContract, ContractExecutable } from '@midnightntwrk/compact-js/effect';
import * as ContractRuntimeError from '@midnightntwrk/compact-js/effect/ContractRuntimeError';
import { ZKFileConfiguration } from '@midnightntwrk/compact-js-node/effect';
import * as Configuration from '@midnightntwrk/platform-js/effect/Configuration';
import { Cause, ConfigProvider, Effect, Exit, Layer, Option, Runtime } from 'effect';

import { CounterContract } from '../contract';

const COUNTER_ASSETS_PATH = resolve(import.meta.dirname, '../contract/managed/counter');
const VALID_COIN_PUBLIC_KEY = 'd2dc8d175c0ef7d1f7e5b7f32bd9da5fcd4c60fa1b651f1d312986269c2d3c79';

// Reconstructed through the registry rather than imported: `internal/compactContext.ts` is
// unreachable through `exports`, and the registry is exactly how a *second installed copy* reaches
// the context. Reverting the key to a per-copy `Symbol()` fails here first.
const CONTEXT_KEY = Symbol.for('compact-js/CompiledContract/context/v1');
const SUPERSEDED_CONTEXT_KEY = Symbol.for('compact-js/CompiledContract/context/v0');

const testLayer = Layer.mergeAll(ZKFileConfiguration.layer(COUNTER_ASSETS_PATH), Configuration.layer).pipe(
  Layer.provideMerge(NodeContext.layer),
  Layer.provide(
    Layer.setConfigProvider(
      ConfigProvider.fromMap(new Map([['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY]]), { pathDelim: '_' }).pipe(
        ConfigProvider.constantCase
      )
    )
  )
);

const counterContract = CompiledContract.make<CounterContract>('Counter', CounterContract).pipe(
  CompiledContract.withWitnesses({
    private_increment: ({ privateState }) => [{ count: privateState.count + 1 }, []]
  }),
  CompiledContract.withCompiledFileAssets(COUNTER_ASSETS_PATH)
);

// What a contract built by a copy this one cannot read looks like: intact in every other respect,
// its context filed under a key this copy does not look under. Standing in for the second copy this
// way keeps the regression in one process — the behaviour under test is the key, not the install.
const asUnreadableCopy = <T>(self: T): T => {
  const { [CONTEXT_KEY]: context, ...rest } = self as unknown as Record<symbol, unknown>;
  return { ...rest, [SUPERSEDED_CONTEXT_KEY]: context } as T;
};

// `Effect.runSync` wraps whatever it was given in a `FiberFailure`, so distinguishing a failure
// from a die — the whole point of these assertions — means reaching the cause it carries.
const causeOf = (error: unknown): Cause.Cause<unknown> =>
  (error as Record<symbol, Cause.Cause<unknown>>)[Runtime.FiberFailureCauseId];

const thrownBy = (run: () => unknown): unknown => {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error('expected the call to throw');
};

describe('CompiledContract context', () => {
  it('files the context under a registry key, so another copy of the package can read it', () => {
    const context = (counterContract as unknown as Record<symbol, Record<string, unknown>>)[CONTEXT_KEY];

    expect(context).toBeDefined();
    expect(context.ctor).toBe(CounterContract);
    expect(context.compiledAssetsPath).toBe(COUNTER_ASSETS_PATH);
  });

  describe('when the contract comes from a copy this one cannot read', () => {
    const unreadable = asUnreadableCopy(counterContract);

    it('fails in the typed channel when constructing the contract', () => {
      const cause = causeOf(thrownBy(() => ContractExecutable.make(unreadable).getProvableCircuitIds()));
      const failure = Cause.failureOption(cause);

      // The regression is a *die*, so asserting that something went wrong is not enough: the raw
      // `TypeError` would satisfy that too. This asserts the error reached the typed channel.
      expect(Option.isSome(failure)).toBe(true);
      expect(ContractRuntimeError.isRuntimeError(Option.getOrThrow(failure))).toBe(true);
      expect(String(Option.getOrThrow(failure))).toMatch(/Counter/);
      expect(String(Option.getOrThrow(failure))).toMatch(/single copy is installed/);
    });

    it.effect('names the contract and the remedy when initializing', () =>
      Effect.gen(function* () {
        const executable = ContractExecutable.make(unreadable).pipe(ContractExecutable.provide(testLayer));

        const exit = yield* Effect.exit(executable.initialize({ count: 0 }));
        const rendered = Exit.isFailure(exit) ? Cause.pretty(exit.cause) : '';

        // A *defect*, deliberately unasserted as to channel: `initialize` reads the assets path
        // when `ZKFileConfiguration` builds its reader, before any circuit is named, and
        // `getCompiledAssetsPath` returns a `string` with no channel to fail in. The message is
        // what this pins. See the changeset for why widening that channel is its own decision.
        expect(Exit.isFailure(exit)).toBe(true);
        expect(rendered).toMatch(/Counter/);
        expect(rendered).toMatch(/single copy is installed/);
        expect(rendered).not.toMatch(/reading 'ctor'/);
      })
    );

    it('reports the copy from the assets path rather than dereferencing undefined', () => {
      expect(() => CompiledContract.getCompiledAssetsPath(unreadable)).toThrow(
        ContractRuntimeError.ContractRuntimeError
      );
      expect(() => CompiledContract.getCompiledAssetsPath(unreadable)).toThrow(/single copy is installed/);
    });
  });
});
