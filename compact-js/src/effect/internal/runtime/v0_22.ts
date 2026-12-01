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
 * The compact-runtime 0.22 binding. This module (together with its peers under `internal/runtime`)
 * is the only place in `src/` that may import from the 0.22 line; everything else goes through the
 * `CompactRuntime` facade, or through the era-pinned `internal/era/v10Runtime.ts`. ESLint enforces
 * this (`no-restricted-imports`); tests are exempt by design.
 *
 * The runtime line is era-paired with the ledger — 0.22 with ledger 10, over onchain-runtime-v5 —
 * so this binding and `internal/ledger/v10.ts` are swapped together. Neither is meaningful alone.
 *
 * The package is reached through the `compact-runtime-ledger10` npm alias so that one dependency
 * tree can hold both lines. Renaming the alias to the real package name breaks the install.
 */
import { type SignatureKind } from '@midnight-ntwrk/platform-js/effect/SigningKey';
import {
  type AlignedValue,
  type CallProofData,
  type CircuitContext,
  type CircuitResults,
  type CommunicationCommitmentData,
  type ContractModuleProvider,
  type ContractState,
  type ContractStateProvider,
  createCircuitContext,
  type EncodedZswapLocalState,
  type LogEvent,
  type Op,
  type QueryContext,
  type RunningCost,
  sampleSigningKey,
  type SigningKey
} from 'compact-runtime-ledger10';

import { type RuntimeLine } from '../era.js';
import {
  type CallProofDataView,
  type ExecutionContextParams,
  type ExecutionView
} from './execution.js';

// `CallContext`, `Effects` and `CoinCommitment` are the types of the partition inputs
// `ContractCallPublic` exposes (midnight-sdk#400) — `block`, `effects`, and the key type of the
// `comIndices` map. Without them a consumer receives the three values but cannot name what it
// received, and has to import the era package around the seam to declare them — which is what the
// facade exists to prevent. `EncodedStateValue` is not one of those: it is the encoded form a
// `StateValue` round-trips through and the shape a contract event's payload arrives in, listed here
// for consumers decoding either.
//
// `CallContext` here is **onchain-runtime-v5's** block-level context, not circuit-context.ts's
// `CallContext<PS>`: compact-runtime's `index.d.ts` exports both, and the explicit named re-export
// takes precedence over the `export *`, so this is the one the name resolves to.
export {
  type AlignedValue,
  type CallContext,
  type CallProofData,
  type CircuitContext,
  type CircuitResults,
  type CoinCommitment,
  type CommunicationCommitmentData,
  CompactError,
  type ConstructorContext,
  type ConstructorResult,
  ContractMaintenanceAuthority,
  type ContractModuleProvider,
  ContractState,
  type ContractStateProvider,
  createCircuitContext,
  createConstructorContext,
  decodeZswapLocalState,
  type Effects,
  emptyZswapLocalState,
  type EncodedStateValue,
  type EncodedZswapLocalState,
  encodeZswapLocalState,
  type LogEvent,
  type Module,
  type ModuleThunk,
  type Op,
  type QueryContext,
  type RunningCost,
  signatureVerifyingKey,
  type StateValue,
  type WitnessContext,
  type ZswapLocalState
} from 'compact-runtime-ledger10';

/**
 * The compact-runtime line this binding targets.
 *
 * @category era
 */
export const line = '0.22' as const satisfies RuntimeLine;

/**
 * Samples a fresh signing key for `kind`.
 *
 * @remarks
 * A thin pass-through on this line: onchain-runtime-v5 keys are tagged (`{ tag, value }`) and
 * `sampleSigningKey` already takes the scheme.
 *
 * @category constructors
 */
export const makeSampleSigningKey = (kind: SignatureKind): SigningKey => sampleSigningKey(kind);

/** This line's instantiation of the era-neutral call-trace entry. @category execution */
export type CallTraceEntry = CallProofDataView<
  QueryContext,
  AlignedValue,
  Op<AlignedValue>,
  EncodedZswapLocalState,
  CommunicationCommitmentData
>;

/** This line's instantiation of the era-neutral execution view. @category execution */
export type Execution<Result, PrivateState> = ExecutionView<
  Result,
  PrivateState,
  CallTraceEntry,
  // Optional because 0.22 carries the root zswap state on `callContext`, where it may be absent;
  // `ContractExecutable` owns the typed failure for that case.
  EncodedZswapLocalState | undefined,
  LogEvent,
  Record<string, RunningCost>
>;

/**
 * Builds a circuit-execution context for this line.
 *
 * @category execution
 */
export const createExecutionContext = <PS>(
  params: ExecutionContextParams<
    PS,
    ContractState,
    EncodedZswapLocalState,
    ContractStateProvider,
    ContractModuleProvider
  >
): CircuitContext<PS> => {
  const { stateProvider, moduleProvider } = params;
  if ((stateProvider === undefined) !== (moduleProvider === undefined)) {
    throw new Error('A cross-contract call needs both a state provider and a module provider, or neither.');
  }
  return createCircuitContext({
    circuitId: params.circuitId,
    contractAddress: params.address,
    coinPublicKeyOrZswapState: params.zswapLocalState,
    contractState: params.contractState,
    privateState: params.privateState,
    gasLimit: params.queryGasLimit,
    time: params.time,
    parentBlockHash: params.parentBlockHash,
    crossContract:
      stateProvider === undefined || moduleProvider === undefined ? undefined : { stateProvider, moduleProvider }
  });
};

/**
 * Projects this line's circuit results into the era-neutral execution view.
 *
 * @category execution
 */
export const readExecution = <Result, PS>(
  results: CircuitResults<PS, Result>
): Execution<Result, PS | undefined> => ({
  result: results.result,
  trace: results.context.callProofDataTrace as readonly CallTraceEntry[],
  privateState: results.context.callContext.currentPrivateState,
  zswapLocalState: results.context.callContext.currentZswapLocalState,
  events: results.context.events,
  gasCosts: results.context.gasCosts
});

// `CallProofData` is the type the trace cast above narrows to.
type _TraceEntryMatchesCallProofData = CallProofData extends CallTraceEntry ? true : never;
const _traceEntryConforms: _TraceEntryMatchesCallProofData = true;
void _traceEntryConforms;

/**
 * Extracts the hex value of a ledger 10 era signing key.
 *
 * @remarks
 * onchain-runtime-v5 keys are tagged, so the hex lives under `value`.
 *
 * @category conversions
 */
export const signingKeyHex = (key: SigningKey): string => key.value;
