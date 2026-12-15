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

import * as v9EffectEntry from '@midnightntwrk/compact-js/v9/effect';
import * as LedgerV8 from '@midnightntwrk/ledger-v8';
import { Cause, Effect, Exit, Option } from 'effect';
import { describe, expect, it } from 'vitest';

import { makeComposition } from '../../src/effect/internal/ledger/composition.js';

const TTL = new Date('2030-01-01T00:00:00Z');

// wasm-bindgen gives every handle `free`; the ledger's typings leave it out.
const free = (handle: object) => (handle as { free(): void }).free();

const failureOf = <A, E>(exit: Exit.Exit<A, E>) =>
  Exit.isFailure(exit) ? Option.getOrUndefined(Cause.failureOption(exit.cause)) : undefined;

class StubDustActions {}
/** Passes the class check and is then discarded, which no real-ledger handle has been found to do. */
class DiscardedDustActions extends StubDustActions {}

class StubIntent {
  /** The write that puts the previous value back throws, as a ledger call can. */
  refuseRestore = false;
  guaranteedUnshieldedOffer: unknown;
  fallibleUnshieldedOffer: unknown;
  #dustActions: StubDustActions | undefined;

  get dustActions(): StubDustActions | undefined {
    return this.#dustActions;
  }

  // Clears the slot on a discard, as the ledger does.
  set dustActions(value: StubDustActions | undefined) {
    if (value instanceof DiscardedDustActions) {
      this.#dustActions = undefined;
    } else if (this.refuseRestore && this.#dustActions === undefined) {
      throw new Error('write refused');
    } else {
      this.#dustActions = value;
    }
  }
}

const unused = (): never => {
  throw new Error('not part of this stub');
};

const StubLedger = {
  Transaction: { fromParts: unused, fromPartsRandomized: unused },
  Intent: { new: () => new StubIntent() },
  CostModel: { initialCostModel: () => ({}) },
  DustActions: StubDustActions,
  UnshieldedOffer: class {},
  ZswapOffer: class {}
};

describe('a set… write the ledger discards after the class check passed', () => {
  const { setIntentDustActions } = makeComposition(StubLedger);

  const fundedIntent = () => {
    const intent = StubLedger.Intent.new();
    const feePayment = new StubDustActions();
    intent.dustActions = feePayment;
    return { intent, feePayment };
  };

  it('fails naming the discard and puts the previous value back', () => {
    const { intent, feePayment } = fundedIntent();

    const error = failureOf(Effect.runSyncExit(setIntentDustActions(intent, new DiscardedDustActions())));

    expect(error?.message).toContain('Intent.dustActions discarded the dust actions');
    expect(error?.message).not.toContain('could not be put back');
    expect(intent.dustActions).toBe(feePayment);
  });

  it('says so when the previous value could not be put back', () => {
    const { intent } = fundedIntent();
    intent.refuseRestore = true;

    const error = failureOf(Effect.runSyncExit(setIntentDustActions(intent, new DiscardedDustActions())));

    expect(error?.message).toContain('Intent.dustActions discarded the dust actions');
    expect(error?.message).toContain('could not be put back');
  });
});

describe('a set… write of a real handle', () => {
  const L = v9EffectEntry.Ledger;
  const dustActions = () =>
    new L.DustActions<v9EffectEntry.Ledger.SignatureEnabled, v9EffectEntry.Ledger.PreProof>(
      'signature',
      'pre-proof',
      TTL
    );

  // The restore above would also recover the slot, so only the message shows the class check ran.
  it('from another ledger is refused before anything is written', () => {
    const foreign = new LedgerV8.DustActions<LedgerV8.SignatureEnabled, LedgerV8.PreProof>('signature', 'pre-proof', TTL);

    const error = failureOf(Effect.runSyncExit(L.setIntentDustActions(L.Intent.new(TTL), foreign as never)));

    expect(error?.message).toContain('Nothing was written');
  });

  it('that was freed fails as a typed error that warns the ledger may have locked the intent', () => {
    const intent = Effect.runSync(L.setIntentDustActions(L.Intent.new(TTL), dustActions()));
    const freed = dustActions();
    free(freed);

    const error = failureOf(Effect.runSyncExit(L.setIntentDustActions(intent, freed)));

    expect(error?.message).toContain('The intent may no longer be usable');
    // Upstream behaviour, pinned: the ledger leaves the intent locked. If this stops throwing, the
    // ledger has been fixed — update the freed-handle remarks in `internal/ledger/composition.ts`.
    expect(() => intent.serialize()).toThrow(/recursive use of an object/);
  });
});
