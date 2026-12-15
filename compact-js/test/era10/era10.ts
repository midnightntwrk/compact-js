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

import { resolve } from 'node:path';

/**
 * The one place era 10's readiness is declared; the rest of `test/era10/` reads it. Set now that
 * compactc 0.38 targets the era: `--feature-ledger-10` emits contracts importing
 * `@midnightntwrk/compact-runtime-v2` and verifier keys tagged `verifier-key[v8]`, which is the
 * `'v5'` slot ledger 10 holds keys at.
 *
 * Still an RC, as the runtime it pairs with was until recently. See CLAUDE.md's "To add a new era",
 * step 8.
 */
export const COMPACTC_VERSION: string | undefined = '0.38.0-rc.0';

/** Whether a compactc targeting ledger 10 has been pinned, and so whether the era is live. */
export const IS_SHIPPED: boolean = COMPACTC_VERSION !== undefined;

export const FIXTURE_ROOT = resolve(import.meta.dirname, '../contract/managed-v10');

/**
 * The minimum evidence an era has to carry: era 8's set, plus the inner-proof contract only ledger 10
 * compiles. The cross-contract fixtures join this list once era 10's capability set is settled. Not
 * #60's to confirm after all: cross-contract calling is nowhere in the ledger surface — it is
 * `createCircuitContext`'s `crossContract` pair — so it is settled by the compact-runtime line and
 * compactc this era pairs with, i.e. here.
 */
export const ERA10_FIXTURES = ['counter', 'unshielded', 'verifyProof'];
