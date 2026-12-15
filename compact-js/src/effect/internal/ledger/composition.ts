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
 * Transaction composition, guarded at the ledger's unchecked boundary.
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
 * The `set*` members mutate, so a failure must not be destructive: **the ledger clears a slot it
 * refuses to fill**, so a rejected write takes the caller's previous value with it — for
 * `dustActions` that is the fee payment, which would leave a caught error holding exactly the
 * unfunded intent this module exists to prevent. Two things stop that, in order: a foreign handle is
 * rejected by class *before* anything is written, and if the ledger discards a handle that passed
 * that check, the previous value is put back before the failure surfaces. Whether it was is in the
 * message rather than assumed.
 *
 * Neither reaches a write that **throws**. A freed handle passes the class check, and the ledger then
 * throws mid-write and leaves the target locked: every later use of it throws too. The failure
 * message says the target may be unusable, because nothing here can undo that.
 *
 * `proveTransaction` is the other exception: it has no slot to read back, so its cost model is
 * checked by class alone. That is also the hazard a brand cannot reach — `prove`'s own parameter is
 * the ledger's unbranded `CostModel`, which compact-runtime's identical declaration satisfies (see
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
  /**
   * Needed as *values*, not as types: each member below checks its argument against the era's own
   * class before writing it. Typed `unknown` because only presence matters here — `LedgerBinding`
   * is where their shapes are pinned.
   */
  readonly CostModel: { initialCostModel(): unknown };
  readonly DustActions: unknown;
  readonly UnshieldedOffer: unknown;
  readonly ZswapOffer: unknown;
}

/**
 * Whether `value` is a handle from the instantiation `cls` came from.
 *
 * @remarks
 * Two copies of the ledger — the same version twice, or two eras — are two module instances with
 * two prototypes, so this separates them where no type can: the declarations a dual instantiation
 * produces are identical, and for `CostModel` compact-runtime's are identical too.
 */
const isOwn = (value: unknown, cls: unknown): boolean =>
  typeof cls === 'function' && typeof value === 'object' && value !== null && value instanceof cls;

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

  const fromAnotherLedger =
    'Construct it from the same entry you execute with rather than from another copy of the ledger package.';

  const discarded = (member: string, part: string, restored = true) =>
    ContractRuntimeError.make(
      `${member} discarded the ${part}: it is a handle from a second instantiation of the ledger. ` +
        fromAnotherLedger +
        // Only ever appended on the path where the ledger took a value that passed the class check
        // and dropped it anyway, and putting the old one back then failed too.
        (restored ? '' : ' The value the slot held before this call could not be put back.')
    );

  const foreign = (member: string, part: string) =>
    ContractRuntimeError.make(
      `${member} was given a ${part} from a second instantiation of the ledger, which the ledger would ` +
        `discard in silence. Nothing was written. ` +
        fromAnotherLedger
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

  // Restoring is itself a boundary call, so it can fail. Reported rather than swallowed: the
  // failure being raised is the discarded handle, and replacing it with a restore failure would
  // lose the diagnosis, but a caller whose value did not come back has to be told.
  const putBack = <A, S>(target: A, set: (target: A, value: S | undefined) => void, previous: S | undefined) => {
    try {
      set(target, previous);
      return true;
    } catch {
      return false;
    }
  };

  const ownerOf = (member: string) => member.slice(0, member.indexOf('.')).toLowerCase();

  const setting = <A, S>(
    member: string,
    part: string,
    ownClass: unknown,
    target: A,
    set: (target: A, value: S | undefined) => void,
    read: (target: A) => S | undefined,
    value: S
  ): Composed<A> =>
    isOwn(value, ownClass)
      ? tryConvert(
          `Unexpected error calling ${member}. The ${ownerOf(member)} may no longer be usable: the ` +
            'ledger can leave it locked when a write throws.',
          (): { readonly landed: boolean; readonly restored: boolean } => {
            const previous = read(target);
            set(target, value);

            return read(target) !== undefined
              ? { landed: true, restored: true }
              : { landed: false, restored: putBack(target, set, previous) };
          }
        ).pipe(
          Effect.flatMap(({ landed, restored }) =>
            landed ? Effect.succeed(target) : discarded(member, part, restored)
          )
        )
      : foreign(member, part);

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
    ): Composed<ProvenTransaction> =>
      isOwn(costModel, ledger.CostModel)
        ? tryConvertPromise('Unexpected error proving the transaction', () =>
            transactionOf(transaction).prove(provider, costModel)
          )
        : ContractRuntimeError.make(
            "Transaction.prove was given a cost model that is not this era's: it comes from " +
              "compact-runtime, or from another copy of the ledger package. Use this entry's " +
              '`Ledger.CostModel.initialCostModel()`.'
          ),

    /**
     * Sets `transaction`'s guaranteed Zswap offer **in place**, returning the same transaction.
     *
     * @remarks
     * Named for what it does: the ledger has no copy, so this mutates its argument. A rejected or
     * discarded offer leaves the transaction as it found it; a write that throws may not.
     *
     * @category composition
     */
    setTransactionGuaranteedOffer: (
      transaction: UnprovenTransaction,
      offer: UnprovenOffer
    ): Composed<UnprovenTransaction> =>
      setting(
        'Transaction.guaranteedOffer',
        'Zswap offer',
        ledger.ZswapOffer,
        transaction,
        (target, value: UnprovenOffer | undefined) => {
          transactionOf(target).guaranteedOffer = value;
        },
        (target) => transactionOf(target).guaranteedOffer,
        offer
      ),

    /**
     * Sets `intent`'s dust actions — its fee payment — **in place**, returning the same intent.
     *
     * @remarks
     * The consequential one: a dropped `dustActions` yields a transaction that looks composed and
     * is unfunded, so a rejected or discarded value never leaves the slot cleared.
     *
     * @category composition
     */
    setIntentDustActions: (intent: UnprovenIntent, dustActions: DustActions): Composed<UnprovenIntent> =>
      setting(
        'Intent.dustActions',
        'dust actions',
        ledger.DustActions,
        intent,
        (target, value: DustActions | undefined) => {
          intentOf(target).dustActions = value;
        },
        (target) => intentOf(target).dustActions,
        dustActions
      ),

    /** Sets `intent`'s guaranteed unshielded offer in place, returning the same intent. @category composition */
    setIntentGuaranteedUnshieldedOffer: (
      intent: UnprovenIntent,
      offer: UnshieldedOffer
    ): Composed<UnprovenIntent> =>
      setting(
        'Intent.guaranteedUnshieldedOffer',
        'unshielded offer',
        ledger.UnshieldedOffer,
        intent,
        (target, value: UnshieldedOffer | undefined) => {
          intentOf(target).guaranteedUnshieldedOffer = value;
        },
        (target) => intentOf(target).guaranteedUnshieldedOffer,
        offer
      ),

    /** Sets `intent`'s fallible unshielded offer in place, returning the same intent. @category composition */
    setIntentFallibleUnshieldedOffer: (intent: UnprovenIntent, offer: UnshieldedOffer): Composed<UnprovenIntent> =>
      setting(
        'Intent.fallibleUnshieldedOffer',
        'unshielded offer',
        ledger.UnshieldedOffer,
        intent,
        (target, value: UnshieldedOffer | undefined) => {
          intentOf(target).fallibleUnshieldedOffer = value;
        },
        (target) => intentOf(target).fallibleUnshieldedOffer,
        offer
      )
  };
};
