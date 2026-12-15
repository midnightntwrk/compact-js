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

import { cpSync, mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { afterEach, describe, expect, it } from 'vitest';

import { verify } from '../../evidence/verify.mjs';
import { defaultResults, jobLog, junit, makeEvidence, OMIT_ERA10, resultsBeforeEra10 } from './fixture';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A re-run directory as rerun.sh writes it, from the given results; tarballs copied from the bundle. */
const rerunOf = (bundle: string, results = defaultResults(), omit: string[] = []) => {
  const dir = mkdtempSync(join(tmpdir(), 'rerun-test-'));
  dirs.push(dir);
  writeFileSync(join(dir, 'test.log'), jobLog(results, { omit }));
  for (const [file, cases] of Object.entries(results)) {
    mkdirSync(dirname(join(dir, 'results', file)), { recursive: true });
    writeFileSync(join(dir, 'results', file), junit(cases));
  }
  cpSync(join(bundle, 'packages'), join(dir, 'packages'), { recursive: true });
  return dir;
};
const bundleOf = (...args: Parameters<typeof makeEvidence>) => {
  const dir = makeEvidence(...args);
  dirs.push(dir);
  return dir;
};
const failed = (result: { items: { pass: boolean; name: string; detail: string }[] }) =>
  result.items.filter((item) => !item.pass).map((item) => `${item.name} — ${item.detail}`);

describe('verify', () => {
  it('passes a re-run with the same tests and the same tarballs, comparing names in full mode', () => {
    const bundle = bundleOf();
    const result = verify({ bundle, rerun: rerunOf(bundle) });
    expect(failed(result)).toEqual([]);
    expect(result.items.filter((i: { name: string }) => i.name.endsWith('test list and statuses'))).toHaveLength(9);
    expect(result.items.filter((i: { name: string }) => i.name.includes('tarball'))).toHaveLength(6);
  });

  it('names the test that differs, keeping a repeated name as two tests', () => {
    const bundle = bundleOf({
      results: {
        ...defaultResults(),
        'compact-js-node/reports/report/test-report.xml': [{ name: 'same' }, { name: 'same' }]
      }
    });
    const rerun = rerunOf(bundle, {
      ...defaultResults(),
      'compact-js-node/reports/report/test-report.xml': [{ name: 'same' }, { name: 'other' }]
    });
    expect(failed(verify({ bundle, rerun }))).toEqual([
      'compact-js-node/era-9/vitest: test list and statuses — 1 only in the bundle, 1 only in the re-run:\n' +
        '      only in bundle: compact-js-node\t9\tvitest\ttest/a.test.ts\tsame\tpassed\n' +
        '      only in re-run: compact-js-node\t9\tvitest\ttest/a.test.ts\tother\tpassed'
    ]);
  });

  it('compares counts only in old-run mode, and says so', () => {
    const bundle = bundleOf({ mode: 'old-run' });
    const results = { ...defaultResults(), 'reports/scripts/test-report.xml': [{ name: 'a' }, { name: 'b' }] };
    const result = verify({ bundle, rerun: rerunOf(bundle, results) });
    expect(failed(result)).toEqual([
      'repository/scripts/vitest: counts — bundle 1 passed, 0 failed, 0 skipped, 1 total; re-run 2 passed, 0 failed, 0 skipped, 2 total'
    ]);
    expect(result.items.some((i: { name: string }) => i.name.endsWith('test list and statuses'))).toBe(false);
    expect(result.notes).toContain(
      'No group has result files on both sides, so (a) compares counts per group, not names.'
    );
  });

  it('compares only the groups of the bundle source: a release made before era 10 still passes', () => {
    const results = resultsBeforeEra10();
    const bundle = bundleOf({ era10: false, results, log: jobLog(results, { omit: OMIT_ERA10 }) });
    const result = verify({ bundle, rerun: rerunOf(bundle, results, OMIT_ERA10) });
    expect(failed(result)).toEqual([]);
    expect(result.items.filter((i: { name: string }) => i.name.endsWith('test list and statuses'))).toHaveLength(7);
    expect(result.items.some((i: { name: string }) => i.name.startsWith('compact-js/era-10/'))).toBe(false);
  });

  it('compares names where both sides have result files, and counts for a group counted from a log', () => {
    const bundle = bundleOf();
    unlinkSync(join(bundle, 'results/compact-js/reports/report/test-report-era8.xml'));
    const result = verify({ bundle, rerun: rerunOf(bundle) });
    expect(failed(result)).toEqual([]);
    const names = result.items.filter((i: { name: string }) => i.name.endsWith('test list and statuses'));
    expect(names).toHaveLength(8);
    expect(result.notes).toContain(
      'Compared by counts only, as a result file is missing on one side: compact-js/era-8/vitest.'
    );
  });

  it('fails a tarball that is not byte-identical, against npm and against the bundle', () => {
    const bundle = bundleOf();
    const rerun = rerunOf(bundle);
    writeFileSync(
      join(rerun, 'packages/midnightntwrk-compact-js-9.9.9.tgz'),
      gzipSync(Buffer.from('rebuilt differently'))
    );
    expect(failed(verify({ bundle, rerun }))).toEqual([
      expect.stringMatching(/^compact-js: tarball = npm dist\.integrity — re-run sha512-\S+; npm sha512-\S+$/),
      'compact-js: tarball = bundle tarball — byte for byte'
    ]);
  });

  it('fails a re-run in which a test failed', () => {
    const bundle = bundleOf();
    const results = {
      ...defaultResults(),
      'compact-js-node/reports/report/test-report.xml': [{ name: 'node 1', status: 'failure' as const }]
    };
    expect(failed(verify({ bundle, rerun: rerunOf(bundle, results) }))).toEqual([
      're-run — compact-js-node/era-9/vitest: 1 failed and 0 errored test(s)',
      'compact-js-node/era-9/vitest: counts — bundle 1 passed, 0 failed, 0 skipped, 1 total; re-run 0 passed, 1 failed, 0 skipped, 1 total',
      'compact-js-node/era-9/vitest: test list and statuses — 1 only in the bundle, 1 only in the re-run:\n' +
        '      only in bundle: compact-js-node\t9\tvitest\ttest/a.test.ts\tnode 1\tpassed\n' +
        '      only in re-run: compact-js-node\t9\tvitest\ttest/a.test.ts\tnode 1\tfailed'
    ]);
  });
});
