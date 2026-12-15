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
 * The **ledger 10 era** test project for the CLI.
 *
 * @remarks
 * No resolution plugin, unlike `vitest.era8.config.ts`: compactc 0.38 artifacts import
 * `@midnightntwrk/compact-runtime-v2` by name, so they find their own line. A separate project only
 * so the era reports through its own CI leg.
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
