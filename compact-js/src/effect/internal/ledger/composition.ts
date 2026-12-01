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

import { Effect } from 'effect';

import * as ContractRuntimeError from '../../ContractRuntimeError.js';
import { tryBoundary as tryConvert, tryBoundaryPromise as tryConvertPromise } from '../boundary.js';

/**
 * Transaction composition, guarded at the ledger's unchecked boundary (midnightntwrk/compact-js#66).
 *
 * @remarks
 * A factory over one era's binding, like `conversions.ts` and for the same reason: an era is an
 * argument, so each facade instantiates these against its own binding and two eras stay live at
 * once.
 *
 * wasm-bindgen guards most entry points with `_assertClass`, but the composition members take
 * `JsValue` and **discard a failed downcast**: a handle from a second instantiation of the ledger —
 * the ordinary shape of a dApp that also holds a wallet SDK — is dropped with no throw and no type
 * error, and `Intent.dustActions` is what carries the fee payment. Each wrapper below performs the
 * call and reads the slot back, failing with a typed error when the value did not land.
 *
 * Read-back rather than an `instanceof` allowlist because the carriers are not enumerable from the
 * typings — nothing marks which parameters are `JsValue`. {@link makeComposition} covers only the
 * members where read-back is *decisive*, which is the ones that set a slot outright. The `add*`
 * family (`addIntent`, `addZswapOffer`, `addCalls`) merges into an existing transaction, where a
 * pre-filled sibling slot masks a discarded handle and a native merge can legitimately leave every
 * observable unchanged — `addIntent({ tag: 'first' }, …)` merges in place, same map, same size. A
 * check that passes on the case it exists to catch is worse than none, so those are pinned as
 * upstream behaviour by `test/effect/LedgerDualInstantiation.test.ts` and left unwrapped.
 *
 * `proveTransaction` is the other exception: it has no slot to read back, so its cost model is
 * checked by class. That is also the hazard a brand cannot reach — `prove`'s own parameter is the
 * ledger's unbranded `CostModel`, which compact-runtime's identical declaration satisfies (see
 * `internal/era.ts`).
 */

/**
 * The transaction members the wrappers reach. Parameters are `never` so any era's concrete types
 * satisfy them; exported because {@link CompositionLedger} names it and declaration emit follows.
 */
export interface ComposableTransaction {
  prove(provider: never, costModel: never): Promise<unknown>;
  guaranteedOffer: unknown;
  readonly fallibleOffer: unknown;
  readonly intents: unknown;
}

/** The three intent slots that take a `JsValue` and discard a foreign handle silently. */
export interface ComposableIntent {
  dustActions: unknown;
  guaranteedUnshieldedOffer: unknown;
  fallibleUnshieldedOffer: unknown;
}

/** The ledger-binding members composition needs. Narrow on purpose: this is not the whole binding. */
export interface CompositionLedger {
  readonly Transaction: {
    fromParts(networkId: string, guaranteed: never, fallible: never, intent: never): ComposableTransaction;
    fromPartsRandomized(networkId: string, guaranteed: never, fallible: never, intent: never): ComposableTransaction;
  };
  readonly Intent: { new: (ttl: Date) => ComposableIntent };
  /** Needed as a *value*: `proveTransaction` checks its argument against this class. */
  readonly CostModel: { initialCostModel(): unknown };
}

/**
 * Builds the guarded transaction-composition members for one era.
 *
 * @param ledger The era's ledger binding (`v8.ts`, `v9.ts`, …).
 *
 * @category constructors
 */
export const makeComposition = <L extends CompositionLedger>(ledger: L) => {
  type UnprovenTransaction = ReturnType<L['Transaction']['fromParts']>;
  type ProvenTransaction = Awaited<ReturnType<UnprovenTransaction['prove']>>;
  type UnprovenIntent = ReturnType<L['Intent']['new']>;
  type UnprovenOffer = NonNullable<Parameters<L['Transaction']['fromParts']>[1]>;
  type UnshieldedOffer = NonNullable<UnprovenIntent['guaranteedUnshieldedOffer']>;
  type DustActions = NonNullable<UnprovenIntent['dustActions']>;
  type ProvingProvider = Parameters<UnprovenTransaction['prove']>[0];
  type CostModel = ReturnType<L['CostModel']['initialCostModel']>;
  type Composed<A> = Effect.Effect<A, ContractRuntimeError.ContractRuntimeError>;

  // The era's own types reach the signatures by projection; the bodies work through these casts, as
  // in `conversions.ts`, because a deferred projection cannot be proved to fit its own binding's
  // `never`-typed declarations.
  const transactionOf = (transaction: UnprovenTransaction) =>
    transaction as unknown as {
      prove(provider: ProvingProvider, costModel: CostModel): Promise<ProvenTransaction>;
      guaranteedOffer: UnprovenOffer | undefined;
      readonly fallibleOffer: unknown;
      readonly intents: unknown;
    };

  const intentOf = (intent: UnprovenIntent) =>
    intent as unknown as {
      dustActions: DustActions | undefined;
      guaranteedUnshieldedOffer: UnshieldedOffer | undefined;
      fallibleUnshieldedOffer: UnshieldedOffer | undefined;
    };

  const Transaction = ledger.Transaction as unknown as {
    fromParts(
      networkId: string,
      guaranteed?: UnprovenOffer,
      fallible?: UnprovenOffer,
      intent?: UnprovenIntent
    ): UnprovenTransaction;
    fromPartsRandomized(
      networkId: string,
      guaranteed?: UnprovenOffer,
      fallible?: UnprovenOffer,
      intent?: UnprovenIntent
    ): UnprovenTransaction;
  };

  const discarded = (member: string, part: string) =>
    ContractRuntimeError.make(
      `${member} discarded the ${part}: it is a handle from a second instantiation of the ledger. ` +
        `Construct it from the same entry you execute with rather than from another copy of the ledger package.`
    );

  // The call and the read-back share one boundary wrapper: the slot getters cross into WASM too, so
  // a rejection there is a failure of the same operation rather than a defect in the guard.
  const guarding = <A>(member: string, call: () => A, discardedPart: (result: A) => string | undefined): Composed<A> =>
    tryConvert(`Unexpected error calling ${member}`, (): { readonly result: A; readonly part?: string } => {
      const result = call();
      return { result, part: discardedPart(result) };
    }).pipe(
      Effect.flatMap(({ result, part }) => (part === undefined ? Effect.succeed(result) : discarded(member, part)))
    );

  // A fresh transaction, so every slot the caller filled must read back filled. Only the supplied
  // ones are checked: an omitted part is legitimately absent.
  const fromParts = (
    member: string,
    compose: () => UnprovenTransaction,
    guaranteed: UnprovenOffer | undefined,
    fallible: UnprovenOffer | undefined,
    intent: UnprovenIntent | undefined
  ): Composed<UnprovenTransaction> =>
    guarding(member, compose, (composed) => {
      const transaction = transactionOf(composed);
      if (guaranteed !== undefined && transaction.guaranteedOffer === undefined) return 'guaranteed offer';
      if (fallible !== undefined && transaction.fallibleOffer === undefined) return 'fallible offer';
      if (intent !== undefined && transaction.intents === undefined) return 'intent';
      return undefined;
    });

  const setting = <A, S>(
    member: string,
    part: string,
    target: A,
    set: (target: A, value: S) => void,
    read: (target: A) => unknown,
    value: S
  ): Composed<A> =>
    guarding(
      member,
      () => {
        set(target, value);
        return target;
      },
      (composed) => (read(composed) === undefined ? part : undefined)
    );

  return {
    /** Composes a transaction from its parts, failing if the ledger discarded one. @category composition */
    transactionFromParts: (
      networkId: string,
      guaranteed?: UnprovenOffer,
      fallible?: UnprovenOffer,
      intent?: UnprovenIntent
    ): Composed<UnprovenTransaction> =>
      fromParts(
        'Transaction.fromParts',
        () => Transaction.fromParts(networkId, guaranteed, fallible, intent),
        guaranteed,
        fallible,
        intent
      ),

    /** As `transactionFromParts`, with the segment ID randomized to allow merging. @category composition */
    transactionFromPartsRandomized: (
      networkId: string,
      guaranteed?: UnprovenOffer,
      fallible?: UnprovenOffer,
      intent?: UnprovenIntent
    ): Composed<UnprovenTransaction> =>
      fromParts(
        'Transaction.fromPartsRandomized',
        () => Transaction.fromPartsRandomized(networkId, guaranteed, fallible, intent),
        guaranteed,
        fallible,
        intent
      ),

    /**
     * Proves `transaction`, failing with a typed error rather than an unhandled rejection.
     *
     * @remarks
     * The cost model must be this era's: compact-runtime declares an identical `CostModel` that
     * `prove`'s own parameter accepts, and the rejection would otherwise land inside WASM.
     *
     * @category composition
     */
    proveTransaction: (
      transaction: UnprovenTransaction,
      provider: ProvingProvider,
      costModel: CostModel
    ): Composed<ProvenTransaction> => {
      const CostModelClass: unknown = ledger.CostModel;
      return typeof CostModelClass === 'function' && (costModel as unknown as object) instanceof CostModelClass
        ? tryConvertPromise('Unexpected error proving the transaction', () =>
            transactionOf(transaction).prove(provider, costModel)
          )
        : ContractRuntimeError.make(
            "Transaction.prove was given a cost model that is not this era's: it comes from " +
              "compact-runtime, or from another copy of the ledger package. Use this entry's " +
              '`Ledger.CostModel.initialCostModel()`.'
          );
    },

    /** Sets the transaction's guaranteed Zswap offer, failing if the ledger discarded it. @category composition */
    transactionWithGuaranteedOffer: (
      transaction: UnprovenTransaction,
      offer: UnprovenOffer
    ): Composed<UnprovenTransaction> =>
      setting(
        'Transaction.guaranteedOffer',
        'Zswap offer',
        transaction,
        (target, value: UnprovenOffer) => {
          transactionOf(target).guaranteedOffer = value;
        },
        (target) => transactionOf(target).guaranteedOffer,
        offer
      ),

    /**
     * Sets the intent's dust actions — its fee payment — failing if the ledger discarded them.
     *
     * @remarks
     * The consequential one: a dropped `dustActions` yields a transaction that looks composed and
     * is unfunded.
     *
     * @category composition
     */
    intentWithDustActions: (intent: UnprovenIntent, dustActions: DustActions): Composed<UnprovenIntent> =>
      setting(
        'Intent.dustActions',
        'dust actions',
        intent,
        (target, value: DustActions) => {
          intentOf(target).dustActions = value;
        },
        (target) => intentOf(target).dustActions,
        dustActions
      ),

    /** Sets the intent's guaranteed unshielded offer, failing if the ledger discarded it. @category composition */
    intentWithGuaranteedUnshieldedOffer: (
      intent: UnprovenIntent,
      offer: UnshieldedOffer
    ): Composed<UnprovenIntent> =>
      setting(
        'Intent.guaranteedUnshieldedOffer',
        'unshielded offer',
        intent,
        (target, value: UnshieldedOffer) => {
          intentOf(target).guaranteedUnshieldedOffer = value;
        },
        (target) => intentOf(target).guaranteedUnshieldedOffer,
        offer
      ),

    /** Sets the intent's fallible unshielded offer, failing if the ledger discarded it. @category composition */
    intentWithFallibleUnshieldedOffer: (intent: UnprovenIntent, offer: UnshieldedOffer): Composed<UnprovenIntent> =>
      setting(
        'Intent.fallibleUnshieldedOffer',
        'unshielded offer',
        intent,
        (target, value: UnshieldedOffer) => {
          intentOf(target).fallibleUnshieldedOffer = value;
        },
        (target) => intentOf(target).fallibleUnshieldedOffer,
        offer
      )
  };
};
