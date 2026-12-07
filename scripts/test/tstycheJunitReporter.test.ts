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
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import JunitReporter, { OUTPUT_FILE, renderJunit, testName } from '../tstyche-junit-reporter.mjs';

const here = dirname(fileURLToPath(import.meta.url));

/** The `<testcase>` lines of a report as `name: status`, in file order. */
const cases = (xml: string) =>
  [...xml.matchAll(/<testcase classname="([^"]*)" name="([^"]*)"[^>]*>\s*(<(failure|error|skipped)[^>]*\/>)?/g)].map(
    ([, , name, , status]) => `${name}: ${status ?? 'passed'}`
  );

const suiteTotals = (xml: string) => {
  const match = xml.match(/<testsuites name="tstyche" tests="(\d+)" failures="(\d+)" errors="(\d+)" skipped="(\d+)"/);
  if (!match) throw new Error('no <testsuites> element');
  const [, tests, failures, errors, skipped] = match.map(Number);
  return { tests, failures, errors, skipped };
};

// The shapes TSTyche hands a reporter, reduced to the fields this reporter reads.
const describeNode = (name: string, parent?: object) => ({ brand: 'describe', name, parent });
const testNode = (name: string, parent?: object) => ({ brand: 'test', name, parent });
const result = (test: object) => ({ result: { test } });

describe('testName', () => {
  it('joins the describe blocks and the test with " > ", as the vitest junit reporter does', () => {
    const outer = describeNode('outer', { children: [] });
    expect(testName(testNode('leaf', describeNode('inner', outer)))).toBe('outer > inner > leaf');
  });

  it('stops at the file, which has no brand', () => {
    expect(testName(testNode('alone', { children: [] }))).toBe('alone');
  });
});

describe('renderJunit', () => {
  it('counts tests, failures, errors and skips, todo and fixme counting as skipped', () => {
    const xml = renderJunit([
      {
        name: 'test/a.tst.ts',
        properties: { typescript: '6.0.3' },
        cases: [
          { name: 'p', status: 'passed', time: 1 },
          { name: 'f', status: 'failed', time: 1, message: 'type assertion failed' },
          { name: 'e', status: 'error', time: 0, message: 'cannot resolve' },
          { name: 's', status: 'skipped', time: 0 },
          { name: 't', status: 'todo', time: 0 },
          { name: 'x', status: 'fixme', time: 0 }
        ]
      }
    ]);
    expect(suiteTotals(xml)).toEqual({ tests: 6, failures: 1, errors: 1, skipped: 3 });
    expect(cases(xml)).toEqual(['p: passed', 'f: failure', 'e: error', 's: skipped', 't: skipped', 'x: skipped']);
    expect(xml).toContain('<property name="typescript" value="6.0.3"/>');
  });

  it('escapes XML special characters and drops control characters', () => {
    const xml = renderJunit([
      {
        name: 'a&b',
        properties: {},
        cases: [{ name: '<T> "quoted"', status: 'error', time: 0, message: '\u001b[31mred\u001b[0m' }]
      }
    ]);
    expect(xml).toContain('name="&lt;T&gt; &quot;quoted&quot;"');
    expect(xml).toContain('classname="a&amp;b"');
    expect(xml).toContain('message="[31mred[0m"');
  });
});

describe('JunitReporter', () => {
  const roots: string[] = [];
  afterEach(() => {
    for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  });

  const run = (events: [string, object][]) => {
    const root = mkdtempSync(join(tmpdir(), 'tstyche-junit-'));
    roots.push(root);
    const reporter = new JunitReporter({ rootPath: root, target: ['*'] });
    for (const event of events) reporter.on(event);
    return readFileSync(join(root, OUTPUT_FILE), 'utf8');
  };

  it('writes one suite per file, named by its path from the root, when the run ends', () => {
    const file = (root: string) => ({ result: { file: { path: join(root, 'test', 'x.tst.ts') } } });
    const root = mkdtempSync(join(tmpdir(), 'tstyche-junit-'));
    roots.push(root);
    const reporter = new JunitReporter({ rootPath: root, target: ['*'] });
    const tree = { children: [] };
    for (const event of [
      ['project:uses', { compilerVersion: '6.0.3' }],
      ['file:start', file(root)],
      ['test:start', result(testNode('ok', tree))],
      ['test:pass', result(testNode('ok', tree))],
      ['file:end', file(root)],
      ['run:end', {}]
    ] as [string, object][]) {
      reporter.on(event);
    }
    const xml = readFileSync(join(root, OUTPUT_FILE), 'utf8');
    expect(xml).toContain('<testsuite name="test/x.tst.ts"');
    expect(cases(xml)).toEqual(['ok: passed']);
  });

  it('records a file TSTyche could not run as an error, so the report never reads clean', () => {
    const xml = run([
      ['file:error', { diagnostics: [{ text: 'Cannot find module' }] }],
      ['run:end', {}]
    ]);
    expect(suiteTotals(xml)).toEqual({ tests: 1, failures: 0, errors: 1, skipped: 0 });
    expect(xml).toContain('message="Cannot find module"');
  });

  it('writes an empty but valid report when no test ran', () => {
    expect(suiteTotals(run([['run:end', {}]]))).toEqual({ tests: 0, failures: 0, errors: 0, skipped: 0 });
  });
});

describe('JunitReporter under TSTyche', () => {
  const fixture = resolve(here, 'fixtures/tstyche-reporter');
  afterEach(() => rmSync(join(fixture, 'reports'), { recursive: true, force: true }));

  it('counts the same tests as TSTyche’s own summary line', () => {
    const manifest = createRequire(import.meta.url).resolve('tstyche/package.json');
    const { bin } = JSON.parse(readFileSync(manifest, 'utf8'));
    const entry = join(dirname(manifest), typeof bin === 'string' ? bin : bin.tstyche);
    const run = spawnSync(process.execPath, [entry, '--root', fixture], { encoding: 'utf8' });
    // eslint-disable-next-line no-control-regex
    const output = `${run.stdout}${run.stderr}`.replace(/\u001b\[[0-9;]*m/g, '');

    // The fixture fails one test on purpose.
    expect(run.status).not.toBe(0);
    const summary = output.match(/^Tests:\s+(.*)$/m)?.[1];
    expect(summary).toBe('1 failed, 2 passed, 1 skipped, 1 todo, 5 total');

    const xml = readFileSync(join(fixture, OUTPUT_FILE), 'utf8');
    expect(suiteTotals(xml)).toEqual({ tests: 5, failures: 1, errors: 0, skipped: 2 });
    expect(cases(xml)).toEqual([
      'a group &gt; passes: passed',
      'a group &gt; fails on purpose: failure',
      'is skipped: skipped',
      'is still to do: skipped',
      'passes at the top level: passed'
    ]);
  });
});
