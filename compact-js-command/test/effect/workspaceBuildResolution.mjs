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

import { register } from 'node:module';

/**
 * Resolves this workspace's sibling packages to their build output, for a plain `node` process.
 *
 * Every workspace package's `exports` points into `src/*.ts` so that the other packages typecheck
 * against sources. A published install resolves those same specifiers to built `.js`; a bare
 * `node` run inside the workspace does not, and strips types off the `.ts` instead — where the
 * `.js` extensions TypeScript writes for ESM no longer match the `.ts` files beside them.
 *
 * `EraLaziness.test.ts` needs a plain child process, so it needs that gap closed. The rewrite is
 * uniform because `build/esm` mirrors `src`.
 */
const HOOKS = `
export async function resolve(specifier, context, next) {
  const resolved = await next(specifier, context);
  return resolved.url.includes('/src/') && resolved.url.endsWith('.ts')
    ? { ...resolved, url: resolved.url.replace('/src/', '/build/esm/').replace(/\\.ts$/, '.js'), shortCircuit: true }
    : resolved;
}
`;

register(`data:text/javascript,${encodeURIComponent(HOOKS)}`);
