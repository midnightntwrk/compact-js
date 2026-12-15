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
 * The **ledger 10** era-pinned Effect entry. The `v10` suffix names the ledger era this entry
 * targets — ledger 10 — not this package's own version. Same API as
 * `@midnightntwrk/compact-js/effect`.
 *
 * This entry **binds ledger 10 itself** (`internal/era/v10Ledger.ts` and
 * `internal/runtime/v2_0_23.ts`) rather than re-exporting the facades, which would make it an alias
 * for whatever `internal/ledger/current.ts` binds — the trap `src/v9/effect.ts` records.
 *
 * Composed from named modules rather than by re-exporting `../effect/index.js`, so what a ledger 10
 * entry includes is visible here:
 *
 * - `eraFreeSurface.ts` — the core every era entry shares, the same object instances on all of them.
 * - `contractEventsSurface.ts` — ledger 9 and 10. A ledger 8 entry omits *this* module and takes
 *   the era-free core alone (`src/v8/effect.ts`).
 * - its own `Ledger` and `CompactRuntime` bindings, plus `ContractExecutable` — see below.
 */
export * from '../effect/internal/contractEventsSurface.js';
export * as Ledger from '../effect/internal/era/v10Ledger.js';
export * as CompactRuntime from '../effect/internal/era/v10Runtime.js';
export * from '../effect/internal/eraFreeSurface.js';

// `ContractExecutable` is this entry's own application of `internal/executable.ts` to the ledger 10
// pair, not a re-export of `effect/ContractExecutable.ts` — that module applies the same factory to
// the *bound* facades, so re-exporting it would make this entry follow a `current.ts` swap.
export * as ContractExecutable from '../effect/internal/era/v10Executable.js';
