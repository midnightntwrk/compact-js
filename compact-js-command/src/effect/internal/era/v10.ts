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
 * The command handlers applied to the **ledger 10 / compact-runtime-v2 0.23** era pair.
 *
 * @remarks
 * The same application as `v9.ts`, pinned to `@midnightntwrk/compact-js/v10/effect` so that
 * `--ledger-era 10` means ledger 10 whichever era this build binds. The one difference is the zswap
 * schema: the ledger 10 runtime line records no tree positions (LFDT-Minokawa/compact#997).
 *
 * This docblock carries no internal-marker JSDoc tag; see `v9.ts` for why.
 */
import { CompactRuntime, type Contract, type ContractExecutable, Ledger } from '@midnightntwrk/compact-js/v10/effect';
import {
  FileSystemContractModuleProvider,
  FileSystemContractStateProvider
} from '@midnightntwrk/compact-js-node/effect';

import * as CircuitCommand from '../circuitCommand.js';
import * as DeployCommand from '../deployCommand.js';
import { EncodedZswapLocalStateWithoutTreePositionsSchema } from '../encodedZswapLocalStateSchema.js';
import * as MaintainCircuitCommand from '../maintainCircuitCommand.js';
import * as MaintainContractCommand from '../maintainContractCommand.js';
import type * as EraBinding from './binding.js';
import { type EraCommands } from './registry.js';

/** Ledger 10 has both capabilities, each built against this era's facades. */
const capabilities = {
  makeContractStateProvider: (baseFolderPath: string) =>
    FileSystemContractStateProvider.make(baseFolderPath, { ledger: Ledger }),
  makeContractModuleProvider: (baseFolderPath: string) =>
    FileSystemContractModuleProvider.make(baseFolderPath, { runtime: CompactRuntime }),
  contractEvents: true
} satisfies EraBinding.EraCapabilities;

type ThisErasModuleProvider<P extends CompactRuntime.ContractModuleProvider> = P;
type _ModuleProviderIsThisEras = ThisErasModuleProvider<ReturnType<typeof capabilities.makeContractModuleProvider>>;

type _NoZswapKeyDrift = EraBinding.AssertNoZswapKeyDrift<
  EraBinding.ZswapKeyDrift<
    CompactRuntime.EncodedZswapLocalState,
    typeof EncodedZswapLocalStateWithoutTreePositionsSchema.Type
  >
>;

type ProbePrivateState = { readonly count: number };
type _ExecutableIsCommandExecutable = EraBinding.AssertIsCommandExecutable<
  ContractExecutable.ContractExecutable<
    Contract.Contract<ProbePrivateState>,
    ProbePrivateState,
    ContractExecutable.ContractExecutionError,
    ContractExecutable.ContractExecutable.Context
  >,
  ProbePrivateState
>;

/** @internal */
export const commands: EraCommands = {
  era: Ledger.era,
  circuit: CircuitCommand.makeHandler(
    Ledger,
    CompactRuntime,
    EncodedZswapLocalStateWithoutTreePositionsSchema,
    capabilities
  ),
  deploy: DeployCommand.makeHandler(Ledger, CompactRuntime, EncodedZswapLocalStateWithoutTreePositionsSchema),
  maintainCircuit: MaintainCircuitCommand.makeHandler(Ledger),
  maintainContract: MaintainContractCommand.makeHandler(Ledger)
};
