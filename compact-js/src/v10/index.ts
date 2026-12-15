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
 * The **ledger 10** era-pinned entry. The `v10` suffix names the ledger era this entry targets —
 * ledger 10 — not this package's own version. Binding to this path records an intent to speak a
 * specific ledger era (e.g. across a hardfork window).
 *
 * Same surface as `@midnightntwrk/compact-js/v10/effect`, exactly as `/v9` mirrors `/v9/effect`.
 * Re-exports this entry's own `effect.ts` rather than the root barrel, which resolves both seams'
 * `current.ts` and would make the path name an era it may not speak.
 */
export * from './effect.js';
