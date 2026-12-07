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

/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';

/**
 * The **ledger 10 era**, scaffolded ahead of the era itself (#62).
 *
 * @remarks
 * No `resolve.alias`, unlike `vitest.era8.config.ts`, because which one era 10 needs is undecided:
 * `EraPairing` permits a major to share a runtime line, so era 10 either pairs with a new line and
 * needs an alias to it, or reuses the bound one and needs none. #60 settles it. (#62's own wording,
 * "point at the 0.22 line", predates era 9's move onto 0.22 and cannot be right as written.) The
 * only suite here imports no runtime, so the absent alias cannot mislead anything meanwhile.
 *
 * Run with `vitest run --config vitest.era10.config.ts`. See `test/era10/era10.ts` for the switch.
 */
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['test/era10/**/*.test.ts'],
    exclude: ['node_modules', 'dist'],
    coverage: { enabled: false },
    reporters: ['default', ['junit', { outputFile: 'reports/report/test-report-era10.xml' }]]
  }
});
