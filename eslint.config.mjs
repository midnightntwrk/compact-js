// @ts-check

import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettierConfig from 'eslint-config-prettier';
import importPlugin from 'eslint-plugin-import-x';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import unusedImports from 'eslint-plugin-unused-imports';

// The era seams' import restrictions, hoisted so each override block can re-state the seams it is
// *not* the binding for. In flat config a later `rules` entry for the same rule replaces the
// earlier options wholesale rather than merging them, so an override that lists only the `dist`
// pattern silently drops both seam restrictions for every file it matches.
const DIST_IMPORT_PATTERN = {
  group: ['**/dist/**', './dist/**', '../dist/**'],
  message: 'Direct imports from dist folders are not allowed. Use source files instead.'
};

const LEDGER_SEAM_PATTERN = {
  // Both scope spellings, and their subpaths: `*` does not cross `/`, and the
  // hyphenated `@midnight-ntwrk/ledger-v8` is resolvable in this workspace via
  // `@midnightntwrk/wallet-sdk-address-format`, which still depends on it under that scope.
  group: [
    '@midnightntwrk/ledger-v*',
    '@midnightntwrk/ledger-v*/**',
    '@midnight-ntwrk/ledger-v*',
    '@midnight-ntwrk/ledger-v*/**'
  ],
  message:
    'Import ledger types through the `Ledger` facade (@midnightntwrk/compact-js/effect); ' +
    'only compact-js/src/effect/internal/ledger/* may bind an era package directly.'
};

const RUNTIME_SEAM_PATTERN = {
  // The compact-runtime line is era-paired with the ledger (`compact-runtime-v1` at 0.23 with
  // ledger 9, over onchain-runtime-v4), so it needs the same seam: a second era entry has to
  // resolve a different runtime, which it cannot do while call sites name the package. Note that
  // the line alone no longer identifies one — ledger 10's `-v2` is also 0.23 — which is why the
  // patterns below are about package names rather than versions. Both scope spellings, like
  // the ledger seam above: `@midnightntwrk/compact-runtime` has been published since 2026-12-01,
  // and while this listed only the hyphenated one it was a second, unguarded name for the same
  // package.
  //
  // `compact-runtime-ledger8` is the npm alias the ledger 8 era's 0.16 line is installed under, so
  // one tree can hold both lines. It needs listing explicitly: the alias shares no prefix with the
  // canonical package, so the entries above do not match it and an import would slip past the seam
  // unnoticed. Every future era alias needs the same treatment.
  group: [
    '@midnight-ntwrk/compact-runtime',
    '@midnight-ntwrk/compact-runtime/**',
    '@midnightntwrk/compact-runtime',
    '@midnightntwrk/compact-runtime/**',
    // The versioned republication: `-v1` is ledger 9's line and `-v2` is ledger 10's, and the
    // entries above match neither, a suffixed name sharing no exact spelling with them.
    '@midnight-ntwrk/compact-runtime-v*',
    '@midnight-ntwrk/compact-runtime-v*/**',
    '@midnightntwrk/compact-runtime-v*',
    '@midnightntwrk/compact-runtime-v*/**',
    'compact-runtime-ledger8',
    'compact-runtime-ledger8/**'
  ],
  message:
    'Import runtime types through the `CompactRuntime` facade (@midnightntwrk/compact-js/effect); ' +
    'only compact-js/src/effect/internal/runtime/* may bind a runtime line directly.'
};

// `no-restricted-imports` only inspects `ImportDeclaration` and `Export*Declaration`, so a dynamic
// `await import('@midnight-ntwrk/compact-runtime')` walks straight through both seams above. These
// close that hole. Kept as separate selectors (rather than folded into the patterns) because it is
// a different rule, and a different rule means each override block must re-state it too — same
// wholesale-replace hazard as the imports.
const LEDGER_SEAM_DYNAMIC_IMPORT = {
  selector: 'ImportExpression[source.value=/^@midnight-?ntwrk\\u002Fledger-v/]',
  message: LEDGER_SEAM_PATTERN.message
};

const RUNTIME_SEAM_DYNAMIC_IMPORT = {
  // Mirrors `RUNTIME_SEAM_PATTERN.group`, both spellings and the alias — a selector that knew only
  // the canonical name would leave `await import('compact-runtime-ledger8')` as an open second
  // binding point, and the `-?` the same for the rescoped package.
  selector:
    'ImportExpression[source.value=/^(@midnight-?ntwrk\\u002Fcompact-runtime|compact-runtime-ledger8)/]',
  message: RUNTIME_SEAM_PATTERN.message
};

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/.rollup.cache/**',
      '**/gen/**',
      '**/generated/**',
      // compactc's output for the test fixtures: generated at build time and gitignored, never
      // hand-edited, so not ours to lint. `managed-v<N>/` is the same output for an era-pinned
      // fixture set (`managed-v8/`, from `yarn compact-v8`), and is not covered by the first
      // pattern — `**/managed/**` matches an exact directory name.
      '**/managed/**',
      '**/managed-v*/**',
      '**/*.d.ts',
      '**/node_modules/**',
      '**/.yarn/**',
      '**/coverage/**',
      // `vitest --ui`'s bundled dashboard, written into each package by an interactive run. Flat
      // config does not read `.gitignore`, so ignoring it there is not enough: left in, its three
      // minified bundles are the whole lint output, several thousand errors deep.
      '**/.vitest/**',
      '**/tmp/**',
      '**/temp/**',
      '**/reports/**',
      '**/*.json'
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...tseslint.configs.stylistic,
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.mts'],
    plugins: {
      '@typescript-eslint': tseslint.plugin,
      'import-x': importPlugin,
      'simple-import-sort': simpleImportSort,
      'unused-imports': unusedImports
    },
    settings: {
      'import-x/parsers': {
        '@typescript-eslint/parser': ['.ts']
      },
      'import-x/resolver': {
        typescript: {
          alwaysTryTypes: false,
          // One `tsconfig.json` per workspace, deliberately: each package resolves its own paths
          // and there is no root project to reference them from. The resolver warns about the
          // multi-project setup on every run, so silence it rather than let a permanent warning
          // sit in the lint output.
          noWarnOnMultipleProjects: true,
          project: ['tsconfig.json', '*/tsconfig.json']
        }
      }
    },
    rules: {
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      'unused-imports/no-unused-imports': 'error',
      'unused-imports/no-unused-vars': [
        'error',
        {
          'vars': 'all',
          'varsIgnorePattern': '^_',
          'args': 'after-used',
          'argsIgnorePattern': '^_'
        }
      ],
      'object-curly-newline': ['error', {
        'ImportDeclaration': 'never'
      }],
      'object-property-newline': ['error', {
        'allowAllPropertiesOnSameLine': true
      }],
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/explicit-member-accessibility': 'off',
      '@typescript-eslint/no-object-literal-type-assertion': 'off',
      '@typescript-eslint/prefer-interface': 'off',
      '@typescript-eslint/camelcase': 'off',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-require-imports': 'error',
      '@typescript-eslint/no-use-before-define': ['error'],
      '@typescript-eslint/no-shadow': ['error'],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/consistent-type-definitions': 'off',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        {
          'fixStyle': 'inline-type-imports'
        }
      ],
      '@typescript-eslint/no-namespace': [
        'error',
        // Ensure that we allow namespace declarations to support Effect style typing.
        {
          'allowDeclarations': true
        }
      ],
      'no-shadow': 'off',
      'prefer-destructuring': 'off',
      'no-use-before-define': 'off',
      'import-x/prefer-default-export': 'off',
      'import-x/no-default-export': 'off',
      'import-x/extensions': 'off',
      'import-x/no-unresolved': 'error',
      'import-x/no-extraneous-dependencies': 'off',
      'max-classes-per-file': 'off',
      'lines-between-class-members': 'off',
      'no-restricted-imports': [
        'error',
        { patterns: [DIST_IMPORT_PATTERN, LEDGER_SEAM_PATTERN, RUNTIME_SEAM_PATTERN] }
      ],
      'no-restricted-syntax': ['error', LEDGER_SEAM_DYNAMIC_IMPORT, RUNTIME_SEAM_DYNAMIC_IMPORT],
    }
  },
  {
    // A ledger binding is the one place allowed to import its own era package — but it is not a
    // runtime binding, so the compact-runtime restriction still applies. Exempting both seams here
    // would give the runtime seam a second binding point, and an era swap that repointed only
    // `internal/runtime/current.ts` would leave this file speaking the old line. `CompactRuntime.test.ts`
    // could not catch that: it compares one `current.ts` against the other.
    files: ['compact-js/src/effect/internal/ledger/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [DIST_IMPORT_PATTERN, RUNTIME_SEAM_PATTERN] }],
      'no-restricted-syntax': ['error', RUNTIME_SEAM_DYNAMIC_IMPORT],
    }
  },
  {
    // The mirror of the block above: a runtime binding may name its own compact-runtime line and
    // nothing else across either seam.
    files: ['compact-js/src/effect/internal/runtime/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [DIST_IMPORT_PATTERN, LEDGER_SEAM_PATTERN] }],
      'no-restricted-syntax': ['error', LEDGER_SEAM_DYNAMIC_IMPORT],
    }
  },
  {
    // Tests may reach past both seams — some must compare module identity, and others mock the
    // underlying package to force a boundary rejection.
    files: ['**/test/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [DIST_IMPORT_PATTERN] }],
      'no-restricted-syntax': 'off',
    }
  },
  {
    // Node.js build/release utility scripts (run directly with `node`).
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly'
      }
    }
  },
  prettierConfig
);
