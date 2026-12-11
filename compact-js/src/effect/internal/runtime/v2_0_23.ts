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
 * The `@midnightntwrk/compact-runtime-v2` binding — compact-runtime line 0.23 over
 * onchain-runtime-v5, the runtime half of the ledger 10 era. This module (together with its peers
 * under `internal/runtime`) is the only place in `src/` that may import a compact-runtime package;
 * everything else goes through the `CompactRuntime` facade. ESLint enforces this
 * (`no-restricted-imports`); tests are exempt by design, since some must compare module identity.
 *
 * Named for the **package** and then the line, unlike `v0_16.ts` and `v0_22.ts`, because the line
 * alone stopped being an identity: `compact-runtime-v1` is also 0.23, over onchain-runtime-v4, and
 * is ledger 9's. See `EraRuntimePackage` in `internal/era.ts`.
 *
 * The body is 0.22's — the two lines present the same call-tree model, and `conformance.ts` is what
 * holds that claim to account rather than this note.
 */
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
} from '@midnightntwrk/compact-runtime-v2';
import { type SignatureKind } from '@midnightntwrk/platform-js/effect/SigningKey';

import { type RuntimeLine, type RuntimePackage } from '../era.js';
import { type CallProofDataView, type ExecutionContextParams, type ExecutionView } from './execution.js';

// The re-export list is `v0_22.ts`'s, member for member; see that module for why `CallContext`,
// `Effects`, `CoinCommitment` and `EncodedStateValue` are on it, and which of the two exported
// `CallContext`s the name resolves to.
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
} from '@midnightntwrk/compact-runtime-v2';

/**
 * The compact-runtime line this binding targets. Shared with `compact-runtime-v1`, which is why
 * {@link runtimePackage} rather than this is what identifies the binding.
 *
 * @category era
 */
export const line = '0.23' as const satisfies RuntimeLine;

/**
 * The package this binding imports, and so which 0.23 line it is.
 *
 * @category era
 */
export const runtimePackage = '@midnightntwrk/compact-runtime-v2' as const satisfies RuntimePackage;

/**
 * Samples a fresh signing key for `kind`.
 *
 * @remarks
 * A thin pass-through, as on 0.22: onchain-runtime-v5 keys are tagged (`{ tag, value }`) and
 * `sampleSigningKey` already takes the scheme. The wrapper exists so the 0.16 line can present the
 * same shape, and so era-neutral code reads `.value` without branching.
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
  // Optional for 0.22's reason: the root zswap state rides on `callContext`, where it may be
  // absent, and `ContractExecutable` owns the typed failure for that case.
  EncodedZswapLocalState | undefined,
  LogEvent,
  Record<string, RunningCost>
>;

/**
 * Builds a circuit-execution context for this line.
 *
 * @remarks
 * A direct pass-through, as on 0.22: this only renames parameters into `createCircuitContext`'s
 * options and pairs the two providers into its `crossContract`. `costModel` keeps the runtime's own
 * default, which is not one a caller could fill — `CostModel` has a private constructor and one
 * static factory, whose result *is* that default.
 *
 * @throws If exactly one provider is supplied. The runtime would accept half a pair and fail only
 * at the first cross-contract call, far from the caller that dropped the other half.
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
 * @remarks
 * Also a pass-through. `zswapLocalState` is asserted non-`undefined` by the caller, which owns the
 * typed failure — this function stays total.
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
  // The context's map, not `results.gasCost`: that one is the root frame's tally alone and omits
  // every callee.
  gasCosts: results.context.gasCosts
});

// `CallProofData` is the type the trace cast above narrows to; asserted rather than assumed so a
// patch that reshapes it fails the build here instead of at a call site.
type _TraceEntryMatchesCallProofData = CallProofData extends CallTraceEntry ? true : never;
const _traceEntryConforms: _TraceEntryMatchesCallProofData = true;
void _traceEntryConforms;

/**
 * Extracts the hex value of a ledger 10 era signing key.
 *
 * @remarks
 * onchain-runtime-v5 keys are tagged, so the hex lives under `value`, as on onchain-runtime-v4.
 *
 * @category conversions
 */
export const signingKeyHex = (key: SigningKey): string => key.value;
