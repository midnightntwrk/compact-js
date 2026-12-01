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
 * Asserts that the era 10 fixture was compiled before this test suite runs.
 *
 * @remarks
 * `LedgerTenExecutable.test.ts` skips when the fixture is absent (safe, cheap). This test does
 * NOT skip — it fails — so a CI leg that cannot locate compactc 0.37.0-rc.0 fails here rather
 * than reporting nothing. That is the same contract `test/era8/Fixtures.test.ts` holds for era 8.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, it } from 'vitest';

import { ERA10_COUNTER } from './counterFixture.js';

it('era 10 counter fixture was compiled by yarn compact-v10-counter', () => {
  expect(
    existsSync(resolve(ERA10_COUNTER, 'contract/index.js')),
    `Missing era 10 counter fixture at ${ERA10_COUNTER}/contract/index.js. Run: yarn compact-v10-counter`
  ).toBe(true);
});
