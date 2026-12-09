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

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { COMPACTC_VERSION, ERA10_FIXTURES, FIXTURE_ROOT, IS_SHIPPED } from './era10.js';

/**
 * **The era 10 evidence must exist — once era 10 exists.** `test/era8/Fixtures.test.ts` is the
 * suite that refuses to skip; this is its dormant counterpart, and `era10.ts` says why.
 *
 * @remarks
 * The coherence check below is what keeps the dormant state honest: it runs either way and fails
 * in *both* directions, so era 10 cannot be half-enabled and go on reporting green.
 */
const compiledArtifact = (name: string) => resolve(FIXTURE_ROOT, name, 'contract/index.js');

const anyFixturePresent = ERA10_FIXTURES.some((name) => existsSync(compiledArtifact(name)));

describe('era 10 fixtures', () => {
  it('declares its readiness and its artifacts consistently', () => {
    expect(
      anyFixturePresent,
      IS_SHIPPED
        ? `era 10 pins compactc ${COMPACTC_VERSION} but has no fixtures under ${FIXTURE_ROOT}. ` +
            'Run `yarn compact-v10`.'
        : `era 10 has fixtures under ${FIXTURE_ROOT} but COMPACTC_VERSION is still unset in ` +
            'test/era10/era10.ts. Pin the compactc release that built them, so the era stops ' +
            'skipping and its CI leg starts reporting.'
    ).toBe(IS_SHIPPED);
  });
});

// Skipped until the era ships, which the check above is what makes safe.
const describeWhenShipped = IS_SHIPPED ? describe : describe.skip;

describeWhenShipped('era 10 compiled contracts', () => {
  it('builds its fixtures with the compactc this era declares', () => {
    // Shipping duplicates the version: once in `era10.ts` and once per `compact-v10*` script, the
    // way `compact-v8` repeats 0.31.1. Nothing else reconciles them, so a fixture built by one
    // compactc and described as another would otherwise pass review.
    const scripts = (
      JSON.parse(readFileSync(resolve(import.meta.dirname, '../../package.json'), 'utf8')) as {
        scripts: Record<string, string>;
      }
    ).scripts;
    const compactScripts = Object.entries(scripts).filter(([name]) => name.startsWith('compact-v10'));

    expect(compactScripts.length).toBeGreaterThan(0);
    for (const [name, script] of compactScripts) {
      expect(script, `\`${name}\` must pin COMPACTC_VERSION=${COMPACTC_VERSION}, as era10.ts declares`).toContain(
        `COMPACTC_VERSION=${COMPACTC_VERSION}`
      );
    }
  });

  it.each(ERA10_FIXTURES)('has a compiled %s contract', (name) => {
    expect(
      existsSync(compiledArtifact(name)),
      `Missing era 10 fixture '${name}' at ${compiledArtifact(name)}. Run \`yarn compact-v10\` ` +
        `(compactc ${COMPACTC_VERSION}, the compiler paired with ledger 10).`
    ).toBe(true);
  });

  it.each(ERA10_FIXTURES)('has the ZK assets for %s', (name) => {
    const keys = resolve(FIXTURE_ROOT, name, 'keys');

    expect(existsSync(keys), `Missing era 10 ZK assets for '${name}' at ${keys}. Run \`yarn compact-v10\`.`).toBe(
      true
    );
  });
});
