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

import { describe, expect, it } from 'vitest';

import { EXPECTED_GROUPS } from '../../evidence/groups.mjs';
import { cleanLine, eraOfFile, findGroupRun, parseJobLog } from '../../evidence/job-log.mjs';
import { defaultResults, jobLog } from './fixture';

const group = (id: string) => EXPECTED_GROUPS.find((g: { id: string }) => g.id === id);

describe('cleanLine', () => {
  it('drops the byte-order mark, the timestamp and colour codes', () => {
    expect(cleanLine('\uFEFF2026-12-03T09:25:44.9263740Z \u001b[32m✓\u001b[39m ok')).toBe('✓ ok');
  });
});

describe('parseJobLog', () => {
  const parsed = parseJobLog(jobLog(defaultResults()));

  it('finds each group once, telling era 8 from era 9 by its test files', () => {
    for (const g of EXPECTED_GROUPS) expect(findGroupRun(parsed, g).problem, g.id).toBeUndefined();
    expect(findGroupRun(parsed, group('compact-js/era-9/vitest')).run.total).toBe(2);
    expect(findGroupRun(parsed, group('compact-js/era-8/vitest')).run.total).toBe(1);
    expect(findGroupRun(parsed, group('compact-js/era-9/tstyche')).run.total).toBe(1);
    expect(findGroupRun(parsed, group('repository/scripts/vitest')).run.total).toBe(1);
  });

  it('records the turbo cache outcome of each task with its line number', () => {
    expect(parsed.tasks.find((t: { task: string }) => t.task === '@midnightntwrk/compact-js:test')).toEqual({
      task: '@midnightntwrk/compact-js:test',
      cache: 'miss',
      line: 21
    });
  });

  it('reads the tool versions and the compactc download', () => {
    expect(parsed.env.runnerImage.value).toBe('ubuntu-26.04');
    expect(parsed.env.runnerImageVersion.value).toBe('20261122.9.1');
    expect(parsed.env.node.value).toBe('v24.18.0');
    expect(parsed.compactc).toEqual([
      { repo: 'LFDT-Minokawa/compact', tag: 'compactc-v0.37.0', version: '0.37.0', line: 17 }
    ]);
  });

  it('reads a compactc an earlier step downloaded, from the release its env block names', () => {
    const log = [
      '##[group]Run yarn test --concurrency 1 --cache-dir ./turbo',
      'yarn test --concurrency 1 --cache-dir ./turbo',
      'env:',
      '  COMPACT_REPO: LFDT-Minokawa/compact',
      '  COMPACT_TAG_PREFIX: compactc-v',
      '##[endgroup]',
      '##[group]@midnightntwrk/compact-js:build-test-contracts',
      'Target directory: /w/node_modules/@midnight-ntwrk/midnight-js-compact/managed/0.38.0-rc.0',
      'Version 0.38.0-rc.0 already exists. Use --force to re-download.',
      'Trying to fetch release from: https://api.github.com/repos/LFDT-Minokawa/compact/releases/tags/compactc-v0.31.1',
      'Version 0.31.1 already exists. Use --force to re-download.',
      'Version 0.38.0-rc.0 already exists. Use --force to re-download.'
    ];
    expect(parseJobLog(log.join('\n')).compactc).toEqual([
      { repo: 'LFDT-Minokawa/compact', tag: 'compactc-v0.31.1', version: '0.31.1', line: 10 },
      { repo: 'LFDT-Minokawa/compact', tag: 'compactc-v0.38.0-rc.0', version: '0.38.0-rc.0', line: 9, reused: true }
    ]);
    // A local log has no env block: the version is known, the release is not.
    const local = log.filter((line) => !line.startsWith('  COMPACT_'));
    expect(parseJobLog(local.join('\n')).compactc).toContainEqual({ version: '0.38.0-rc.0', line: 7, reused: true });
  });

  it('reads the local form, where every line carries its turbo task as a prefix', () => {
    const local = parseJobLog(
      [
        '@midnightntwrk/compact-js-node:test: cache miss, executing 1',
        '@midnightntwrk/compact-js-node:test:  RUN  v4.1.12 /tmp/work/compact-js-node',
        '@midnightntwrk/compact-js-node:test:  ✓ test/effect/C.test.ts (2 tests) 5ms',
        '@midnightntwrk/compact-js-node:test:       Tests  1 failed | 1 passed (2)'
      ].join('\n')
    );
    const { run } = findGroupRun(local, group('compact-js-node/era-9/vitest'));
    expect(run.counts).toEqual({ passed: 1, failed: 1, skipped: 0, todo: 0 });
    expect(local.tasks[0].cache).toBe('miss');
  });

  it('ends a turbo task at the first line without its prefix, so a later command is not counted in it', () => {
    const local = parseJobLog(
      [
        '@midnightntwrk/compact-js-command:test:       Tests  4 passed (4)',
        ' Tasks:    3 successful, 3 total',
        '=== run-tests.sh test-scripts',
        ' RUN  v4.1.12 /tmp/work',
        ' ✓  scripts  test/releaseBody.test.ts (10 tests) 3ms',
        '      Tests  10 passed (10)'
      ].join('\n')
    );
    expect(findGroupRun(local, group('repository/scripts/vitest')).run.total).toBe(10);
  });

  it("reads a job's own teed output: ::group:: lines, and a task ends at its ::endgroup::", () => {
    const teed = parseJobLog(
      [
        '::group::@midnightntwrk/compact-js-command:test',
        'cache bypass, force executing 1',
        ' RUN  v4.1.12 /w',
        ' ✓ test/era8/E.test.ts (4 tests) 1ms',
        '      Tests  4 passed (4)',
        '::endgroup::',
        ' RUN  v4.1.12 /w',
        ' ✓  scripts  test/releaseBody.test.ts (10 tests) 3ms',
        '      Tests  10 passed (10)'
      ].join('\n')
    );
    expect(teed.tasks).toEqual([{ task: '@midnightntwrk/compact-js-command:test', cache: 'bypass', line: 2 }]);
    expect(findGroupRun(teed, group('compact-js-command/era-8/vitest')).run.total).toBe(4);
    expect(findGroupRun(teed, group('repository/scripts/vitest')).run.total).toBe(10);
  });

  it('matches no era when a run mixes era 8 and era 9 test files', () => {
    const mixed = parseJobLog(
      [
        '##[group]@midnightntwrk/compact-js:test',
        ' RUN  v4.1.12 /w',
        ' ✓ test/era8/B.test.ts (1 test) 1ms',
        ' ✓ test/effect/A.test.ts (1 test) 1ms',
        '      Tests  2 passed (2)'
      ].join('\n')
    );
    expect(findGroupRun(mixed, group('compact-js/era-8/vitest')).problem).toBe('the log shows no run of this group');
    expect(findGroupRun(mixed, group('compact-js/era-9/vitest')).problem).toBe('the log shows no run of this group');
  });

  it('tells era 10 apart by its test files, and matches no era when a run mixes era 8 and era 10', () => {
    expect(findGroupRun(parsed, group('compact-js/era-10/vitest')).run.total).toBe(1);
    const mixed = parseJobLog(
      [
        '##[group]@midnightntwrk/compact-js:test',
        ' RUN  v4.1.12 /w',
        ' ✓ test/era10/F.test.ts (1 test) 1ms',
        ' ✓ test/era8/B.test.ts (1 test) 1ms',
        '      Tests  2 passed (2)'
      ].join('\n')
    );
    for (const id of ['compact-js/era-8/vitest', 'compact-js/era-9/vitest', 'compact-js/era-10/vitest']) {
      expect(findGroupRun(mixed, group(id)).problem, id).toBe('the log shows no run of this group');
    }
  });
});

describe('eraOfFile', () => {
  it('reads the era from a test/eraN/ folder, and gives era 9 to a file outside one', () => {
    expect(eraOfFile('test/era10/Fixtures.test.ts')).toBe('10');
    expect(eraOfFile('test/era8/Fixtures.test.ts')).toBe('8');
    expect(eraOfFile('test/effect/Contract.test.ts')).toBe('9');
    expect(eraOfFile('test/era10x/A.test.ts')).toBe('9');
  });
});
