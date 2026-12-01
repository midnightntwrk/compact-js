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
 * The command handlers applied to the **ledger 10 / compact-runtime 0.22** era pair.
 *
 * @remarks
 * Nothing here is era logic: the era arrives as an argument, exactly as it does in `compact-js`'s
 * `internal/era/v10Executable.ts`. Pinned to `@midnightntwrk/compact-js/v10/effect` rather than
 * the unsuffixed entry, so a `--ledger-era 10` invocation does not follow a future era swap.
 *
 * This docblock carries no internal-marker JSDoc tag. A module docblock attaches to the file's
 * first statement, so under `stripInternal` the marker deletes it. Privacy comes from
 * `package.json` `exports` blocking `./effect/internal/*` instead.
 */
import { CompactRuntime, type Contract, type ContractExecutable, Ledger } from '@midnightntwrk/compact-js/v10/effect';
import {
  FileSystemContractModuleProvider,
  FileSystemContractStateProvider
} from '@midnightntwrk/compact-js-node/effect';

import * as CircuitCommand from '../circuitCommand.js';
import * as DeployCommand from '../deployCommand.js';
import * as MaintainCircuitCommand from '../maintainCircuitCommand.js';
import * as MaintainContractCommand from '../maintainContractCommand.js';
import type * as EraBinding from './binding.js';
import { type EraCommands } from './registry.js';

/**
 * Ledger 10 has both of the capabilities the commands gate on.
 */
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
  EraBinding.ZswapKeyDrift<CompactRuntime.EncodedZswapLocalState>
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
  circuit: CircuitCommand.makeHandler(Ledger, CompactRuntime, capabilities),
  deploy: DeployCommand.makeHandler(Ledger, CompactRuntime),
  maintainCircuit: MaintainCircuitCommand.makeHandler(Ledger),
  maintainContract: MaintainContractCommand.makeHandler(Ledger)
};
