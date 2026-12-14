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

import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { BOUND_ERA, type Era, ERAS, SCOPED_ERAS } from './eraMatrix.js';

/**
 * **Two ledger eras executing in one process** — the #388 requirement, and the recipe a consumer
 * needs in order to satisfy it.
 *
 * @remarks
 * A compiled Compact contract opens with, verbatim:
 *
 * ```js
 * import * as __compactRuntime from '@midnight-ntwrk/compact-runtime';
 * __compactRuntime.checkRuntimeVersion('0.16.0');
 * ```
 *
 * That is a **bare specifier in generated code**, which compact-js neither owns nor can rewrite,
 * and `checkRuntimeVersion` hard-fails across minors while the major is 0. So the era of a
 * contract is decided by *how that specifier resolves where the contract file lives* — not by
 * which compact-js entry the application imported. No amount of era-parameterising inside
 * compact-js changes it: an era-suffixed subpath cannot reach into generated code's imports.
 *
 * The consequence is the pattern this suite pins: to run both eras in one process, give each era's
 * contracts a **resolution scope** whose `@midnight-ntwrk/compact-runtime` is that era's line. Node
 * resolves bare specifiers by walking `node_modules` up from the importing file, so a nested
 * `node_modules` does it; a bundler alias scoped to a directory does the same job (that is exactly
 * how `vitest.era8.config.ts` runs the era 8 suite).
 *
 * This test runs in the **default** project, which resolves the *bound* era's line, and adds a
 * scope beside it for every other era. So it demonstrates the real-world arrangement rather than a
 * single-era approximation: one process, one contract per era, all of them executing.
 *
 * Two details that are easy to get wrong, and are the reason this is a test rather than a doc note:
 *
 * - A scoped artifact must be **copied** into the scope, not symlinked. Node resolves a module to
 *   its real path before resolving *its* imports, so a symlinked artifact would resolve its runtime
 *   from the original location — back to the bound line — and throw.
 * - The scope needs its own `package.json` with `"type": "module"`, or the emitted ESM artifact is
 *   parsed as CommonJS.
 */
const PACKAGE_ROOT = resolve(import.meta.dirname, '../..');
const WORKSPACE_MODULES = resolve(PACKAGE_ROOT, '../node_modules');

const counterOf = (era: Era): string => resolve(import.meta.dirname, '../contract', era.fixtureDir);

const hasFixtures = (era: Era): boolean => existsSync(resolve(counterOf(era), 'contract/index.js'));

// Scoped to the eras whose fixtures are actually built, rather than requiring every era in the
// table. An era listed ahead of its compactc — ledger 10 is one — would otherwise take this whole
// suite down to `skip` with it, and a suite that silently tests nothing is worse than a short one.
const AVAILABLE_ERAS = ERAS.filter(hasFixtures);
const AVAILABLE_SCOPED_ERAS = SCOPED_ERAS.filter(hasFixtures);

/**
 * Builds a resolution scope for `era`: a directory whose `node_modules` maps the bare specifier
 * every generated contract opens with onto *that* era's line, with the era's artifact copied
 * inside it.
 *
 * This function *is* the recipe — a consumer does the same thing with a nested install, a bundler
 * alias, or a per-era workspace.
 */
const makeScopeFor = (era: Era): string => {
  const scope = mkdtempSync(join(tmpdir(), `compact-js-era${era.ledger}-scope-`));
  const scopedModules = join(scope, 'node_modules');
  const link = (packageName: string) => {
    mkdirSync(join(scopedModules, dirname(packageName)), { recursive: true });
    symlinkSync(resolve(WORKSPACE_MODULES, packageName), join(scopedModules, packageName));
  };

  // The redirect that decides the era for everything under `scope`: the era's line, installed
  // under its own name, answering to the name generated code asks for. On an era whose generated
  // code already names its runtime's package major the two coincide, and the link is a no-op
  // restating of what the workspace would resolve anyway.
  mkdirSync(join(scopedModules, dirname(era.generatedRuntimeSpecifier)), { recursive: true });
  symlinkSync(
    resolve(WORKSPACE_MODULES, era.runtimePackage),
    join(scopedModules, era.generatedRuntimeSpecifier)
  );
  // The line's own dependencies, resolved from this scope for the same reason.
  for (const dependency of [era.onchainRuntimePackage, ...era.additionalScopeDependencies]) link(dependency);

  writeFileSync(join(scope, 'package.json'), JSON.stringify({ type: 'module' }));
  // Copied, not symlinked — see the note in this module's docs.
  cpSync(counterOf(era), join(scope, 'counter'), { recursive: true });

  return scope;
};

// The point is *two* eras at once, so it needs the bound era plus at least one scoped one.
const describeWithFixtures =
  hasFixtures(BOUND_ERA) && AVAILABLE_SCOPED_ERAS.length > 0 ? describe : describe.skip;

describeWithFixtures('two ledger eras in one process', () => {
  const scopes: string[] = [];

  afterAll(() => {
    for (const scope of scopes) rmSync(scope, { recursive: true, force: true });
  });

  const witnesses = { private_increment: ({ privateState }: { privateState: unknown }) => [privateState, []] };

  type InitialState = { currentContractState: unknown; currentPrivateState: unknown };

  type CounterModule = {
    Contract: new (witnesses: Record<string, unknown>) => {
      // Era 9 returns a promise and takes `{ initialPrivateState, initialZswapLocalState }`; era 8
      // is synchronous and takes the runtime's own constructor context. One more era difference
      // this pattern has to tolerate, since the artifacts are generated per era.
      initialState: (context: unknown) => InitialState | Promise<InitialState>;
      // `provableCircuits` on both eras, and async on both — the same collection
      // `ContractExecutable` drives.
      provableCircuits: Record<string, (context: unknown) => Promise<{ result: unknown }>>;
    };
  };

  type RuntimeModule = {
    versionString: string;
    createConstructorContext: (privateState: unknown, coinPublicKey: string) => unknown;
    createCircuitContext: (...args: never[]) => unknown;
    emptyZswapLocalState: (coinPublicKey: string) => unknown;
    sampleContractAddress: () => string;
  };

  // One scope per era rather than per case; the module graph is keyed on the path either way.
  const builtScopes = new Map<number, string>();
  const scopeFor = (era: Era): string => {
    const existing = builtScopes.get(era.ledger);
    if (existing !== undefined) return existing;

    const scope = makeScopeFor(era);
    builtScopes.set(era.ledger, scope);
    scopes.push(scope);
    return scope;
  };

  const isBound = (era: Era): boolean => era.ledger === BOUND_ERA.ledger;

  const runtimeFor = async (era: Era): Promise<RuntimeModule> =>
    isBound(era)
      // The bound era's own package, read from the table rather than written here: ledger 9 moved
      // from `@midnight-ntwrk/compact-runtime` to `@midnightntwrk/compact-runtime-v1`, and a
      // literal would have gone on resolving the old line while claiming to be the host's.
      ? ((await import(era.runtimePackage)) as unknown as RuntimeModule)
      : ((await import(
          join(scopeFor(era), 'node_modules', era.generatedRuntimeSpecifier, 'dist/index.js')
        )) as unknown as RuntimeModule);

  const counterFor = async (era: Era): Promise<CounterModule> =>
    isBound(era)
      ? ((await import(resolve(counterOf(era), 'contract/index.js'))) as CounterModule)
      : ((await import(join(scopeFor(era), 'counter/contract/index.js'))) as CounterModule);

  /**
   * How an era's generated contract is called — not table data, since the convention is only
   * knowable from the emitted artifact. Looked up rather than defaulted, so an era without a
   * driver fails loudly instead of being skipped by a suite that still reports green.
   */
  type Driver = (runtime: RuntimeModule, counter: CounterModule) => Promise<{ result: unknown }>;

  const coinPublicKey = '0'.repeat(64);

  const DRIVERS: ReadonlyMap<number, Driver> = new Map<number, Driver>([
    [
      // Flat single-frame model: contract address first, no circuit id.
      8,
      async (runtime, counter) => {
        const contract = new counter.Contract(witnesses);
        const initial = await contract.initialState(runtime.createConstructorContext({ count: 0 }, coinPublicKey));
        return contract.provableCircuits.increment!(
          (runtime.createCircuitContext as (...args: unknown[]) => unknown)(
            runtime.sampleContractAddress(),
            runtime.emptyZswapLocalState(coinPublicKey),
            initial.currentContractState,
            initial.currentPrivateState
          ) as never
        );
      }
    ],
    [
      // Ledger 10 shares ledger 9's call-tree convention: `compact-runtime-v2` succeeds `-v1` with
      // `createCircuitContext`'s options shape unchanged, so the two drivers are the same body. A
      // separate entry rather than a shared one, because the table is the one place that records
      // the convention *is* the same — a future era that diverges adds its own here and nothing
      // silently inherits the wrong one.
      10,
      async (runtime, counter) => {
        const contract = new counter.Contract(witnesses);
        const initial = await contract.initialState({
          initialPrivateState: { count: 0 },
          initialZswapLocalState: runtime.emptyZswapLocalState(coinPublicKey)
        });
        return contract.provableCircuits.increment!(
          (runtime.createCircuitContext as (options: unknown) => unknown)({
            circuitId: 'increment',
            contractAddress: runtime.sampleContractAddress(),
            coinPublicKeyOrZswapState: runtime.emptyZswapLocalState(coinPublicKey),
            contractState: initial.currentContractState,
            privateState: initial.currentPrivateState
          }) as never
        );
      }
    ],
    [
      // Call-tree model: one options object.
      9,
      async (runtime, counter) => {
        const contract = new counter.Contract(witnesses);
        const initial = await contract.initialState({
          initialPrivateState: { count: 0 },
          initialZswapLocalState: runtime.emptyZswapLocalState(coinPublicKey)
        });
        return contract.provableCircuits.increment!(
          (runtime.createCircuitContext as (options: unknown) => unknown)({
            circuitId: 'increment',
            contractAddress: runtime.sampleContractAddress(),
            coinPublicKeyOrZswapState: runtime.emptyZswapLocalState(coinPublicKey),
            contractState: initial.currentContractState,
            privateState: initial.currentPrivateState
          }) as never
        );
      }
    ]
  ]);

  const driverFor = (era: Era): Driver => {
    const driver = DRIVERS.get(era.ledger);
    if (driver === undefined) {
      throw new Error(`No contract driver for ledger ${era.ledger}; add one for its calling convention.`);
    }
    return driver;
  };

  it('has an era that needs a scope at all', () => {
    // vitest registers *zero* cases for an empty `it.each` and still reports green, so without
    // this the scoped cases below could vanish and the suite go on passing, having tested nothing.
    expect(AVAILABLE_SCOPED_ERAS.length).toBeGreaterThan(0);
    expect(AVAILABLE_ERAS.length).toBeGreaterThan(AVAILABLE_SCOPED_ERAS.length);
  });

  it.each(AVAILABLE_SCOPED_ERAS)('resolves the ledger $ledger line inside its own scope', async (era) => {
    const scoped = await runtimeFor(era);
    const host = await runtimeFor(BOUND_ERA);

    expect(scoped.versionString.startsWith(era.runtimeLine)).toBe(true);
    expect(host.versionString.startsWith(BOUND_ERA.runtimeLine)).toBe(true);
    // Distinct module instances, not one shared copy — what makes the eras independent.
    expect(scoped).not.toBe(host);
  });

  it("loads every era's compiled contract without a version mismatch", async () => {
    // Outside its scope a non-bound artifact throws `Version mismatch: compiled code expects
    // 0.16.0, runtime is 0.22.0`. Inside, it resolves its own line and loads.
    const counters = await Promise.all(AVAILABLE_ERAS.map(counterFor));

    for (const counter of counters) expect(counter.Contract).toBeTypeOf('function');
    expect(new Set(counters.map((counter) => counter.Contract)).size).toBe(AVAILABLE_ERAS.length);
  });

  it('executes a circuit on each era, in the same process', async () => {
    const results = [];
    for (const era of AVAILABLE_ERAS) {
      results.push(await driverFor(era)(await runtimeFor(era), await counterFor(era)));
    }

    expect(results).toHaveLength(AVAILABLE_ERAS.length);
    for (const result of results) expect(result.result).toEqual([]);
  });

  it.each(AVAILABLE_SCOPED_ERAS)('keeps the host process on its own era beside the ledger $ledger scope', async (era) => {
    // A scope redirects only what resolves *from inside it*. The application's own
    // `@midnight-ntwrk/compact-runtime` — and so the compact-js facades built on it — are
    // untouched, which is what makes this arrangement additive rather than a global switch.
    await import(join(scopeFor(era), 'counter/contract/index.js'));

    const host = await runtimeFor(BOUND_ERA);
    expect(host.versionString.startsWith(BOUND_ERA.runtimeLine)).toBe(true);
  });
});
