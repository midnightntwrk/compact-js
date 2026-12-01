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
 * The ledger 10 era binding. This module (together with its peers under `internal/ledger`) is the
 * only place in `src/` that may import from a `@midnightntwrk/ledger-v<N>` package; everything
 * else goes through the `Ledger` facade so that a future era binds by swapping `current.ts`, not
 * by editing call sites. ESLint enforces this (`no-restricted-imports`); tests are exempt by
 * design, since some must compare ledger module identity.
 */
import {
  type SignatureKind,
  type SigningKey as PlatformSigningKey
} from '@midnight-ntwrk/platform-js/effect/SigningKey';
import {
  ContractOperationVersion,
  ContractOperationVersionedVerifierKey,
  CostModel as LedgerCostModel,
  type SigningKey as LedgerSigningKey
} from '@midnightntwrk/ledger-v10';

import { type Era, type EraBranded } from '../era.js';

// The proof/binding/signature markers are type-only, for declaration-emit hygiene: nothing here
// needs them at run time, and `runtime/conformance.ts` reaches this module with `import type`.
//
// `UnshieldedOffer` and `DustActions` must be *values*: a consumer constructs them to fund an
// intent, and fetching those classes from its own resolution is the second instantiation that
// `LedgerDualInstantiation.test.ts` shows `Intent.dustActions` silently discards.
//
// `CostModel` is not in this list — it is branded below.
export {
  type Binding,
  type Bindingish,
  ChargedState,
  communicationCommitmentRandomness,
  type ContractAction,
  ContractCall,
  ContractCallPrototype,
  ContractDeploy,
  ContractMaintenanceAuthority,
  type ContractOperation,
  type ContractOperationVersion,
  type ContractOperationVersionedVerifierKey,
  ContractState,
  DustActions,
  Intent,
  LedgerParameters,
  MaintenanceUpdate,
  type NoBinding,
  type NoProof,
  partitionTranscripts,
  type PreBinding,
  type PreProof,
  PreTranscript,
  type Proof,
  type Proofish,
  type ProvingKeyMaterial,
  type ProvingProvider,
  QueryContext,
  ReplaceAuthority,
  type SignatureEnabled,
  type SignatureErased,
  type Signaturish,
  signData,
  type SigningKey,
  type SingleUpdate,
  StateValue,
  Transaction,
  type Transcript,
  type UnprovenIntent,
  type UnprovenOffer,
  type UnprovenTransaction,
  UnshieldedOffer,
  VerifierKeyInsert,
  VerifierKeyRemove,
  ZswapOffer
} from '@midnightntwrk/ledger-v10';

/**
 * This era's `CostModel`, branded with its ledger major.
 *
 * @remarks
 * The one name here with no nominal separation of its own, so without a brand a consumer holding
 * both entries can cross the eras. Branding is a *cast*, not a wrapper.
 *
 * @category era
 */
export type CostModel = EraBranded<LedgerCostModel, 10>;

const CostModel = LedgerCostModel as unknown as { initialCostModel(): CostModel };

export { CostModel };

/**
 * The contract operation (verifier key) version this era's ledger inserts at. Defined once so an
 * era bump is a one-line edit; both constructors below read it from here.
 *
 * `'v4'` is the slot for ZKIR v3 (`verifier-key[v7]`) keys, the only kind compactc 0.37 emits.
 */
const CONTRACT_OPERATION_VERSION = 'v4';

/**
 * Every version this era can hold a key at. Ledger 10 extends the set with `'v5'` for a future
 * key format; `removeContractOperation` sweeps all three so no slot is left occupied.
 */
const CONTRACT_OPERATION_VERSIONS = ['v3', 'v4', 'v5'] as const;

/**
 * The signature schemes verified end-to-end against the ledger 10 CMA path.
 */
const CMA_SIGNATURE_KINDS: ReadonlySet<SignatureKind> = new Set(['schnorr', 'ecdsa']);

/** The ledger 10 {@link Era} descriptor. @category era */
export const era = {
  ledger: 10,
  // Ledger 10 pairs with compact-runtime 0.22 (over onchain-runtime-v5).
  runtime: '0.22',
  supportsCmaSignatureKind: (kind: SignatureKind) => CMA_SIGNATURE_KINDS.has(kind),
  cmaSignatureKindsDescription: [...CMA_SIGNATURE_KINDS].join(', '),
  defaultCmaSignatureKind: 'schnorr'
} as const satisfies Era;

if (!era.supportsCmaSignatureKind(era.defaultCmaSignatureKind)) {
  throw new Error(
    `ledger ${era.ledger} era binding: default CMA signature kind '${era.defaultCmaSignatureKind}' is not in the era's allowlist`
  );
}

if (!CONTRACT_OPERATION_VERSIONS.includes(CONTRACT_OPERATION_VERSION)) {
  throw new Error(
    `ledger ${era.ledger} era binding: the era's operation version '${CONTRACT_OPERATION_VERSION}' is not among the versions it can hold`
  );
}

/**
 * Creates the {@link ContractOperationVersion} for this era.
 *
 * @category constructors
 */
export const makeContractOperationVersion = (): ContractOperationVersion =>
  new ContractOperationVersion(CONTRACT_OPERATION_VERSION);

/**
 * Creates a {@link ContractOperationVersionedVerifierKey} for `verifierKey` at this era's
 * operation version.
 *
 * @category constructors
 */
export const makeVersionedVerifierKey = (verifierKey: Uint8Array): ContractOperationVersionedVerifierKey =>
  new ContractOperationVersionedVerifierKey(CONTRACT_OPERATION_VERSION, verifierKey);

/**
 * Every {@link ContractOperationVersion} this era can hold a key at, ascending.
 *
 * @category constructors
 */
export const contractOperationVersions = (): readonly ContractOperationVersion[] =>
  CONTRACT_OPERATION_VERSIONS.map((version) => new ContractOperationVersion(version));

/**
 * Adapts a platform-js signing key to ledger 10's `SigningKey`.
 *
 * @category constructors
 */
export const makeSigningKey = (signingKey: PlatformSigningKey): LedgerSigningKey => ({
  tag: signingKey.tag,
  value: signingKey.value
});
