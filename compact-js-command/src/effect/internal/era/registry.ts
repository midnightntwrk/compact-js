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
 * What `--ledger-era` selects.
 *
 * @remarks
 * One {@link EraCommands} per era-pinned entry `@midnightntwrk/compact-js` publishes, each holding
 * that era's application of the four handler factories. Imported only from `effect/index.ts`, where
 * each `Command` is wired to the handler it wants out of the selected era — so the era is resolved
 * once, at the top of an invocation, and every ledger and compact-runtime call the handler makes
 * belongs to it.
 *
 * The era modules are reached through `import()` rather than a static import, and that is the whole
 * point of this module rather than an implementation detail of it. Each one pulls its era's ledger
 * and onchain-runtime packages, both of which compile a `WebAssembly.Module` as a top-level side
 * effect — so a static import of all three would make every invocation pay for every era, including
 * the two it did not select. Ledger 10's pair is a release candidate and the largest of the three,
 * which is what forced the issue, but the saving is era-agnostic: an invocation now compiles the
 * WASM of the era it asked for, plus the bound era that `eras.ts` reaches for `Ledger.Era`.
 *
 * This docblock carries no internal-marker JSDoc tag. A module docblock attaches to the file's
 * first statement, so under `stripInternal` the marker deletes it — here the imports every
 * declaration below is written in terms of, leaving typings that name namespaces they no longer
 * import. Privacy comes from `package.json` `exports` blocking `./effect/internal/*` instead. See
 * `compact-js`'s `internal/boundary.ts` for why this note does not spell the tag out.
 */
import { type Ledger } from '@midnightntwrk/compact-js/effect';
import { Effect } from 'effect';

import type * as CircuitCommand from '../circuitCommand.js';
import { type CommandHandler } from '../command.js';
import type * as DeployCommand from '../deployCommand.js';
import type * as MaintainCircuitCommand from '../maintainCircuitCommand.js';
import type * as MaintainContractCommand from '../maintainContractCommand.js';
import { isSelectableLedgerEra, SELECTABLE_LEDGER_ERAS,type SelectableLedgerEra } from './eras.js';

/** Every command handler, bound to one era. @internal */
export interface EraCommands {
  /** This era's descriptor, as its `Ledger` facade reports it. */
  readonly era: Ledger.Era;
  readonly circuit: CommandHandler<CircuitCommand.Args & CircuitCommand.Options>;
  readonly deploy: CommandHandler<DeployCommand.Args & DeployCommand.Options>;
  readonly maintainCircuit: CommandHandler<MaintainCircuitCommand.Args & MaintainCircuitCommand.Options>;
  readonly maintainContract: CommandHandler<MaintainContractCommand.Args & MaintainContractCommand.Options>;
}

/** Defers an era module, and with it that era's WASM, until the era is the selected one. */
type EraModuleLoader = () => Promise<{ readonly commands: EraCommands }>;

/**
 * The era module loaders, keyed by ledger major.
 *
 * `satisfies Record<SelectableLedgerEra, EraModuleLoader>` is what ties this to `eras.ts`: a listed
 * era with no entry here fails the build, and an entry here for an unlisted era is an excess
 * property, which `satisfies` rejects on an object literal. The loader's return type is what still
 * checks each module's `commands` against {@link EraCommands}, which the static imports used to do
 * — `import()` is erased to a type here, so deferring the module does not defer the check.
 */
const eraModules = {
  8: () => import('./v8.js'),
  9: () => import('./v9.js'),
  10: () => import('./v10.js')
} as const satisfies Record<SelectableLedgerEra, EraModuleLoader>;

/**
 * Resolves the command set for a ledger era, loading that era's module on first use.
 *
 * @param ledgerEra The era `--ledger-era` yielded. Option parsing has already rejected anything
 * outside {@link SELECTABLE_LEDGER_ERAS}, so the guard below is a total-function formality rather
 * than a reachable user error — but it dies loudly rather than returning a silently wrong era if
 * the option and this registry ever disagree.
 *
 * @returns An `Effect` because the load is asynchronous, not because it is expected to fail: the
 * module is statically known to exist, so a rejected `import()` is a packaging fault or a host that
 * cannot compile that era's WASM. Both are defects, and `invocationHandler`'s `catchAllDefect`
 * reports them rather than exiting on an empty terminal.
 *
 * @internal
 */
export const forLedgerEra = (ledgerEra: number): Effect.Effect<EraCommands> => {
  if (!isSelectableLedgerEra(ledgerEra)) {
    return Effect.dieMessage(
      `No command set for ledger era ${ledgerEra}; this build selects between ` +
        `${SELECTABLE_LEDGER_ERAS.join(', ')}.`
    );
  }
  const load: EraModuleLoader = eraModules[ledgerEra];
  return Effect.map(Effect.promise(load), (module) => module.commands);
};
