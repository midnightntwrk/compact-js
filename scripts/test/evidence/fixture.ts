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

// Builds a small, complete evidence directory — the shape `collect.mjs` writes — so each check
// in `summarize.mjs` can be shown to pass on good evidence and to fire on one broken detail.

import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { crc32, gzipSync } from 'node:zlib';

export const VERSION = '9.9.9';
export const RUN_ID = 1234;
export const SHA = 'a'.repeat(40);
export const REPO = 'midnightntwrk/compact-js';

type Case = { name: string; status?: 'failure' | 'error' | 'skipped'; suite?: string };

export const junit = (cases: Case[], suite = 'test/a.test.ts') =>
  [
    '<?xml version="1.0" encoding="UTF-8" ?>',
    `<testsuites name="vitest tests" tests="${cases.length}">`,
    `    <testsuite name="${suite}" tests="${cases.length}">`,
    ...cases.map(
      (c) =>
        `        <testcase classname="${c.suite ?? suite}" name="${c.name}" time="0.001">` +
        (c.status ? `<${c.status} message="x"/>` : '') +
        '</testcase>'
    ),
    '    </testsuite>',
    '</testsuites>',
    ''
  ].join('\n');

/** A zip archive holding one stored (uncompressed) file: enough for `unzip -p` to read. */
export const storedZip = (name: string, content: string) => {
  const data = Buffer.from(content);
  const file = Buffer.from(name);
  const crc = crc32(data);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(file.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(file.length, 28);
  const centralOffset = local.length + file.length + data.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + file.length, 12);
  end.writeUInt32LE(centralOffset, 16);
  return Buffer.concat([local, file, data, central, file, end]);
};

const passing = (n: number, prefix: string) => Array.from({ length: n }, (_, i) => ({ name: `${prefix} ${i + 1}` }));

/** The scripts of compact-js's package.json; `era10: false` gives a release made before era 10's tests. */
export const compactJsScripts = ({ era10 = true } = {}) => ({
  test: era10
    ? 'yarn test-ledger-era-9 && yarn test-ledger-era-8 && yarn test-ledger-era-10'
    : 'yarn test-ledger-era-9 && yarn test-ledger-era-8',
  ...(era10 ? { 'test-ledger-era-10': 'vitest run --config vitest.era10.config.ts' } : {})
});

/** The scripts of compact-js-command's package.json; `era10: false` as for compactJsScripts. */
export const commandScripts = ({ era10 = true } = {}) => ({
  test: `node ../scripts/run-all.mjs test-ledger-era-9 test-ledger-era-8${era10 ? ' test-ledger-era-10' : ''}`,
  ...(era10 ? { 'test-ledger-era-10': 'npx vitest run --config vitest.era10.config.ts' } : {})
});

/** The jobLog runs a release made before era 10's tests does not have. */
export const OMIT_ERA10 = ['cjs10', 'cmd10'];

/** Result files per expected group, keyed by repository path. */
export const defaultResults = (): Record<string, Case[]> => ({
  'compact-js/reports/report/test-report.xml': passing(2, 'era9'),
  'compact-js/reports/report/test-report-types.xml': passing(1, 'types'),
  'compact-js/reports/report/test-report-era8.xml': passing(1, 'era8'),
  'compact-js/reports/report/test-report-era10.xml': passing(1, 'era10'),
  'compact-js-node/reports/report/test-report.xml': passing(1, 'node'),
  'compact-js-command/reports/report/test-report.xml': passing(2, 'command'),
  'compact-js-command/reports/report/test-report-era8.xml': passing(1, 'command era8'),
  'compact-js-command/reports/report/test-report-era10.xml': passing(1, 'command era10'),
  'reports/scripts/test-report.xml': passing(1, 'scripts')
});

/** The result files of a release made before era 10's tests: no era 10 file. */
export const resultsBeforeEra10 = () => {
  const results = defaultResults();
  delete results['compact-js/reports/report/test-report-era10.xml'];
  delete results['compact-js-command/reports/report/test-report-era10.xml'];
  return results;
};

const vitestTotals = (cases: Case[]) => {
  const failed = cases.filter((c) => c.status === 'failure' || c.status === 'error').length;
  const skipped = cases.filter((c) => c.status === 'skipped').length;
  const passed = cases.length - failed - skipped;
  const parts = [failed && `${failed} failed`, passed && `${passed} passed`, skipped && `${skipped} skipped`].filter(
    Boolean
  );
  return `      Tests  ${parts.join(' | ')} (${cases.length})`;
};

/** A test job log in the CI form, consistent with `results` unless told otherwise. */
export const jobLog = (results: Record<string, Case[]>, { cache = 'miss', omit = [] as string[] } = {}) => {
  const r = (file: string) => results[file] ?? [];
  const vitest = (key: string, file: string, testFile: string) =>
    omit.includes(key) ? [] : [' RUN  v4.1.12 /w', ` ✓ ${testFile} (1 test) 1ms`, vitestTotals(r(file))];
  const types = r('compact-js/reports/report/test-report-types.xml');
  const lines = [
    "Current runner version: '2.338.2'",
    '##[group]Runner Image Provisioner',
    'Version: 20261111.635',
    '##[endgroup]',
    '##[group]Runner Image',
    'Image: ubuntu-26.04',
    'Version: 20261122.9.1',
    '##[endgroup]',
    '##[group]Environment details',
    'node: v24.18.0',
    'npm: 11.16.0',
    'yarn: 4.10.3',
    '##[endgroup]',
    '##[group]Run yarn build --cache-dir ./turbo',
    '##[group]@midnightntwrk/compact-js:build',
    'cache miss, executing 1',
    'Trying to fetch release from: https://api.github.com/repos/LFDT-Minokawa/compact/releases/tags/compactc-v0.37.0',
    '##[endgroup]',
    '##[group]Run yarn test --concurrency 1 --cache-dir ./turbo',
    '##[group]@midnightntwrk/compact-js:test',
    `cache ${cache}, executing 2`,
    ...vitest('cjs9', 'compact-js/reports/report/test-report.xml', 'test/effect/A.test.ts'),
    'All files          |   85.76 |    72.39 |   84.03 |    86.3 |                   ',
    ...(omit.includes('types')
      ? []
      : ['···· TSTyche 7.2.5 at /w/compact-js', `Tests:      ${types.length} passed, ${types.length} total`]),
    ...vitest('cjs8', 'compact-js/reports/report/test-report-era8.xml', 'test/era8/B.test.ts'),
    ...vitest('cjs10', 'compact-js/reports/report/test-report-era10.xml', 'test/era10/F.test.ts'),
    '##[endgroup]',
    '##[group]@midnightntwrk/compact-js-node:test',
    'cache miss, executing 3',
    ...vitest('node9', 'compact-js-node/reports/report/test-report.xml', 'test/effect/C.test.ts'),
    '##[endgroup]',
    '##[group]@midnightntwrk/compact-js-command:test',
    'cache miss, executing 4',
    ...vitest('cmd9', 'compact-js-command/reports/report/test-report.xml', 'test/effect/D.test.ts'),
    ...vitest('cmd8', 'compact-js-command/reports/report/test-report-era8.xml', 'test/era8/E.test.ts'),
    ...vitest('cmd10', 'compact-js-command/reports/report/test-report-era10.xml', 'test/era10/H.test.ts'),
    '##[endgroup]',
    '##[group]Run yarn test-scripts',
    ...(omit.includes('scripts')
      ? []
      : [
          ' RUN  v4.1.12 /w',
          ' ✓  scripts  test/releaseBody.test.ts (1 test) 6ms',
          vitestTotals(r('reports/scripts/test-report.xml'))
        ])
  ];
  return `\uFEFF${lines.map((line, i) => `2026-12-03T09:25:${String(i % 60).padStart(2, '0')}.0000000Z ${line}`).join('\n')}\n`;
};

const integrity = (bytes: Buffer) => `sha512-${createHash('sha512').update(bytes).digest('base64')}`;

export const attestations = ({ runId = RUN_ID, attempt = 1, commit = SHA } = {}) => ({
  attestations: [
    {
      predicateType: 'https://slsa.dev/provenance/v1',
      bundle: {
        dsseEnvelope: {
          payload: Buffer.from(
            JSON.stringify({
              predicate: {
                buildDefinition: {
                  externalParameters: {
                    workflow: { path: '.github/workflows/cd.yaml', repository: `https://github.com/${REPO}` }
                  },
                  resolvedDependencies: [{ digest: { gitCommit: commit } }]
                },
                runDetails: {
                  metadata: { invocationId: `https://github.com/${REPO}/actions/runs/${runId}/attempts/${attempt}` }
                }
              }
            })
          ).toString('base64')
        }
      }
    }
  ]
});

export type Options = {
  mode?: 'full' | 'old-run';
  results?: Record<string, Case[]>;
  writeResults?: boolean;
  log?: string;
  steps?: { name: string; conclusion: string }[];
  era10?: boolean;
};

/** Writes an evidence directory and returns its path. */
export const makeEvidence = ({
  mode = 'full',
  results = defaultResults(),
  writeResults = mode === 'full',
  log,
  steps,
  era10 = true
}: Options = {}) => {
  const dir = mkdtempSync(join(tmpdir(), 'evidence-test-'));
  const write = (file: string, content: string | Buffer) => {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), content);
  };
  const json = (file: string, value: unknown) => write(file, `${JSON.stringify(value, null, 2)}\n`);

  write('ci/test-job.raw.log', log ?? jobLog(results));
  if (writeResults) for (const [file, cases] of Object.entries(results)) write(`results/${file}`, junit(cases));
  write('coverage/coverage-compact-js.zip', storedZip('index.html', '<html>coverage</html>'));
  json('tools/compactc-0.37.0.release.json', {
    tag_name: 'compactc-v0.37.0',
    html_url: 'https://github.com/LFDT-Minokawa/compact/releases/tag/compactc-v0.37.0',
    assets: [{ name: 'compactc_v0.37.0_x86_64-unknown-linux-musl.zip', digest: `sha256:${'b'.repeat(64)}` }]
  });

  const npm: Record<string, object> = {};
  for (const [pkg, deps] of [
    ['compact-js', {}],
    ['compact-js-node', { peerDependencies: { '@midnightntwrk/compact-js': 'workspace:^' } }],
    [
      'compact-js-command',
      { dependencies: { '@midnightntwrk/compact-js': 'workspace:^', '@midnightntwrk/compact-js-node': 'workspace:^' } }
    ]
  ] as const) {
    const tarball = gzipSync(Buffer.from(`tarball of ${pkg}`));
    write(`packages/midnightntwrk-${pkg}-${VERSION}.tgz`, tarball);
    json(`source/${pkg}/package.json`, {
      name: `@midnightntwrk/${pkg}`,
      version: VERSION,
      ...deps,
      ...(pkg === 'compact-js' ? { scripts: compactJsScripts({ era10 }) } : {}),
      ...(pkg === 'compact-js-command' ? { scripts: commandScripts({ era10 }) } : {})
    });
    json(`npm/${pkg}.json`, {
      name: `@midnightntwrk/${pkg}`,
      version: VERSION,
      dist: { integrity: integrity(tarball) }
    });
    json(`npm/${pkg}.attestations.json`, attestations());
    npm[pkg] = { name: `@midnightntwrk/${pkg}`, listed: true, attempts: 1, waitedSeconds: 0, attestations: true };
  }

  json('manifest.json', {
    schema: 1,
    mode,
    repo: REPO,
    version: VERSION,
    runId: RUN_ID,
    run: {
      url: `https://github.com/${REPO}/actions/runs/${RUN_ID}`,
      headSha: SHA,
      workflowPath: '.github/workflows/cd.yaml',
      event: 'push',
      createdAt: '2026-12-03T09:25:31Z'
    },
    testJob: {
      id: 1,
      name: 'Build, Lint and Test / Build, Lint and Test',
      runAttempt: 1,
      conclusion: 'success',
      startedAt: '2026-12-03T09:25:43Z',
      completedAt: '2026-12-03T09:29:45Z',
      url: 'https://example.invalid/job/1',
      labels: ['ubuntu-latest'],
      steps: steps ?? [
        { name: 'Run linter', conclusion: 'success' },
        { name: 'Run tests', conclusion: 'success' },
        { name: 'Check packaging', conclusion: 'success' }
      ]
    },
    publishJob: null,
    log: { file: 'ci/test-job.raw.log', sha256: '0'.repeat(64), source: 'GET /repos/x/actions/jobs/1/logs' },
    artifacts: {},
    tools: {
      compactc: [
        {
          repo: 'LFDT-Minokawa/compact',
          tag: 'compactc-v0.37.0',
          version: '0.37.0',
          line: 17,
          file: 'tools/compactc-0.37.0.release.json'
        }
      ]
    },
    npm
  });
  return dir;
};
