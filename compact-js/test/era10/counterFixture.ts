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
 * The era 10 counter fixture: its type, and the dynamic import that loads it.
 *
 * `yarn compact-v10` generates this contract with compactc 0.37.0-rc.0 and the `managed-v10`
 * tree is gitignored, so a clean checkout has no artifact and no `.d.ts` — hence a run-time
 * `import()` and a hand-written type. Do not make it static: `test-typecheck` must pass before
 * `yarn compact-v10` runs.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { type Contract } from '@midnightntwrk/compact-js/v10/effect';
import { describe } from 'vitest';

import type * as V0_22 from '../../src/effect/internal/runtime/v0_22.js';

/** The generated assets `yarn compact-v10-counter` writes. */
export const ERA10_COUNTER = resolve(import.meta.dirname, '../contract/managed-v10/counter');

// `describe.skip` when the fixture is absent — safe only because `Fixtures.test.ts` does not skip,
// so a CI leg that cannot run compactc fails there rather than reporting nothing.
export const describeWithFixture: typeof describe.skip = existsSync(
  resolve(ERA10_COUNTER, 'contract/index.js')
)
  ? describe
  : describe.skip;

/** The private state `counter.compact`'s witness reads and writes. */
export type CounterPrivateState = { readonly count: number };

/** The counter's public ledger, as `managed-v10/counter/contract` declares it. */
type CounterLedger = { readonly round: bigint };

export type CounterWitnesses = {
  private_increment(
    context: Contract.WitnessContext<CounterLedger, CounterPrivateState>
  ): [CounterPrivateState, []];
};

type CounterCircuits = {
  increment(context: V0_22.CircuitContext<CounterPrivateState>): V0_22.CircuitResults<CounterPrivateState, []>;
  decrement(
    context: V0_22.CircuitContext<CounterPrivateState>,
    amount: bigint
  ): V0_22.CircuitResults<CounterPrivateState, []>;
  reset(context: V0_22.CircuitContext<CounterPrivateState>): V0_22.CircuitResults<CounterPrivateState, []>;
};

/**
 * The era 10 counter, typed as the artifact really is. Satisfies `Contract<CounterPrivateState>`.
 */
export type Era10CounterContract = {
  witnesses: CounterWitnesses;
  circuits: CounterCircuits;
  impureCircuits: CounterCircuits;
  provableCircuits: CounterCircuits;
  initialState(
    context: V0_22.ConstructorContext<CounterPrivateState>
  ): V0_22.ConstructorResult<CounterPrivateState>;
};

/**
 * Loads the generated fixture.
 */
export const loadEra10Counter = async (): Promise<{
  Contract: new (witnesses: CounterWitnesses) => Era10CounterContract;
}> =>
  (await import(resolve(ERA10_COUNTER, 'contract/index.js'))) as {
    Contract: new (witnesses: CounterWitnesses) => Era10CounterContract;
  };
