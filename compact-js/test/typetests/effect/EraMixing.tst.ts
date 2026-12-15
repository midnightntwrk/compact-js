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

import * as V8 from '@midnightntwrk/compact-js/v8/effect';
import * as V9 from '@midnightntwrk/compact-js/v9/effect';
import * as V10 from '@midnightntwrk/compact-js/v10/effect';
import { describe, expect, it } from 'tstyche';

/**
 * Where mixing ledger 10 values with another era's is caught (#61), asserted at the public call
 * sites so a widened facade parameter fails here. Each rejection is paired with its own era's
 * call, so a signature that broke for an unrelated reason cannot pass as a rejection.
 */
type IntentOf<E extends typeof V8 | typeof V9 | typeof V10> = ReturnType<E['Ledger']['Intent']['new']>;
type DustOf<E extends typeof V8 | typeof V9 | typeof V10> = NonNullable<IntentOf<E>['dustActions']>;
type OfferOf<E extends typeof V8 | typeof V9 | typeof V10> = NonNullable<IntentOf<E>['guaranteedUnshieldedOffer']>;
type StateOf<E extends typeof V8 | typeof V9 | typeof V10> = ReturnType<E['Ledger']['ContractState']['deserialize']>;

declare const intent8: IntentOf<typeof V8>;
declare const intent9: IntentOf<typeof V9>;
declare const intent10: IntentOf<typeof V10>;
declare const dust8: DustOf<typeof V8>;
declare const dust9: DustOf<typeof V9>;
declare const dust10: DustOf<typeof V10>;
declare const offer9: OfferOf<typeof V9>;
declare const offer10: OfferOf<typeof V10>;
declare const zswap8: V8.Ledger.UnprovenOffer;
declare const zswap9: V9.Ledger.UnprovenOffer;
declare const zswap10: V10.Ledger.UnprovenOffer;
declare const transaction9: V9.Ledger.UnprovenTransaction;
declare const transaction10: V10.Ledger.UnprovenTransaction;
declare const provider10: V10.Ledger.ProvingProvider;
declare const costModel8: V8.Ledger.CostModel;
declare const costModel9: V9.Ledger.CostModel;
declare const costModel10: V10.Ledger.CostModel;
declare const state8: StateOf<typeof V8>;
declare const state9: StateOf<typeof V9>;
declare const state10: StateOf<typeof V10>;

describe('mixing ledger 10 values with another era\'s', () => {
  it('fails the build when composing a transaction or an intent', () => {
    expect(V10.Ledger.transactionFromParts).type.toBeCallableWith('undeployed', undefined, undefined, intent10);
    expect(V10.Ledger.transactionFromParts).type.not.toBeCallableWith('undeployed', undefined, undefined, intent9);
    expect(V10.Ledger.transactionFromParts).type.not.toBeCallableWith('undeployed', undefined, undefined, intent8);
    expect(V9.Ledger.transactionFromParts).type.toBeCallableWith('undeployed', undefined, undefined, intent9);
    expect(V9.Ledger.transactionFromParts).type.not.toBeCallableWith('undeployed', undefined, undefined, intent10);
    expect(V8.Ledger.transactionFromParts).type.toBeCallableWith('undeployed', undefined, undefined, intent8);
    expect(V8.Ledger.transactionFromParts).type.not.toBeCallableWith('undeployed', undefined, undefined, intent10);

    // `dustActions` funds the intent; these are setters the ledger would otherwise drop silently.
    expect(V10.Ledger.setIntentDustActions).type.toBeCallableWith(intent10, dust10);
    expect(V10.Ledger.setIntentDustActions).type.not.toBeCallableWith(intent10, dust9);
    expect(V10.Ledger.setIntentDustActions).type.not.toBeCallableWith(intent10, dust8);
    expect(V9.Ledger.setIntentDustActions).type.toBeCallableWith(intent9, dust9);
    expect(V9.Ledger.setIntentDustActions).type.not.toBeCallableWith(intent9, dust10);

    expect(V10.Ledger.setIntentGuaranteedUnshieldedOffer).type.toBeCallableWith(intent10, offer10);
    expect(V10.Ledger.setIntentGuaranteedUnshieldedOffer).type.not.toBeCallableWith(intent10, offer9);
    expect(V9.Ledger.setIntentGuaranteedUnshieldedOffer).type.toBeCallableWith(intent9, offer9);
    expect(V9.Ledger.setIntentGuaranteedUnshieldedOffer).type.not.toBeCallableWith(intent9, offer10);
    expect(V10.Ledger.setIntentFallibleUnshieldedOffer).type.toBeCallableWith(intent10, offer10);
    expect(V10.Ledger.setIntentFallibleUnshieldedOffer).type.not.toBeCallableWith(intent10, offer9);
    expect(V9.Ledger.setIntentFallibleUnshieldedOffer).type.toBeCallableWith(intent9, offer9);
    expect(V9.Ledger.setIntentFallibleUnshieldedOffer).type.not.toBeCallableWith(intent9, offer10);

    expect(V10.Ledger.transactionFromParts).type.toBeCallableWith('undeployed', zswap10);
    expect(V10.Ledger.transactionFromParts).type.not.toBeCallableWith('undeployed', zswap9);
    expect(V10.Ledger.transactionFromParts).type.not.toBeCallableWith('undeployed', zswap8);
    expect(V10.Ledger.transactionFromParts).type.toBeCallableWith('undeployed', undefined, zswap10);
    expect(V10.Ledger.transactionFromParts).type.not.toBeCallableWith('undeployed', undefined, zswap9);
    expect(V10.Ledger.transactionFromPartsRandomized).type.toBeCallableWith('undeployed', zswap10, zswap10, intent10);
    expect(V10.Ledger.transactionFromPartsRandomized).type.not.toBeCallableWith('undeployed', zswap9);
    expect(V10.Ledger.transactionFromPartsRandomized).type.not.toBeCallableWith('undeployed', undefined, zswap9);
    expect(V10.Ledger.transactionFromPartsRandomized).type.not.toBeCallableWith(
      'undeployed',
      undefined,
      undefined,
      intent9
    );
    expect(V10.Ledger.setTransactionGuaranteedOffer).type.toBeCallableWith(transaction10, zswap10);
    expect(V10.Ledger.setTransactionGuaranteedOffer).type.not.toBeCallableWith(transaction10, zswap9);
    expect(V10.Ledger.setTransactionGuaranteedOffer).type.not.toBeCallableWith(transaction10, zswap8);
    expect(V9.Ledger.setTransactionGuaranteedOffer).type.toBeCallableWith(transaction9, zswap9);
    expect(V9.Ledger.setTransactionGuaranteedOffer).type.not.toBeCallableWith(transaction9, zswap10);

    // Branded, since ledger 9 and 10 would otherwise accept each other's (see `EraBranded`).
    expect(V10.Ledger.proveTransaction).type.toBeCallableWith(transaction10, provider10, costModel10);
    expect(V10.Ledger.proveTransaction).type.not.toBeCallableWith(transaction10, provider10, costModel9);
    expect(V10.Ledger.proveTransaction).type.not.toBeCallableWith(transaction10, provider10, costModel8);
  });

  it('leaves a ledger 9 contract state given to ledger 10, and the reverse, to the run time', () => {
    // The two `ContractState` declarations are mutually assignable, so only `operationForCircuit`'s
    // class check rejects these (`LedgerDualInstantiation.test.ts`). If this starts failing, the
    // eras have become distinct: update `era.ts`.
    expect(V10.Ledger.operationForCircuit).type.toBeCallableWith(state10, 'increment', '00');
    expect(V10.Ledger.operationForCircuit).type.toBeCallableWith(state9, 'increment', '00');
    expect(V9.Ledger.operationForCircuit).type.toBeCallableWith(state10, 'increment', '00');
    // Ledger 8's declaration differs, so that pairing is rejected.
    expect(V10.Ledger.operationForCircuit).type.not.toBeCallableWith(state8, 'increment', '00');
  });
});
