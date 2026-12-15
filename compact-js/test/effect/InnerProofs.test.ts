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

/**
 * Inner proofs, tested against a runtime that actually reports some.
 *
 * @remarks
 * Every era this build can execute reports none — 0.22 has no `inner_proof` instruction, and era
 * 10's fixtures are dormant (#62) — so an assertion made through a real execution can only ever
 * observe the empty case. That pins the normalisation and says nothing about the forwarding: a
 * version of `internal/executable.ts` that hardcoded `innerProofs: []` would pass it.
 *
 * `makeExecutable` takes the runtime as an argument, which is the seam that makes this testable
 * now rather than when era 10 ships. The runtime below is the real ledger 9 pair with one member
 * wrapped, so execution, proving and state conversion are genuinely exercised and only the reported
 * proofs are substituted.
 */
import { resolve } from 'node:path';

import { NodeContext } from '@effect/platform-node';
import { describe, expect, it } from '@effect/vitest';
import { CompiledContract, Contract } from '@midnightntwrk/compact-js/effect';
import { ZKFileConfiguration } from '@midnightntwrk/compact-js-node/effect';
import * as Configuration from '@midnightntwrk/platform-js/effect/Configuration';
import { ConfigProvider, Effect, Layer } from 'effect';

import * as Ledger from '../../src/effect/internal/era/v9Ledger.js';
import * as Runtime from '../../src/effect/internal/era/v9Runtime.js';
import * as Internal from '../../src/effect/internal/executable.js';
import { CounterContract } from '../contract';

const COUNTER_ASSETS_PATH = resolve(import.meta.dirname, '../contract/managed/counter');
const COIN_PUBLIC_KEY = 'd2dc8d175c0ef7d1f7e5b7f32bd9da5fcd4c60fa1b651f1d312986269c2d3c79';

/**
 * Three proofs with an **empty one in the middle**. An `inner_proof` whose guard was false still
 * contributes an entry, and the ledger matches entries to instructions by position — so a stage
 * that filtered empties would shift `REPORTED[2]` onto instruction 1. The empty entry is the whole
 * point of this fixture.
 */
const REPORTED = [new Uint8Array([1]), new Uint8Array(), new Uint8Array([9])];

/** The ledger 9 runtime, reporting inner proofs on every trace entry. */
const reportingRuntime = {
  ...Runtime,
  readExecution: ((results: Parameters<typeof Runtime.readExecution>[0]) => {
    const view = Runtime.readExecution(results);
    return {
      ...view,
      trace: view.trace.map((entry) => ({ ...entry, innerProofs: REPORTED }))
    };
  }) as unknown as typeof Runtime.readExecution
};

const testLayer = Layer.mergeAll(ZKFileConfiguration.layer(COUNTER_ASSETS_PATH), Configuration.layer).pipe(
  Layer.provideMerge(NodeContext.layer),
  Layer.provide(
    Layer.setConfigProvider(
      ConfigProvider.fromMap(new Map([['KEYS_COIN_PUBLIC', COIN_PUBLIC_KEY]]), { pathDelim: '_' }).pipe(
        ConfigProvider.constantCase
      )
    )
  )
);

describe('inner proofs', () => {
  const executable = Internal.makeExecutable(Ledger, reportingRuntime);

  const contract = CompiledContract.make<CounterContract>('Counter', CounterContract).pipe(
    CompiledContract.withWitnesses({
      private_increment: ({ privateState }) => [{ count: privateState.count + 1 }, []]
    }),
    CompiledContract.withCompiledFileAssets(COUNTER_ASSETS_PATH),
    executable.make,
    executable.provide(testLayer)
  );

  it('forwards what the runtime reported, unchanged', async () => {
    const deployed = await contract.initialize({ count: 0 }).pipe(Effect.runPromise);

    const result = await contract
      .circuit(Contract.ProvableCircuitId<CounterContract>('increment'), {
        address: 'ab'.repeat(32),
        contractState: deployed.public.contractState,
        privateState: { count: 0 }
      } as never)
      .pipe(Effect.runPromise);

    // Kills `innerProofs: []` — the original bug, a ledger 10 call silently missing its proofs.
    // Kills a `.filter(…)` on the way through: the empty middle entry survives, in position.
    for (const call of result.calls) {
      expect(call.private.innerProofs).toEqual(REPORTED);
    }
    expect(result.calls.length).toBeGreaterThan(0);
  });

  it('copies rather than aliasing the runtime’s array', async () => {
    const deployed = await contract.initialize({ count: 0 }).pipe(Effect.runPromise);

    const result = await contract
      .circuit(Contract.ProvableCircuitId<CounterContract>('increment'), {
        address: 'ab'.repeat(32),
        contractState: deployed.public.contractState,
        privateState: { count: 0 }
      } as never)
      .pipe(Effect.runPromise);

    // The executable spreads the reported list. A consumer mutating what it was handed must not
    // reach back into the runtime's own trace entry.
    expect(result.calls[0].private.innerProofs).not.toBe(REPORTED);
    expect(result.calls[0].private.innerProofs).toEqual(REPORTED);
  });
});
