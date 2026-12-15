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

// Pins *upstream* behaviour, and what the era facades inherit of it: wasm-bindgen guards most
// entry points with `_assertClass`, but a handful take `JsValue` and discard the failed downcast,
// so a foreign handle reads back as absent. The condition is dual instantiation, not era mismatch —
// two copies of the *same* version behave identically. When an `UNGUARDED` case starts throwing,
// move it to `GUARDED`.

import { type ContractRuntimeError, Ledger as V9Ledger } from '@midnightntwrk/compact-js/v9/effect';
import { Ledger as V10Ledger } from '@midnightntwrk/compact-js/v10/effect';
import * as LedgerV8 from '@midnightntwrk/ledger-v8';
import * as LedgerV9 from '@midnightntwrk/ledger-v9';
import * as LedgerV10 from '@midnightntwrk/ledger-v10';
import { Effect, Either, Option } from 'effect';
import { describe, expect, it } from 'vitest';

import { type Era, ERA_PAIRS } from './eraMatrix.js';
import { unprovenZswapOffer } from './ledgerFixtures.js';

const TTL = new Date('2030-01-01T00:00:00Z');
const NETWORK_ID = 'undeployed';

const LEDGERS: Readonly<Record<number, object>> = { 8: LedgerV8, 9: LedgerV9, 10: LedgerV10 };

// Only run-time behaviour is under test, so the suite is typed once, against ledger 8 and 9, and
// every pair's packages are cast to those types.
const ledgerOf = (era: Era) => {
  const ledger = LEDGERS[era.ledger];
  if (ledger === undefined) throw new Error(`Ledger ${era.ledger} has no package in LEDGERS; add it.`);
  return ledger;
};

const PAIRS = ERA_PAIRS.map(({ subject, other }) => ({
  from: other.ledger,
  to: subject.ledger,
  Foreign: ledgerOf(other) as typeof LedgerV8,
  Native: ledgerOf(subject) as typeof LedgerV9
}));

describe.each(PAIRS)('a ledger $from handle passed to ledger $to', ({ Foreign, Native }) => {
  const foreignIntent = () => Foreign.Intent.new(TTL) as never;
  const foreignOffer = () => Foreign.UnshieldedOffer.new([], [], []) as never;
  const foreignZswapOffer = () => unprovenZswapOffer(Foreign) as never;
  const nativeZswapOffer = () => unprovenZswapOffer(Native) as LedgerV9.UnprovenOffer;
  const foreignDustActions = () =>
    new Foreign.DustActions<LedgerV8.SignatureEnabled, LedgerV8.PreProof>('signature', 'pre-proof', TTL) as never;
  const nativeIntent = () => Native.Intent.new(TTL);
  const nativeOffer = () => Native.UnshieldedOffer.new([], [], []);
  // Explicit type arguments: the marker strings are `S['instance']`, so inference lands on the
  // constraint (`Signaturish, Proofish`) rather than the pair `Intent.dustActions` accepts.
  const nativeDustActions = () =>
    new Native.DustActions<LedgerV9.SignatureEnabled, LedgerV9.PreProof>('signature', 'pre-proof', TTL);

  // Matched on the guard's own message, so a case that stops reaching the call it names fails here
  // rather than passing on an unrelated throw from its own setup.
  const GUARDED: readonly [string, () => unknown, RegExp][] = [
    [
      'Intent.addDeploy',
      () => nativeIntent().addDeploy(new Foreign.ContractDeploy(new Foreign.ContractState()) as never),
      /expected instance of ContractDeploy/
    ],
    ['new ChargedState', () => new Native.ChargedState(Foreign.StateValue.newNull() as never), /instance of StateValue/],
    ['new ContractDeploy', () => new Native.ContractDeploy(new Foreign.ContractState() as never), /instance of ContractState/],
    [
      'partitionTranscripts',
      () =>
        Native.partitionTranscripts(
          [
            new Foreign.PreTranscript(
              new Foreign.QueryContext(
                new Foreign.ChargedState(Foreign.StateValue.newNull()),
                Foreign.sampleContractAddress()
              ),
              []
            ) as never
          ],
          Native.LedgerParameters.initialParameters()
        ),
      /Expected PreTranscript/
    ]
  ];

  it.each(GUARDED)('is rejected by %s', (_name, call, message) => {
    expect(call).toThrow(message);
  });

  // Each case sets a value twice — native, then foreign — and reads it back. The native read proves
  // the setter works at all, so a case cannot pass vacuously on a member that is simply absent.
  const UNGUARDED: readonly [string, (which: 'native' | 'foreign') => unknown][] = [
    [
      'Transaction.fromParts',
      (w) =>
        Native.Transaction.fromParts(NETWORK_ID, undefined, undefined, w === 'native' ? nativeIntent() : foreignIntent())
          .intents
    ],
    [
      'Transaction.fromPartsRandomized',
      (w) =>
        Native.Transaction.fromPartsRandomized(
          NETWORK_ID,
          undefined,
          undefined,
          w === 'native' ? nativeIntent() : foreignIntent()
        ).intents
    ],
    [
      'Intent.guaranteedUnshieldedOffer',
      (w) => {
        const intent = nativeIntent();
        intent.guaranteedUnshieldedOffer = w === 'native' ? nativeOffer() : foreignOffer();
        return intent.guaranteedUnshieldedOffer;
      }
    ],
    [
      'Intent.fallibleUnshieldedOffer',
      (w) => {
        const intent = nativeIntent();
        intent.fallibleUnshieldedOffer = w === 'native' ? nativeOffer() : foreignOffer();
        return intent.fallibleUnshieldedOffer;
      }
    ],
    [
      // Neither of the next two is in #66's list, and nothing in the typings marks a `JsValue`
      // parameter — which is why the facade guards by reading the slot back rather than by an
      // enumerated class list. They are also the two the facade does *not* wrap: both merge into an
      // existing transaction, where a native merge can legitimately leave every observable
      // unchanged (`addIntent({ tag: 'first' }, …)` merges in place, same map, same size), so a
      // read-back guard there would pass on the case it exists to catch.
      'Transaction.addIntent',
      (w) =>
        Native.Transaction.fromParts(NETWORK_ID).addIntent(
          { tag: 'specific', value: 1 },
          w === 'native' ? nativeIntent() : foreignIntent()
        ).intents
    ],
    [
      'Transaction.addZswapOffer',
      (w) =>
        Native.Transaction.fromParts(NETWORK_ID).addZswapOffer(
          { tag: 'guaranteedOnly' },
          w === 'native' ? nativeZswapOffer() : foreignZswapOffer()
        ).guaranteedOffer
    ],
    [
      // The consequential one: `dustActions` carries the intent's fee payment, so dropping it
      // yields a transaction that looks composed and is unfunded.
      'Intent.dustActions',
      (w) => {
        const intent = nativeIntent();
        intent.dustActions = w === 'native' ? nativeDustActions() : foreignDustActions();
        return intent.dustActions;
      }
    ]
  ];

  it.each(UNGUARDED)('is silently discarded by %s, which does not throw', (_name, set) => {
    expect(set('native')).toBeDefined();
    expect(set('foreign')).toBeUndefined();
  });

  it('is not the only thing those setters swallow — a wrong class is accepted just as quietly', () => {
    // The parameter is simply unchecked. The descriptor lookup is this case's vacuity control:
    // assigning to a property a wasm-bindgen handle does not declare silently creates an own
    // property, so without it an upstream rename would leave this test green.
    const tx = Native.Transaction.fromParts(NETWORK_ID, undefined, undefined, nativeIntent());
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(tx), 'guaranteedOffer')?.set;
    const before = tx.serialize();
    const control = Native.Transaction.fromParts(NETWORK_ID, undefined, undefined, nativeIntent());

    control.guaranteedOffer = nativeZswapOffer();
    tx.guaranteedOffer = nativeOffer() as never;

    expect(setter).toBeTypeOf('function');
    expect(control.guaranteedOffer).toBeDefined();
    expect(tx.guaranteedOffer).toBeUndefined();
    expect(tx.serialize()).toEqual(before);
  });
});

// What `era.ts` says of `ContractState`, whose two declarations are mutually assignable, so only
// the run time can tell them apart: by the serialized header, or by `operationForCircuit`'s guard.
const asLedger9 = (ledger: object) => ledger as typeof LedgerV9;
const asFacade10 = (facade: object) => facade as typeof V10Ledger;

describe.each([
  { from: 9, to: 10, Foreign: LedgerV9, Native: asLedger9(LedgerV10), facade: V10Ledger },
  { from: 10, to: 9, Foreign: asLedger9(LedgerV10), Native: LedgerV9, facade: asFacade10(V9Ledger) }
])('a ledger $from contract state given to the ledger $to facade', ({ to, Foreign, Native, facade }) => {
  const stateOf = (ledger: typeof LedgerV9) => {
    const state = new ledger.ContractState();
    state.setOperation('increment', new ledger.ContractOperation());
    return state;
  };
  const failureOf = <A>(effect: Effect.Effect<A, ContractRuntimeError.ContractRuntimeError>) =>
    Either.getLeft(Effect.runSync(Effect.either(effect))).pipe(Option.getOrUndefined);

  it('is rejected by toRuntimeContractState, at the serialized header', () => {
    expect(failureOf(facade.toRuntimeContractState(stateOf(Native)))).toBeUndefined();
    expect(String(failureOf(facade.toRuntimeContractState(stateOf(Foreign)))?.cause)).toMatch(
      /expected header tag 'midnight:contract-state\[v\d+\]:'/
    );
  });

  it('is rejected by operationForCircuit, before it can hand back the foreign era\'s operation', () => {
    expect(Effect.runSync(facade.operationForCircuit(stateOf(Native), 'increment', '00'))).toBeInstanceOf(
      Native.ContractOperation
    );
    expect(failureOf(facade.operationForCircuit(stateOf(Foreign), 'increment', '00'))?.message).toMatch(
      new RegExp(`is not ledger ${to}'s`)
    );
  });
});
