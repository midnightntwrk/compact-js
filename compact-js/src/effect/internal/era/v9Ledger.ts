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
 * The **ledger 9** `Ledger` facade — pinned to that era, independent of `current.ts`.
 *
 * @remarks
 * The twin of `v8Ledger.ts`, and the reason `/v9/effect` is now an era-pinned entry rather than a
 * second name for the build's bound era. Previously `/v9` re-exported `effect/Ledger.ts`, which
 * resolves `internal/ledger/current.ts`; repointing that at a later era therefore turned `/v9` into
 * an entry for *that* era, with no build error and no failing test — the `/v9`-versus-root parity
 * checks compared an alias against its own target, so they passed by construction. Binding v9 here
 * makes the suffix mean what it says (midnight-sdk#388).
 *
 * `effect/Ledger.ts` keeps its role: it is the facade for the **unsuffixed** entry, which is
 * deliberately "whatever era this build bound". The two agree today and are expected to diverge the
 * first time `current.ts` advances — that divergence is the point, not a defect.
 *
 * Both halves of the era pair are passed to one conversions factory, so a mismatched pair is a
 * construction error rather than a run-time surprise. The bodies live in
 * `internal/ledger/conversions.ts` and are shared with every other era; only the binding differs.
 *
 * This docblock carries no internal-marker JSDoc tag. A module docblock attaches to the file's
 * first statement, an import, so under `stripInternal` the marker deletes that import from the
 * emitted typings while the declarations below go on naming it. When it was the `effect` import,
 * the published `.d.ts` was left naming an `Effect` namespace it no longer imported.
 * This is the `Ledger` of `/v9/effect`, so the damage landed on a headline entry. Privacy
 * comes from `package.json` `exports` blocking `./effect/internal/*` instead. See
 * `internal/boundary.ts` for why this note does not spell the tag out.
 */

import { makeComposition } from '../ledger/composition.js';
import { makeConversions, makeOperationForCircuit } from '../ledger/conversions.js';
import * as V9 from '../ledger/v9.js';
import * as V1_0_23 from '../runtime/v1_0_23.js';

export { type Era } from '../era.js';
export { tryConvert } from '../ledger/conversions.js';
export * from '../ledger/v9.js';

// Ledger 9 with compact-runtime 0.22 — the era pair `v9.ts` declares via `era.runtime`.
const conversions = makeConversions(V9, V1_0_23);

// The ledger 9 composition members, guarded against a handle from a second instantiation (#66).
const composition = makeComposition(V9);

/** Converts a runtime `ContractState` to ledger 9's. @category conversions */
export const fromRuntimeContractState = conversions.fromRuntimeContractState;

/** Converts a ledger 9 `ContractState` to the paired runtime's. @category conversions */
export const toRuntimeContractState = conversions.toRuntimeContractState;

/** Deserializes ledger-serialized bytes into a ledger 9 `ContractState`. @category conversions */
export const contractStateFromBytes = conversions.contractStateFromBytes;

/** Deserializes ledger-serialized bytes into ledger 9 `LedgerParameters`. @category conversions */
export const parametersFromBytes = conversions.parametersFromBytes;

/** Converts a runtime `ContractMaintenanceAuthority` to ledger 9's. @category conversions */
export const fromRuntimeMaintenanceAuthority = conversions.fromRuntimeMaintenanceAuthority;

/** Converts a runtime `StateValue` to ledger 9's via the shared binary encoding. @category conversions */
export const fromRuntimeStateValue = conversions.fromRuntimeStateValue;

/** Converts a runtime `QueryContext` to ledger 9's. @category conversions */
export const fromRuntimeQueryContext = conversions.fromRuntimeQueryContext;

/**
 * Adapts a platform-js signing key to ledger 9's `SigningKey`.
 *
 * @remarks
 * Returns the `{ tag, value }` pair this era tags keys with, and accepts every scheme in the era's
 * CMA allowlist — unlike ledger 8, which has no tagged-key concept and only BIP-340.
 *
 * @category conversions
 */
export const fromPlatformSigningKey = conversions.fromPlatformSigningKey;

/**
 * Resolves the `ContractOperation` for a circuit from a ledger 9 contract state, failing if it is
 * absent or the state is not ledger 9's.
 *
 * @category conversions
 */
export const operationForCircuit = makeOperationForCircuit(V9);

/** Composes a ledger 9 transaction from its parts, failing if the ledger discarded one. @category composition */
export const transactionFromParts = composition.transactionFromParts;

/** As `transactionFromParts`, with the segment ID randomized to allow merging. @category composition */
export const transactionFromPartsRandomized = composition.transactionFromPartsRandomized;

/** Proves a ledger 9 transaction with ledger 9's cost model. @category composition */
export const proveTransaction = composition.proveTransaction;

/** Sets a transaction's guaranteed Zswap offer in place, returning the same transaction. @category composition */
export const setTransactionGuaranteedOffer = composition.setTransactionGuaranteedOffer;

/** Sets an intent's dust actions — its fee payment — in place, returning the same intent. @category composition */
export const setIntentDustActions = composition.setIntentDustActions;

/** Sets an intent's guaranteed unshielded offer in place, returning the same intent. @category composition */
export const setIntentGuaranteedUnshieldedOffer = composition.setIntentGuaranteedUnshieldedOffer;

/** Sets an intent's fallible unshielded offer in place, returning the same intent. @category composition */
export const setIntentFallibleUnshieldedOffer = composition.setIntentFallibleUnshieldedOffer;
