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

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { Ledger } from '@midnightntwrk/compact-js/effect';
import { describe, expect, it } from 'vitest';

import { SELECTABLE_LEDGER_ERAS } from '../../src/effect/internal/era/eras.js';

/**
 * **What an invocation pays for.** The CLI holds every era at once, and `internal/era/registry.ts`
 * reaches each one through `import()` so that an invocation compiles the WASM of the era it
 * selected rather than of all three.
 *
 * @remarks
 * This is `compact-js`'s `test/effect/EraLaziness.test.ts` asking the CLI's version of its
 * question. There the subject is an era-suffixed *entry* and the guarantee is that importing one
 * does not drag in another; here the subject is the single entry that deliberately reaches all of
 * them, and the guarantee is that reaching them is deferred to the selection.
 *
 * The measurement is the same, and for the same reason: every ledger and onchain-runtime package
 * compiles its WASM as a top-level module side effect, so "was this era loaded" is exactly "did
 * `WebAssembly.Module` get constructed from that package". A static import graph cannot answer it —
 * a side-effecting re-export reintroduces the cost with the graph still looking clean.
 *
 * The second case is what keeps the first from passing for the wrong reason. A registry that had
 * *dropped* era 10 rather than deferred it would satisfy the first case perfectly.
 */
const ESM_BUILD = resolve(import.meta.dirname, '../../build/esm');
const PACKAGE_ROOT = resolve(import.meta.dirname, '../..');
const CLI_ENTRY = resolve(ESM_BUILD, 'effect/index.js');
const REGISTRY = resolve(ESM_BUILD, 'effect/internal/era/registry.js');

/** An era's ledger and its paired onchain runtime, unscoped — the scope is spelled two ways. */
const WASM_PACKAGES_BY_ERA: Readonly<Record<number, readonly string[]>> = {
  8: ['ledger-v8', 'onchain-runtime-v3'],
  9: ['ledger-v9', 'onchain-runtime-v4'],
  10: ['ledger-v10', 'onchain-runtime-v5']
};

const BOUND_ERA = Ledger.era.ledger;
const DEFERRED_ERAS = SELECTABLE_LEDGER_ERAS.filter((era) => era !== BOUND_ERA);

const wasmPackagesOf = (eras: readonly number[]): readonly string[] =>
  eras.flatMap((era) => WASM_PACKAGES_BY_ERA[era] ?? []);

const MARKER = '__ERA_WASM__';

/**
 * The child-process probe, as source. `String.raw` so the probe's own escapes reach it verbatim
 * instead of being interpreted by this file's template literal.
 */
const PROBE = String.raw`
const packages = [];

/** The first stack frame below the probe that sits in a package — i.e. whoever compiled the WASM. */
const packageOf = (stack) => {
  for (const line of String(stack).split('\n').slice(1)) {
    const matches = [...line.matchAll(/node_modules\/(?:@[^/]+\/)?([^@/][^/]*)\//g)];
    // Last match, not first: a nested install path names the outer package before the inner one,
    // and it is the inner one that owns the frame.
    if (matches.length > 0) return matches[matches.length - 1][1];
  }
  // Node compiles WASM of its own — amaro's type stripper, undici's llhttp — from frames under
  // 'node:internal' that belong to no package. Dropping those is what lets the assertions compare
  // an exact list rather than a filtered view of one.
  return null;
};

const record = (stack) => {
  const name = packageOf(stack);
  if (name !== null) packages.push(name);
};

const OriginalModule = WebAssembly.Module;
WebAssembly.Module = class extends OriginalModule {
  constructor(bytes, ...rest) {
    record(new Error().stack);
    super(bytes, ...rest);
  }
};

const originalCompile = WebAssembly.compile;
WebAssembly.compile = (bytes, ...rest) => {
  record(new Error().stack);
  return originalCompile(bytes, ...rest);
};

const originalInstantiate = WebAssembly.instantiate;
WebAssembly.instantiate = (source, ...rest) => {
  // Only the bytes overload compiles; the module overload was already counted when it compiled.
  if (!(source instanceof OriginalModule)) record(new Error().stack);
  return originalInstantiate(source, ...rest);
};

await import(process.env.ERA_PROBE_ENTRY);
const afterImport = [...packages];

const selected = JSON.parse(process.env.ERA_PROBE_SELECT);
if (selected.length > 0) {
  const { forLedgerEra } = await import(process.env.ERA_PROBE_REGISTRY);
  const { Effect } = await import('effect');
  for (const era of selected) await Effect.runPromise(forLedgerEra(era));
}

console.log('__ERA_WASM__' + JSON.stringify({ afterImport, afterSelect: packages }));
`;

type Tally = { readonly afterImport: readonly string[]; readonly afterSelect: readonly string[] };

/** Imports the CLI entry in a fresh process, then resolves `select`, reporting what each compiled. */
const wasmFor = (select: readonly number[]): Tally => {
  const output = execFileSync(process.execPath, [
    // The CLI's build output imports its sibling packages by bare specifier, which inside the
    // workspace resolve to `src/*.ts`. See `workspaceBuildResolution.mjs`.
    '--import', pathToFileURL(resolve(import.meta.dirname, 'workspaceBuildResolution.mjs')).href,
    '--input-type=module', '--eval', PROBE
  ], {
    cwd: PACKAGE_ROOT,
    encoding: 'utf8',
    env: {
      ...process.env,
      ERA_PROBE_ENTRY: pathToFileURL(CLI_ENTRY).href,
      ERA_PROBE_REGISTRY: pathToFileURL(REGISTRY).href,
      ERA_PROBE_SELECT: JSON.stringify(select)
    },
    // A ledger WASM is ~10 MB to compile, and the last case pays for every era.
    maxBuffer: 16 * 1024 * 1024
  });

  const line = output.split('\n').find((candidate) => candidate.startsWith(MARKER));
  if (line === undefined) throw new Error(`probe produced no tally; output was:\n${output}`);
  return JSON.parse(line.slice(MARKER.length)) as Tally;
};

const sorted = (names: readonly string[]): readonly string[] => [...names].sort();

const describeWithBuild = existsSync(ESM_BUILD) ? describe : describe.skip;

describeWithBuild('what an era costs the CLI', () => {
  it('compiles only the bound era when the entry is imported', () => {
    const { afterImport } = wasmFor([]);

    // The bound era is not deferrable: `eras.ts` and `registry.ts` read `Ledger.Era` from the
    // unsuffixed entry to type and default the option. Every other era is.
    expect(sorted(afterImport)).toEqual(sorted(wasmPackagesOf([BOUND_ERA])));
  }, 120_000);

  it.each(DEFERRED_ERAS)('compiles ledger %i only once it is selected', (era) => {
    const { afterImport, afterSelect } = wasmFor([era]);

    expect(afterImport).not.toContain(WASM_PACKAGES_BY_ERA[era]?.[0]);
    // Deferred, not dropped: selecting it is what pays for it.
    expect(sorted(afterSelect)).toEqual(sorted(wasmPackagesOf([BOUND_ERA, era])));
  }, 120_000);

  it('compiles every era, and no more, when every era is selected', () => {
    const { afterSelect } = wasmFor(DEFERRED_ERAS);

    // The control on the cases above: a probe that silently missed instantiations would report
    // fewer here, not more, so their counts cannot be passing vacuously.
    expect(sorted(afterSelect)).toEqual(sorted(wasmPackagesOf(SELECTABLE_LEDGER_ERAS)));
  }, 240_000);
});
