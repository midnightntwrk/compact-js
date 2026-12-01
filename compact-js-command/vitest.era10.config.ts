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
 * A separate project for the same reason `compact-js/vitest.era10.config.ts` is one: a contract
 * compiled by `compactc` opens with the bare specifier
 * `import * as __compactRuntime from '@midnight-ntwrk/compact-runtime'` followed by
 * `checkRuntimeVersion('0.22.0')`, which hard-fails against the 0.21 line.
 *
 * The alias is scoped to `managed-v10` importers, so the 0.21 and 0.16 lines used by eras 9 and 8
 * in the registry are unaffected.
 *
 * Run with `vitest run --config vitest.era10.config.ts`. Kept out of the default project's
 * `include` so a missing fixture never breaks the ledger 9 suite.
 */
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['test/era10/**/*.test.ts'],
    exclude: ['node_modules', 'dist'],
    coverage: { enabled: false },
    reporters: ['default']
  },
  plugins: [
    {
      name: 'compact-js-command:era10-runtime-resolution',
      enforce: 'pre',
      resolveId(source, importer) {
        return source === '@midnight-ntwrk/compact-runtime' && importer?.includes('managed-v10')
          ? this.resolve('compact-runtime-ledger10', importer, { skipSelf: true }).then((r) => r?.id)
          : null;
      }
    }
  ]
});
