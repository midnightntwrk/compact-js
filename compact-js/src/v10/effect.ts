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
 * targets — not this package's own version. Same API as `@midnightntwrk/compact-js/effect`.
 *
 * This entry **binds ledger 10 itself** (`internal/era/v10Ledger.ts` and
 * `internal/runtime/v0_22.ts`), rather than re-exporting the facades, so advancing `current.ts`
 * to ledger 11 will not turn `/v10` into a ledger 11 entry.
 *
 * Composed from named modules rather than by re-exporting `../effect/index.js`:
 *
 * - `eraFreeSurface.ts` — the core every era entry shares.
 * - `contractEventsSurface.ts` — present on ledger 10, absent from `/v8/effect`.
 * - its own `Ledger` and `CompactRuntime` bindings, plus `ContractExecutable`.
 */
export * from '../effect/internal/contractEventsSurface.js';
export * as ContractExecutable from '../effect/internal/era/v10Executable.js';
export * as Ledger from '../effect/internal/era/v10Ledger.js';
export * as CompactRuntime from '../effect/internal/era/v10Runtime.js';
export * from '../effect/internal/eraFreeSurface.js';
