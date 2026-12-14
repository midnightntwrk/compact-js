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

import { Ledger } from '@midnightntwrk/compact-js/effect';

/**
 * The era table the entry-cost suites measure against — `EraIsolation.test.ts` (what a *bundler*
 * would follow) and `EraLaziness.test.ts` (what a *process* actually pays), so adding an era is a
 * row rather than a pair of hand-written cases in each.
 *
 * @remarks
 * The two read different projections and neither is a superset: the import graph names the
 * *compact-runtime* package, while the WASM is compiled by that runtime's *onchain-runtime*
 * dependency, which is never a specifier.
 */
export interface Era {
  readonly ledger: number;
  /** Relative to `build/esm`. */
  readonly entry: string;
  readonly ledgerPackage: string;
  /** The name the era's compact-runtime line is installed under; era 8's is an npm alias. */
  readonly runtimePackage: string;
  /** A dependency of {@link runtimePackage}, never a specifier, and what compiles the WASM. */
  readonly onchainRuntimePackage: string;
  /** The line {@link runtimePackage} reports as its `versionString`, as a prefix. */
  readonly runtimeLine: string;
  /** The era's compiled counter, relative to `test/contract`. */
  readonly fixtureDir: string;
  /**
   * The specifier this era's compactc-generated contracts open with, and so what a resolution scope
   * has to redirect.
   *
   * @remarks
   * Per-era rather than one constant because compactc stopped emitting a single bare name: from
   * 0.38 the generated import carries the runtime's *package major* (`compact-runtime-v2` for
   * ledger 10), which is what removes the need for a scope on the eras that have it. Eras compiled
   * before that still open with the unsuffixed name, whatever line resolves behind it.
   */
  readonly generatedRuntimeSpecifier: string;
  /** Anything else the line needs resolvable from a scope, beyond itself and its onchain runtime. */
  readonly additionalScopeDependencies: readonly string[];
}

export const ERAS: readonly Era[] = [
  {
    ledger: 8,
    entry: 'v8/effect.js',
    ledgerPackage: '@midnightntwrk/ledger-v8',
    runtimePackage: 'compact-runtime-ledger8',
    onchainRuntimePackage: '@midnight-ntwrk/onchain-runtime-v3',
    runtimeLine: '0.16',
    fixtureDir: 'managed-v8/counter',
    generatedRuntimeSpecifier: '@midnight-ntwrk/compact-runtime',
    additionalScopeDependencies: ['object-inspect']
  },
  {
    ledger: 9,
    entry: 'v9/effect.js',
    ledgerPackage: '@midnightntwrk/ledger-v9',
    runtimePackage: '@midnightntwrk/compact-runtime-v1',
    onchainRuntimePackage: '@midnightntwrk/onchain-runtime-v4',
    // Shared with `compact-runtime-v2`, ledger 10's line. `runtimePackage` is what tells the two
    // apart; see `EraRuntimePackage` in `internal/era.ts`.
    runtimeLine: '0.23',
    fixtureDir: 'managed/counter',
    generatedRuntimeSpecifier: '@midnightntwrk/compact-runtime-v1',
    additionalScopeDependencies: []
  },
  {
    ledger: 10,
    entry: 'v10/effect.js',
    ledgerPackage: '@midnightntwrk/ledger-v10',
    runtimePackage: '@midnightntwrk/compact-runtime-v2',
    onchainRuntimePackage: '@midnightntwrk/onchain-runtime-v5',
    // Shared with `compact-runtime-v1`, ledger 9's line. See the note there.
    runtimeLine: '0.23',
    fixtureDir: 'managed-v10/counter',
    generatedRuntimeSpecifier: '@midnightntwrk/compact-runtime-v2',
    additionalScopeDependencies: []
  }
];

export const UNSUFFIXED_ENTRY = 'effect/index.js';

/**
 * The era the build binds, read from the facade rather than written down — as
 * `internal/era/eras.ts` reads `DEFAULT_LEDGER_ERA`. A literal here is a second thing to edit when
 * `current.ts` is repointed, and the test that hardcoded it went on *passing* once wrong.
 */
export const BOUND_ERA: Era = (() => {
  const bound = ERAS.find((era) => era.ledger === Ledger.era.ledger);
  if (bound === undefined) {
    throw new Error(`The bound era is ledger ${Ledger.era.ledger}, which this table does not list.`);
  }
  return bound;
})();

export const otherThan = (era: Era): readonly Era[] => ERAS.filter((candidate) => candidate.ledger !== era.ledger);

/** The eras a process must be *given* a scope to reach; the bound era is what it already resolves. */
export const SCOPED_ERAS: readonly Era[] = otherThan(BOUND_ERA);

export const ERA_PAIRS: readonly { readonly subject: Era; readonly other: Era }[] = ERAS.flatMap((subject) =>
  otherThan(subject).map((other) => ({ subject, other }))
);

/**
 * Both scope spellings of a package name. The eras are not published consistently — era 8's
 * onchain runtime sits under `@midnight-ntwrk`, era 9's under `@midnightntwrk` — and a detection
 * group carrying one spelling reads the other era's load as *no* load, which is a pass. Generated
 * so a new era's spelling cannot be the thing someone forgets.
 */
export const scopeSpellings = (packageName: string): readonly string[] => {
  const scopes = ['@midnightntwrk/', '@midnight-ntwrk/'] as const;
  const scope = scopes.find((candidate) => packageName.startsWith(candidate));
  if (scope === undefined) return [packageName];

  const bare = packageName.slice(scope.length);
  return scopes.map((candidate) => `${candidate}${bare}`);
};

/** Every spelling of every era's `pick`, for use as a detection group. */
export const everyEraPackage = (pick: (era: Era) => string): readonly string[] =>
  ERAS.flatMap((era) => scopeSpellings(pick(era)));
