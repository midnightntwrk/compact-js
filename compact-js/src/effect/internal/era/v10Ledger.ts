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
 * The **ledger 10** `Ledger` facade — pinned to that era, independent of `current.ts`.
 *
 * @remarks
 * The twin of `v9Ledger.ts`, and what makes `/v10/effect` an era-pinned entry rather than a second
 * name for the build's bound era; see that module for why an entry that re-exported
 * `effect/Ledger.ts` would silently follow an era swap.
 *
 * Both halves of the era pair are passed to one conversions factory, so a mismatched pair is a
 * construction error rather than a run-time surprise. The bodies live in
 * `internal/ledger/conversions.ts` and are shared with every other era; only the binding differs.
 *
 * This docblock carries no internal-marker JSDoc tag, for the reason `v9Ledger.ts` records: a
 * module docblock attaches to the file's first statement, so under `stripInternal` the marker
 * would delete the `effect` import while every conversion below went on returning an
 * `Effect.Effect<…>`. Privacy comes from `package.json` `exports` blocking `./effect/internal/*`.
 */
import { Effect } from 'effect';

import * as ContractRuntimeError from '../../ContractRuntimeError.js';
import { makeComposition } from '../ledger/composition.js';
import { makeConversions, tryConvert } from '../ledger/conversions.js';
import * as V10 from '../ledger/v10.js';
import * as V2_0_23 from '../runtime/v2_0_23.js';

export { type Era } from '../era.js';
export { tryConvert } from '../ledger/conversions.js';
export * from '../ledger/v10.js';

// Ledger 10 with compact-runtime-v2 0.23 — the era pair `v10.ts` declares via `era.runtimePackage`.
const conversions = makeConversions(V10, V2_0_23);

// The ledger 10 composition members, guarded against a handle from a second instantiation (#66).
const composition = makeComposition(V10);

/** Converts a runtime `ContractState` to ledger 10's. @category conversions */
export const fromRuntimeContractState = conversions.fromRuntimeContractState;

/** Converts a ledger 10 `ContractState` to the paired runtime's. @category conversions */
export const toRuntimeContractState = conversions.toRuntimeContractState;

/** Deserializes ledger-serialized bytes into a ledger 10 `ContractState`. @category conversions */
export const contractStateFromBytes = conversions.contractStateFromBytes;

/** Deserializes ledger-serialized bytes into ledger 10 `LedgerParameters`. @category conversions */
export const parametersFromBytes = conversions.parametersFromBytes;

/** Converts a runtime `ContractMaintenanceAuthority` to ledger 10's. @category conversions */
export const fromRuntimeMaintenanceAuthority = conversions.fromRuntimeMaintenanceAuthority;

/** Converts a runtime `StateValue` to ledger 10's via the shared binary encoding. @category conversions */
export const fromRuntimeStateValue = conversions.fromRuntimeStateValue;

/** Converts a runtime `QueryContext` to ledger 10's. @category conversions */
export const fromRuntimeQueryContext = conversions.fromRuntimeQueryContext;

/**
 * Adapts a platform-js signing key to ledger 10's `SigningKey`.
 *
 * @remarks
 * Returns the `{ tag, value }` pair this era tags keys with, and accepts every scheme in the era's
 * CMA allowlist.
 *
 * @category conversions
 */
export const fromPlatformSigningKey = conversions.fromPlatformSigningKey;

/**
 * Resolves the `ContractOperation` for a circuit from a ledger 10 contract state, failing if absent.
 *
 * @category conversions
 */
export const operationForCircuit: (
  contractState: V10.ContractState,
  circuitId: string,
  contractAddress: string
) => Effect.Effect<V10.ContractOperation, ContractRuntimeError.ContractRuntimeError> = (
  state,
  circuitId,
  contractAddress
) =>
  tryConvert(`Unexpected error resolving the operation for circuit '${circuitId}' on '${contractAddress}'`, () =>
    state.operation(circuitId)
  ).pipe(
    Effect.flatMap((operation) =>
      operation === undefined
        ? ContractRuntimeError.make(
            `Contract state for '${contractAddress}' has no operation for circuit '${circuitId}'.`
          )
        : Effect.succeed(operation)
    )
  );

/** Composes a ledger 10 transaction from its parts, failing if the ledger discarded one. @category composition */
export const transactionFromParts = composition.transactionFromParts;

/** As `transactionFromParts`, with the segment ID randomized to allow merging. @category composition */
export const transactionFromPartsRandomized = composition.transactionFromPartsRandomized;

/** Proves a ledger 10 transaction with ledger 10's cost model. @category composition */
export const proveTransaction = composition.proveTransaction;

/** Sets a transaction's guaranteed Zswap offer in place, returning the same transaction. @category composition */
export const setTransactionGuaranteedOffer = composition.setTransactionGuaranteedOffer;

/** Sets an intent's dust actions — its fee payment — in place, returning the same intent. @category composition */
export const setIntentDustActions = composition.setIntentDustActions;

/** Sets an intent's guaranteed unshielded offer in place, returning the same intent. @category composition */
export const setIntentGuaranteedUnshieldedOffer = composition.setIntentGuaranteedUnshieldedOffer;

/** Sets an intent's fallible unshielded offer in place, returning the same intent. @category composition */
export const setIntentFallibleUnshieldedOffer = composition.setIntentFallibleUnshieldedOffer;
