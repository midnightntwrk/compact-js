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

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * The era seams are `no-restricted-imports` and `no-restricted-syntax` in `eslint.config.mjs`, and
 * nothing exercised them — both were configuration that *looked* right.
 *
 * @remarks
 * Two failure modes, and the matrix below is shaped by the second:
 *
 * 1. **A name the pattern does not know.** `@midnightntwrk/compact-runtime`, the rescoped twin,
 *    was published on 2026-12-01 and the runtime seam listed only the hyphenated spelling, so for
 *    a week every module under `src/` could bind a runtime line under the second name.
 * 2. **An override block that drops a rule.** Flat config *replaces* a rule's options wholesale
 *    rather than merging, so each of the four blocks has to re-state every restriction it is not
 *    the binding for — the hazard `eslint.config.mjs`'s own hoisting comment names. An override
 *    listing only the `dist` pattern silently unguards both seams for everything it matches, and
 *    the dropped rule leaves no trace at the call site.
 *
 * So the assertions are a matrix of (file kind × restriction × import form) rather than a list of
 * cases: a new override block is a row, and a block that forgets a rule fails on the cell it
 * forgot instead of on nothing.
 */
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const SEAM_RULES = ['no-restricted-imports', 'no-restricted-syntax'];

const LEDGER_MESSAGE = 'Import ledger types through the `Ledger` facade';
const RUNTIME_MESSAGE = 'Import runtime types through the `CompactRuntime` facade';
const DIST_MESSAGE = 'Direct imports from dist folders are not allowed';

/** A restriction, and specifiers that must trip it. Subpaths included: `*` does not cross `/`. */
const RESTRICTIONS = {
  ledger: {
    message: LEDGER_MESSAGE,
    specifiers: [
      '@midnightntwrk/ledger-v9',
      '@midnightntwrk/ledger-v9/some/subpath',
      '@midnight-ntwrk/ledger-v8',
      // Not yet a binding here, and deliberately so: the pattern is a glob over `ledger-v*`, not an
      // enumeration, so the next era is covered before anyone edits this config.
      '@midnightntwrk/ledger-v11'
    ]
  },
  runtime: {
    message: RUNTIME_MESSAGE,
    specifiers: [
      '@midnight-ntwrk/compact-runtime',
      '@midnight-ntwrk/compact-runtime/some/subpath',
      '@midnightntwrk/compact-runtime',
      '@midnightntwrk/compact-runtime/some/subpath',
      // The versioned republication, which the unsuffixed entries above do not match. A glob over
      // `compact-runtime-v*`, so the era after ledger 10 is covered before anyone edits the config.
      '@midnightntwrk/compact-runtime-v1',
      '@midnightntwrk/compact-runtime-v2',
      '@midnightntwrk/compact-runtime-v2/some/subpath',
      '@midnightntwrk/compact-runtime-v3',
      'compact-runtime-ledger8'
    ]
  },
  dist: {
    message: DIST_MESSAGE,
    specifiers: ['../dist/index.js', '@midnightntwrk/compact-js/dist/effect/index.js']
  }
} as const;

type Restriction = keyof typeof RESTRICTIONS;

/** Whether a kind of file is held to a restriction, or is the one place entitled to bypass it. */
type Stance = 'enforced' | 'exempt';

interface FileKind {
  readonly label: string;
  /** A real path in the repo, so the override globs match what they match in a real run. */
  readonly path: string;
  readonly ledger: Stance;
  readonly runtime: Stance;
  readonly dist: Stance;
}

/**
 * One row per override block in `eslint.config.mjs`, plus the packages that only ever see the base
 * block. No row is `exempt` for `dist`: that restriction survives every override, which is the
 * single cell most likely to be lost to a wholesale replace.
 */
const FILE_KINDS: readonly FileKind[] = [
  {
    label: 'ordinary library source',
    path: 'compact-js/src/effect/Ledger.ts',
    ledger: 'enforced',
    runtime: 'enforced',
    dist: 'enforced'
  },
  {
    // Entitled to its own era package and nothing else: exempting both seams here would give the
    // runtime seam a second binding point, which an era swap could then leave on the old line.
    label: 'a ledger era binding',
    path: 'compact-js/src/effect/internal/ledger/v9.ts',
    ledger: 'exempt',
    runtime: 'enforced',
    dist: 'enforced'
  },
  {
    label: 'a compact-runtime line binding',
    path: 'compact-js/src/effect/internal/runtime/v0_22.ts',
    ledger: 'enforced',
    runtime: 'exempt',
    dist: 'enforced'
  },
  {
    // Consumers of the facades, matched by the base block alone. A direct import here bypasses the
    // facade exactly as one in the library would, and no override block mentions these paths — so
    // this row is what notices if one ever does.
    label: 'CLI source',
    path: 'compact-js-command/src/effect/internal/command.ts',
    ledger: 'enforced',
    runtime: 'enforced',
    dist: 'enforced'
  },
  {
    label: 'node-platform source',
    path: 'compact-js-node/src/effect/ZKFileConfiguration.ts',
    ledger: 'enforced',
    runtime: 'enforced',
    dist: 'enforced'
  },
  {
    // Past both seams by design — some tests compare module identity, others mock the underlying
    // package to force a boundary rejection — but still not past `dist`.
    label: 'a test',
    path: 'compact-js/test/effect/LedgerEra.test.ts',
    ledger: 'exempt',
    runtime: 'exempt',
    dist: 'enforced'
  }
];

/**
 * Both ways a module can reach a package. `no-restricted-imports` inspects declarations only, so
 * without the companion `no-restricted-syntax` selector a dynamic import is a second, unguarded
 * binding point rather than a style difference — and each override block has to re-state that
 * selector separately from the patterns.
 */
const IMPORT_FORMS = {
  static: (specifier: string) => `import * as M from '${specifier}';\nexport default M;\n`,
  dynamic: (specifier: string) => `export default await import('${specifier}');\n`
} as const;

let eslint: ESLint;

beforeAll(() => {
  eslint = new ESLint({ cwd: REPO_ROOT });
});

/** The restriction messages reported for `code` at `path`; other rules' findings are not ours. */
const restrictionsTrippedBy = async (code: string, path: string): Promise<string[]> => {
  const [result] = await eslint.lintText(code, { filePath: resolve(REPO_ROOT, path) });
  return (result?.messages ?? [])
    .filter((message) => message.ruleId !== null && SEAM_RULES.includes(message.ruleId))
    .map((message) => message.message);
};

describe.each(FILE_KINDS)('$label', (kind) => {
  for (const restriction of Object.keys(RESTRICTIONS) as Restriction[]) {
    const { message, specifiers } = RESTRICTIONS[restriction];
    const stance = kind[restriction];

    for (const [form, render] of Object.entries(IMPORT_FORMS)) {
      // A dynamic import of a `dist` path is not restricted on any file kind: `dist` is guarded by
      // the import patterns alone, and no selector mirrors it. Asserting `enforced` here would
      // claim a guard that does not exist.
      if (restriction === 'dist' && form === 'dynamic') continue;

      it.each(specifiers)(
        `${stance === 'enforced' ? 'rejects' : 'allows'} a ${form} import of %s`,
        async (specifier) => {
          const tripped = await restrictionsTrippedBy(render(specifier), kind.path);
          if (stance === 'enforced') {
            expect(tripped).toEqual([expect.stringContaining(message)]);
          } else {
            expect(tripped).toEqual([]);
          }
        }
      );
    }
  }
});

describe('the seam patterns themselves', () => {
  it('does NOT catch an npm alias it has not been told about', async () => {
    // Asserted as a gap, deliberately. `compact-runtime-ledger8` is listed by name because an
    // alias shares no prefix with the package it points at, so the scope patterns cannot match it.
    // The next era installed under an alias is unguarded until someone adds it, and the cost of
    // that is a silent second binding point — the same defect the rescoped spelling was. Pinned so
    // it is a decision rather than a discovery; turn this into `rejects` when the alias is added.
    expect(
      await restrictionsTrippedBy(
        IMPORT_FORMS.static('compact-runtime-ledger9'),
        'compact-js/src/effect/Ledger.ts'
      )
    ).toEqual([]);
  });

  it('guards both scope spellings of each package, which is how the runtime seam broke', async () => {
    // The specific regression: the ledger seam already matched `@midnight-?ntwrk`, the runtime seam
    // matched only the hyphenated scope, and the two spellings resolve to the same package.
    const bothLedgerScopes = ['@midnightntwrk/ledger-v9', '@midnight-ntwrk/ledger-v9'];
    const bothRuntimeScopes = ['@midnightntwrk/compact-runtime', '@midnight-ntwrk/compact-runtime'];

    for (const [specifiers, message] of [
      [bothLedgerScopes, LEDGER_MESSAGE],
      [bothRuntimeScopes, RUNTIME_MESSAGE]
    ] as const) {
      for (const specifier of specifiers) {
        for (const render of Object.values(IMPORT_FORMS)) {
          expect(
            await restrictionsTrippedBy(render(specifier), 'compact-js/src/effect/Ledger.ts')
          ).toEqual([expect.stringContaining(message)]);
        }
      }
    }
  });
});
