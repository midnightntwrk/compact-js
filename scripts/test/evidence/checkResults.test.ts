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

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import { checkResults, UPDATE_HINT } from '../../evidence/check-results.mjs';
import {
  commandScripts,
  compactJsScripts,
  defaultResults,
  jobLog,
  junit,
  OMIT_ERA10,
  resultsBeforeEra10
} from './fixture';

const here = dirname(fileURLToPath(import.meta.url));
const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/**
 * A CI checkout after the tests: result files at their repository paths, and the test steps'
 * own output teed into test-output.log (`::group::` lines, no timestamps, no step headers).
 */
const checkout = (results = defaultResults(), options: Parameters<typeof jobLog>[1] = {}) => {
  const root = mkdtempSync(join(tmpdir(), 'check-results-'));
  dirs.push(root);
  for (const [file, cases] of Object.entries(results)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), junit(cases));
  }
  const teed = jobLog(results, options)
    .replace(/^\uFEFF/, '')
    .split('\n')
    .map((line) => line.replace(/^\S+Z /, ''))
    .filter((line) => !line.startsWith('##[group]Run '))
    .map((line) => line.replace('##[group]', '::group::').replace('##[endgroup]', '::endgroup::'))
    .join('\n');
  writeFileSync(join(root, 'test-output.log'), teed);
  return { root, log: join(root, 'test-output.log') };
};
const release = (c: { root: string; log: string }) => checkResults({ mode: 'release', ...c });
const pr = (c: { root: string }) => checkResults({ mode: 'pr', root: c.root });

describe('check-results --mode pr (every run that does not publish)', () => {
  it('passes complete results, and ignores the turbo cache', () => {
    const c = checkout(defaultResults(), { cache: 'hit' });
    expect(pr(c)).toMatchObject({ problems: [], warnings: [] });
  });

  it('fails a missing result file, naming the group, the file, and groups.mjs', () => {
    const c = checkout();
    unlinkSync(join(c.root, 'compact-js-command/reports/report/test-report-era8.xml'));
    expect(pr(c).problems).toEqual([
      `compact-js-command/era-8/vitest: no result file compact-js-command/reports/report/test-report-era8.xml${UPDATE_HINT}`
    ]);
  });

  it('fails an unreadable result file, a group with no test, and a failure', () => {
    const results = defaultResults();
    results['compact-js/reports/report/test-report-types.xml'] = [];
    results['compact-js-node/reports/report/test-report.xml'] = [{ name: 'broken', status: 'failure' }];
    const c = checkout(results);
    writeFileSync(join(c.root, 'reports/scripts/test-report.xml'), '<testsuites>');
    expect(pr(c).problems).toEqual([
      'compact-js/era-9/tstyche: no test ran',
      'compact-js-node/era-9/vitest: 1 failed and 0 errored test(s)',
      `repository/scripts/vitest: reports/scripts/test-report.xml is not readable JUnit (unclosed <testsuites>)${UPDATE_HINT}`
    ]);
  });

  it('fails a result file the list does not name, such as a new ledger era', () => {
    const c = checkout();
    writeFileSync(join(c.root, 'compact-js/reports/report/test-report-era11.xml'), junit([{ name: 'new era' }]));
    expect(pr(c).problems).toEqual([
      'compact-js/reports/report/test-report-era11.xml is a result file that scripts/evidence/groups.mjs does not list. If it belongs to a new test group (for example a new ledger era), add that group to EXPECTED_GROUPS'
    ]);
  });
});

describe('check-results, and a test group only some releases have (era 10)', () => {
  /** A checkout of a release made before era 10's tests: no era 10 script, file or log run. */
  const beforeEra10 = () => {
    const c = checkout(resultsBeforeEra10(), { omit: OMIT_ERA10 });
    writeFileSync(
      join(c.root, 'compact-js/package.json'),
      JSON.stringify({ scripts: compactJsScripts({ era10: false }) })
    );
    mkdirSync(join(c.root, 'compact-js-command'), { recursive: true });
    writeFileSync(
      join(c.root, 'compact-js-command/package.json'),
      JSON.stringify({ scripts: commandScripts({ era10: false }) })
    );
    return c;
  };

  it('does not ask a release made before era 10 for era 10 results', () => {
    expect(pr(beforeEra10())).toMatchObject({ problems: [], warnings: [] });
    expect(release(beforeEra10())).toMatchObject({ problems: [], warnings: [] });
  });

  it('asks for them once a package has the era 10 script, per package', () => {
    const c = checkout(resultsBeforeEra10(), { omit: OMIT_ERA10 });
    writeFileSync(join(c.root, 'compact-js/package.json'), JSON.stringify({ scripts: compactJsScripts() }));
    mkdirSync(join(c.root, 'compact-js-command'), { recursive: true });
    writeFileSync(
      join(c.root, 'compact-js-command/package.json'),
      JSON.stringify({ scripts: commandScripts({ era10: false }) })
    );
    expect(pr(c).problems).toEqual([
      `compact-js/era-10/vitest: no result file compact-js/reports/report/test-report-era10.xml${UPDATE_HINT}`
    ]);
    expect(release(c).problems).toEqual([
      'compact-js/era-10/vitest: no result file compact-js/reports/report/test-report-era10.xml, and the log does not show the group ran with totals: the log shows no run of this group'
    ]);
  });

  it('asks for them when the package.json cannot be read, rather than drop the group', () => {
    const c = checkout(resultsBeforeEra10(), { omit: OMIT_ERA10 });
    expect(pr(c).problems).toEqual([
      `compact-js/era-10/vitest: no result file compact-js/reports/report/test-report-era10.xml${UPDATE_HINT}`,
      `compact-js-command/era-10/vitest: no result file compact-js-command/reports/report/test-report-era10.xml${UPDATE_HINT}`
    ]);
  });
});

describe('check-results --mode release (the gate before Publish)', () => {
  it('passes complete results from executed test tasks', () => {
    expect(release(checkout())).toMatchObject({ problems: [], warnings: [] });
  });

  it('only warns when a result file is missing but the test output shows the group ran', () => {
    const c = checkout();
    unlinkSync(join(c.root, 'compact-js-command/reports/report/test-report-era8.xml'));
    const result = release(c);
    expect(result.problems).toEqual([]);
    expect(result.warnings).toEqual([
      expect.stringMatching(
        /^compact-js-command\/era-8\/vitest: no result file compact-js-command\/reports\/report\/test-report-era8\.xml in this run, so this group is counted from the test output \(test-output\.log line \d+: 1 tests, 0 failed\)$/
      )
    ]);
  });

  it('only warns when a result file is unreadable but the test output shows the group ran', () => {
    const c = checkout();
    writeFileSync(join(c.root, 'compact-js-node/reports/report/test-report.xml'), 'not xml <');
    expect(release(c)).toMatchObject({ problems: [], warnings: [expect.stringContaining('is not readable JUnit')] });
  });

  it('blocks when a group did not run: no result file and nothing in the test output', () => {
    const results = defaultResults();
    const c = checkout(results, { omit: ['cmd8'] });
    unlinkSync(join(c.root, 'compact-js-command/reports/report/test-report-era8.xml'));
    expect(release(c).problems).toEqual([
      'compact-js-command/era-8/vitest: no result file compact-js-command/reports/report/test-report-era8.xml, and the log does not show the group ran with totals: the log shows no run of this group'
    ]);
  });

  it('blocks a failure the test output shows, also when the result file is missing', () => {
    const results = defaultResults();
    results['compact-js-node/reports/report/test-report.xml'] = [{ name: 'broken', status: 'failure' }];
    const c = checkout(results);
    unlinkSync(join(c.root, 'compact-js-node/reports/report/test-report.xml'));
    expect(release(c).problems).toEqual(['compact-js-node/era-9/vitest: 1 failed and 0 errored test(s)']);
  });

  it('blocks a test task replayed from the turbo cache', () => {
    expect(release(checkout(defaultResults(), { cache: 'hit' })).problems).toEqual([
      expect.stringMatching(/^@midnightntwrk\/compact-js:test: turbo replayed a cached result/)
    ]);
  });

  it('blocks when there is no test output to read', () => {
    const c = checkout();
    expect(release({ root: c.root, log: join(c.root, 'missing.log') }).problems).toEqual([
      `no test output at ${join(c.root, 'missing.log')}`
    ]);
  });

  it('exits 1 on the command line and says nothing will be published', () => {
    const c = checkout(defaultResults(), { cache: 'hit' });
    const result = spawnSync(
      process.execPath,
      [resolve(here, '../../evidence/check-results.mjs'), '--mode', 'release', '--root', c.root, '--log', c.log],
      { encoding: 'utf8' }
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('::error::pre-publish check: @midnightntwrk/compact-js:test: turbo replayed');
    expect(result.stdout).toContain('nothing will be published from this run');
  });
});
