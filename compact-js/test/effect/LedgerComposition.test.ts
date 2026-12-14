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

// The composition guards (#66). `LedgerDualInstantiation.test.ts` pins what the ledger does with a
// handle from a second instantiation — discards it, in silence; this pins what the facade does
// about it. Each case is run twice, so a guard cannot pass by rejecting everything.
//
// One case list per era rather than one generic builder: a generic body is checked against its
// constraint, which would reintroduce the cross-era mixing the seam forbids. A consumer composes
// against one era; so does this.

import { ContractRuntimeError } from '@midnightntwrk/compact-js/effect';
import * as v8EffectEntry from '@midnightntwrk/compact-js/v8/effect';
import * as v9EffectEntry from '@midnightntwrk/compact-js/v9/effect';
import { CostModel as RuntimeV0_22CostModel } from '@midnightntwrk/compact-runtime-v1';
import * as LedgerV8 from '@midnightntwrk/ledger-v8';
import * as LedgerV9 from '@midnightntwrk/ledger-v9';
import { CostModel as RuntimeV0_16CostModel } from 'compact-runtime-ledger8';
import { Cause, Effect, Exit, Option } from 'effect';
import { describe, expect, it } from 'vitest';

import { unprovenZswapOffer } from './ledgerFixtures.js';

const NETWORK_ID = 'undeployed';
const TTL = new Date('2030-01-01T00:00:00Z');

/** One guarded member, called twice: once with this era's own handle, once with a foreign one. */
interface Carrier {
  readonly name: string;
  /** The ledger member the failure names, which is what the foreign case matches on. */
  readonly member: string;
  readonly own: () => Effect.Effect<unknown, ContractRuntimeError.ContractRuntimeError>;
  readonly foreign: () => Effect.Effect<unknown, ContractRuntimeError.ContractRuntimeError>;
}

const v9Carriers = (): readonly Carrier[] => {
  const L = v9EffectEntry.Ledger;
  const ownOffer = unprovenZswapOffer(LedgerV9) as v9EffectEntry.Ledger.UnprovenOffer;
  const foreignOffer = unprovenZswapOffer(LedgerV8) as never;
  const ownDust = () =>
    new L.DustActions<v9EffectEntry.Ledger.SignatureEnabled, v9EffectEntry.Ledger.PreProof>(
      'signature',
      'pre-proof',
      TTL
    );
  const foreignDust = () =>
    new LedgerV8.DustActions<LedgerV8.SignatureEnabled, LedgerV8.PreProof>('signature', 'pre-proof', TTL) as never;
  const transaction = () => Effect.runSync(L.transactionFromParts(NETWORK_ID, undefined, undefined, L.Intent.new(TTL)));
  const provider: v9EffectEntry.Ledger.ProvingProvider = {
    check: () => Promise.resolve([]),
    prove: () => Promise.resolve(new Uint8Array()),
    lookupKey: () => Promise.resolve(undefined)
  };

  return [
    {
      name: 'transactionFromParts (intent)',
      member: 'Transaction.fromParts',
      own: () => L.transactionFromParts(NETWORK_ID, undefined, undefined, L.Intent.new(TTL)),
      foreign: () => L.transactionFromParts(NETWORK_ID, undefined, undefined, LedgerV8.Intent.new(TTL) as never)
    },
    {
      name: 'transactionFromParts (guaranteed offer)',
      member: 'Transaction.fromParts',
      own: () => L.transactionFromParts(NETWORK_ID, ownOffer),
      foreign: () => L.transactionFromParts(NETWORK_ID, foreignOffer)
    },
    {
      name: 'transactionFromParts (fallible offer)',
      member: 'Transaction.fromParts',
      own: () => L.transactionFromParts(NETWORK_ID, undefined, ownOffer),
      foreign: () => L.transactionFromParts(NETWORK_ID, undefined, foreignOffer)
    },
    {
      name: 'transactionFromPartsRandomized (intent)',
      member: 'Transaction.fromPartsRandomized',
      own: () => L.transactionFromPartsRandomized(NETWORK_ID, undefined, undefined, L.Intent.new(TTL)),
      foreign: () =>
        L.transactionFromPartsRandomized(NETWORK_ID, undefined, undefined, LedgerV8.Intent.new(TTL) as never)
    },
    {
      name: 'transactionFromPartsRandomized (guaranteed offer)',
      member: 'Transaction.fromPartsRandomized',
      own: () => L.transactionFromPartsRandomized(NETWORK_ID, ownOffer),
      foreign: () => L.transactionFromPartsRandomized(NETWORK_ID, foreignOffer)
    },
    {
      name: 'transactionFromPartsRandomized (fallible offer)',
      member: 'Transaction.fromPartsRandomized',
      own: () => L.transactionFromPartsRandomized(NETWORK_ID, undefined, ownOffer),
      foreign: () => L.transactionFromPartsRandomized(NETWORK_ID, undefined, foreignOffer)
    },
    {
      name: 'setTransactionGuaranteedOffer',
      member: 'Transaction.guaranteedOffer',
      own: () => L.setTransactionGuaranteedOffer(transaction(), ownOffer),
      foreign: () => L.setTransactionGuaranteedOffer(transaction(), foreignOffer)
    },
    {
      name: 'setIntentDustActions',
      member: 'Intent.dustActions',
      own: () => L.setIntentDustActions(L.Intent.new(TTL), ownDust()),
      foreign: () => L.setIntentDustActions(L.Intent.new(TTL), foreignDust())
    },
    {
      name: 'setIntentGuaranteedUnshieldedOffer',
      member: 'Intent.guaranteedUnshieldedOffer',
      own: () => L.setIntentGuaranteedUnshieldedOffer(L.Intent.new(TTL), L.UnshieldedOffer.new([], [], [])),
      foreign: () =>
        L.setIntentGuaranteedUnshieldedOffer(L.Intent.new(TTL), LedgerV8.UnshieldedOffer.new([], [], []) as never)
    },
    {
      name: 'setIntentFallibleUnshieldedOffer',
      member: 'Intent.fallibleUnshieldedOffer',
      own: () => L.setIntentFallibleUnshieldedOffer(L.Intent.new(TTL), L.UnshieldedOffer.new([], [], [])),
      foreign: () =>
        L.setIntentFallibleUnshieldedOffer(L.Intent.new(TTL), LedgerV8.UnshieldedOffer.new([], [], []) as never)
    },
    {
      // The one hazard that is not a second instantiation: compact-runtime declares its own
      // identical `CostModel`, and `prove`'s parameter is the ledger's unbranded one.
      name: 'proveTransaction',
      member: 'Transaction.prove',
      own: () => L.proveTransaction(transaction(), provider, L.CostModel.initialCostModel()),
      foreign: () => L.proveTransaction(transaction(), provider, RuntimeV0_22CostModel.initialCostModel() as never)
    }
  ];
};

const v8Carriers = (): readonly Carrier[] => {
  const L = v8EffectEntry.Ledger;
  const ownOffer = unprovenZswapOffer(LedgerV8) as v8EffectEntry.Ledger.UnprovenOffer;
  const foreignOffer = unprovenZswapOffer(LedgerV9) as never;
  const ownDust = () =>
    new L.DustActions<v8EffectEntry.Ledger.SignatureEnabled, v8EffectEntry.Ledger.PreProof>(
      'signature',
      'pre-proof',
      TTL
    );
  const foreignDust = () =>
    new LedgerV9.DustActions<LedgerV9.SignatureEnabled, LedgerV9.PreProof>('signature', 'pre-proof', TTL) as never;
  const transaction = () => Effect.runSync(L.transactionFromParts(NETWORK_ID, undefined, undefined, L.Intent.new(TTL)));
  // Ledger 8's provider is `check` + `prove`; `lookupKey` arrived with ledger 9.
  const provider: v8EffectEntry.Ledger.ProvingProvider = {
    check: () => Promise.resolve([]),
    prove: () => Promise.resolve(new Uint8Array())
  };

  return [
    {
      name: 'transactionFromParts (intent)',
      member: 'Transaction.fromParts',
      own: () => L.transactionFromParts(NETWORK_ID, undefined, undefined, L.Intent.new(TTL)),
      foreign: () => L.transactionFromParts(NETWORK_ID, undefined, undefined, LedgerV9.Intent.new(TTL) as never)
    },
    {
      name: 'transactionFromParts (guaranteed offer)',
      member: 'Transaction.fromParts',
      own: () => L.transactionFromParts(NETWORK_ID, ownOffer),
      foreign: () => L.transactionFromParts(NETWORK_ID, foreignOffer)
    },
    {
      name: 'transactionFromParts (fallible offer)',
      member: 'Transaction.fromParts',
      own: () => L.transactionFromParts(NETWORK_ID, undefined, ownOffer),
      foreign: () => L.transactionFromParts(NETWORK_ID, undefined, foreignOffer)
    },
    {
      name: 'transactionFromPartsRandomized (intent)',
      member: 'Transaction.fromPartsRandomized',
      own: () => L.transactionFromPartsRandomized(NETWORK_ID, undefined, undefined, L.Intent.new(TTL)),
      foreign: () =>
        L.transactionFromPartsRandomized(NETWORK_ID, undefined, undefined, LedgerV9.Intent.new(TTL) as never)
    },
    {
      name: 'transactionFromPartsRandomized (guaranteed offer)',
      member: 'Transaction.fromPartsRandomized',
      own: () => L.transactionFromPartsRandomized(NETWORK_ID, ownOffer),
      foreign: () => L.transactionFromPartsRandomized(NETWORK_ID, foreignOffer)
    },
    {
      name: 'transactionFromPartsRandomized (fallible offer)',
      member: 'Transaction.fromPartsRandomized',
      own: () => L.transactionFromPartsRandomized(NETWORK_ID, undefined, ownOffer),
      foreign: () => L.transactionFromPartsRandomized(NETWORK_ID, undefined, foreignOffer)
    },
    {
      name: 'setTransactionGuaranteedOffer',
      member: 'Transaction.guaranteedOffer',
      own: () => L.setTransactionGuaranteedOffer(transaction(), ownOffer),
      foreign: () => L.setTransactionGuaranteedOffer(transaction(), foreignOffer)
    },
    {
      name: 'setIntentDustActions',
      member: 'Intent.dustActions',
      own: () => L.setIntentDustActions(L.Intent.new(TTL), ownDust()),
      foreign: () => L.setIntentDustActions(L.Intent.new(TTL), foreignDust())
    },
    {
      name: 'setIntentGuaranteedUnshieldedOffer',
      member: 'Intent.guaranteedUnshieldedOffer',
      own: () => L.setIntentGuaranteedUnshieldedOffer(L.Intent.new(TTL), L.UnshieldedOffer.new([], [], [])),
      foreign: () =>
        L.setIntentGuaranteedUnshieldedOffer(L.Intent.new(TTL), LedgerV9.UnshieldedOffer.new([], [], []) as never)
    },
    {
      name: 'setIntentFallibleUnshieldedOffer',
      member: 'Intent.fallibleUnshieldedOffer',
      own: () => L.setIntentFallibleUnshieldedOffer(L.Intent.new(TTL), L.UnshieldedOffer.new([], [], [])),
      foreign: () =>
        L.setIntentFallibleUnshieldedOffer(L.Intent.new(TTL), LedgerV9.UnshieldedOffer.new([], [], []) as never)
    },
    {
      name: 'proveTransaction',
      member: 'Transaction.prove',
      own: () => L.proveTransaction(transaction(), provider, L.CostModel.initialCostModel()),
      foreign: () => L.proveTransaction(transaction(), provider, RuntimeV0_16CostModel.initialCostModel() as never)
    }
  ];
};

// Tupled explicitly: inferred from the literal, `describe.each` widens the pair to a union and the
// callback's second parameter stops being callable.
const ENTRIES: readonly (readonly [string, () => readonly Carrier[]])[] = [
  ['/v9/effect', v9Carriers],
  ['/v8/effect', v8Carriers]
];

describe.each(ENTRIES)('guarded transaction composition on %s', (_entry, carriersOf) => {
  const carriers = carriersOf();

  it.each(carriers)('$name composes with a handle from this entry', async ({ own }) => {
    expect(Exit.isSuccess(await Effect.runPromiseExit(own()))).toBe(true);
  });

  it.each(carriers)('$name rejects a foreign handle instead of dropping it', async ({ foreign, member }) => {
    const exit = await Effect.runPromiseExit(foreign());
    const error = Exit.isFailure(exit) ? Option.getOrUndefined(Cause.failureOption(exit.cause)) : undefined;

    // `failureOption` holds nothing for a defect, so this also pins that the guard fails in the
    // declared error channel rather than throwing past the caller's `catchAll`.
    expect(ContractRuntimeError.isRuntimeError(error)).toBe(true);
    expect(error?.message).toContain(member);
  });
});

describe('a rejected write', () => {
  // The ledger *clears* a slot it refuses to fill, so a guard that wrote first and checked after
  // took the caller's previous value with it — for `dustActions`, the fee payment, which is the
  // unfunded intent this module exists to prevent, reached through the guard meant to stop it.
  // Rejecting by class before the write is what keeps this green; the restore in `setting` is the
  // backstop for a handle that passes that check and is discarded anyway.
  it('leaves an intent that already carried a fee payment exactly as it was', () => {
    const L = v9EffectEntry.Ledger;
    const intent = Effect.runSync(
      L.setIntentDustActions(
        L.Intent.new(TTL),
        new L.DustActions<v9EffectEntry.Ledger.SignatureEnabled, v9EffectEntry.Ledger.PreProof>(
          'signature',
          'pre-proof',
          TTL
        )
      )
    );
    const before = intent.serialize();

    const exit = Effect.runSyncExit(
      L.setIntentDustActions(
        intent,
        new LedgerV8.DustActions<LedgerV8.SignatureEnabled, LedgerV8.PreProof>(
          'signature',
          'pre-proof',
          TTL
        ) as never
      )
    );

    expect(Exit.isFailure(exit)).toBe(true);
    expect(intent.dustActions).toBeDefined();
    expect(intent.serialize()).toEqual(before);
  });
});

describe('a proving failure', () => {
  it('reaches the caller as a typed failure naming the provider\'s error', async () => {
    const L = v9EffectEntry.Ledger;
    // An offer gives `prove` something to prove; an intent-only transaction never calls the provider.
    const transaction = Effect.runSync(
      L.transactionFromParts(NETWORK_ID, unprovenZswapOffer(LedgerV9) as v9EffectEntry.Ledger.UnprovenOffer)
    );
    const unavailable = new Error('proving service unavailable');
    const provider: v9EffectEntry.Ledger.ProvingProvider = {
      check: () => Promise.reject(unavailable),
      prove: () => Promise.reject(unavailable),
      lookupKey: () => Promise.resolve(undefined)
    };

    const exit = await Effect.runPromiseExit(
      L.proveTransaction(transaction, provider, L.CostModel.initialCostModel())
    );
    const error = Exit.isFailure(exit) ? Option.getOrUndefined(Cause.failureOption(exit.cause)) : undefined;

    expect(ContractRuntimeError.isRuntimeError(error)).toBe(true);
    // The ledger re-wraps the provider's rejection, so only its message survives to compare.
    expect(String(error?.cause)).toContain(unavailable.message);
  });
});
