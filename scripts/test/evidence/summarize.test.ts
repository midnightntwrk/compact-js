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
import { readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

import { afterEach, describe, expect, it } from 'vitest';

import { evaluate, README_MARKER, renderSummary, renderTestsTsv } from '../../evidence/summarize.mjs';
import { attestations, defaultResults, jobLog, makeEvidence, OMIT_ERA10, resultsBeforeEra10, RUN_ID } from './fixture';

const here = dirname(fileURLToPath(import.meta.url));
const dirs: string[] = [];
const evidence = (...args: Parameters<typeof makeEvidence>) => {
  const dir = makeEvidence(...args);
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const editJson = (file: string, edit: (value: Record<string, unknown>) => void) => {
  const value = JSON.parse(readFileSync(file, 'utf8'));
  edit(value);
  writeFileSync(file, JSON.stringify(value));
};

const README = {
  readme: true,
  bundleUrl: 'https://example.invalid/test-evidence-v9.9.9.tar.gz',
  bundleSha256: 'c'.repeat(64),
  contentSha256: 'd'.repeat(64)
};

describe('evaluate, on complete evidence', () => {
  it('finds no problem in full mode and counts every group from its result file', () => {
    const result = evaluate(evidence());
    expect(result.problems).toEqual([]);
    expect(result.groups.map((g: { from: string }) => g.from)).toEqual(Array(9).fill('file'));
    expect(result.totals).toEqual({ total: 11, passed: 11, failed: 0, error: 0, skipped: 0 });
  });

  it('does not ask a release made before era 10 for an era 10 group, in either mode', () => {
    for (const mode of ['full', 'old-run'] as const) {
      const results = resultsBeforeEra10();
      const result = evaluate(evidence({ mode, era10: false, results, log: jobLog(results, { omit: OMIT_ERA10 }) }));
      expect(result.problems, mode).toEqual([]);
      expect(result.groups.map((g: { id: string }) => g.id)).not.toContain('compact-js/era-10/vitest');
      expect(result.groups).toHaveLength(7);
    }
  });

  it('fails a release whose source has the era 10 tests when the evidence shows no era 10 run', () => {
    const results = resultsBeforeEra10();
    const result = evaluate(evidence({ results, log: jobLog(results, { omit: OMIT_ERA10 }) }));
    expect(result.problems).toEqual([
      'compact-js/era-10/vitest: no result file results/compact-js/reports/report/test-report-era10.xml, and the log does not show the group ran with totals: the log shows no run of this group',
      'compact-js-command/era-10/vitest: no result file results/compact-js-command/reports/report/test-report-era10.xml, and the log does not show the group ran with totals: the log shows no run of this group'
    ]);
  });

  it('finds no problem in old-run mode, counting every group from the log', () => {
    const result = evaluate(evidence({ mode: 'old-run' }));
    expect(result.problems).toEqual([]);
    expect(result.groups.map((g: { from: string }) => g.from)).toEqual(Array(9).fill('log'));
    expect(result.totals.total).toBe(11);
  });

  it('keeps a test name that appears twice as two cases', () => {
    const results = defaultResults();
    results['compact-js-command/reports/report/test-report.xml'] = [{ name: 'same' }, { name: 'same' }];
    const result = evaluate(evidence({ results }));
    expect(result.problems).toEqual([]);
    expect(
      renderTestsTsv(result)
        .split('\n')
        .filter((line: string) => line.includes('\tsame\t'))
    ).toHaveLength(2);
  });

  it('writes a page that starts with the status line and labels the input mode', () => {
    const page = renderSummary(evaluate(evidence({ mode: 'old-run' })));
    const lines = page.split('\n');
    expect(lines[2]).toMatch(
      /^\*\*Automated checks: all passed\*\* · compact-js 9\.9\.9 · commit `aaaaaaaa` · CD \[run 1234\]/
    );
    expect(page).toContain('**Input: old run.**');
    expect(page).toContain('(*counts from log*)');
    expect(page).not.toContain('QA sign-off');
    expect(renderSummary(evaluate(evidence()), README)).toContain('**QA sign-off:** ⏳ Awaiting QA');
  });

  it('never uses the sign-off marks ✅ or ❌ outside the sign-off line', () => {
    const page = renderSummary(evaluate(evidence({ log: jobLog(defaultResults(), { cache: 'hit' }) })), README);
    // Only the instruction to QA, under the sign-off line, names the two marks.
    expect(page.split('\n').filter((line: string) => /[✅❌]/.test(line))).toEqual([
      expect.stringMatching(/^\*QA: replace the line above with/)
    ]);
  });

  it('says in plain words why an old run has no test names', () => {
    expect(renderSummary(evaluate(evidence({ mode: 'old-run' })))).toContain(
      "This run did not keep result files: it was made before CD saved them. Every test group is counted from the test job's log, so test names are not available."
    );
  });

  it('prints a matching tarball hash once', () => {
    const page = renderSummary(evaluate(evidence()));
    const line = page
      .split('\n')
      .find((l: string) => l.startsWith('- **Tarball = npm:**') && l.includes('compact-js-node'));
    expect(line).toMatch(/, equal to npm `dist\.integrity`/);
    expect(line?.match(/sha512-/g)).toHaveLength(1);
  });

  it('labels a sample and skips the npm checks for it, saying so', () => {
    const dir = evidence();
    editJson(join(dir, 'manifest.json'), (m) => {
      m.sample = true;
      m.npm = {};
    });
    const result = evaluate(dir);
    expect(result.problems).toEqual([]);
    const page = renderSummary(result);
    expect(page.split('\n')[0]).toBe('# SAMPLE, not a release - compact-js Test Execution and Report Summary - 9.9.9');
    expect(page).toContain('not checked (sample: nothing was published)');
  });
});

// One test per rule: each breaks a single detail of otherwise complete evidence.
describe('evaluate, each rule firing', () => {
  it('a group that did not run: no result file, and the log does not show it either', () => {
    const results = defaultResults();
    const dir = evidence({ results, log: jobLog(results, { omit: ['cjs8'] }) });
    unlinkSync(join(dir, 'results/compact-js/reports/report/test-report-era8.xml'));
    expect(evaluate(dir).problems).toEqual([
      'compact-js/era-8/vitest: no result file results/compact-js/reports/report/test-report-era8.xml, and the log does not show the group ran with totals: the log shows no run of this group'
    ]);
  });

  it('a result file missing in a full run, but the log shows the group ran: counted from the log, with a note', () => {
    const dir = evidence();
    unlinkSync(join(dir, 'results/compact-js/reports/report/test-report-era8.xml'));
    const result = evaluate(dir);
    expect(result.problems).toEqual([]);
    expect(result.groups.find((g: { id: string }) => g.id === 'compact-js/era-8/vitest').from).toBe('log');
    expect(result.notes).toEqual([
      expect.stringMatching(
        /^compact-js\/era-8\/vitest: no result file results\/compact-js\/reports\/report\/test-report-era8\.xml in this run, so this group is counted from the test output \(ci\/test-job\.raw\.log line \d+: 1 tests, 0 failed\)$/
      )
    ]);
    const page = renderSummary(result);
    expect(page).toContain(
      "**Input: mixed.** 8 of the 9 test groups come from result files and 1 from the test job's log, because its result file was missing in this run (see Notes)."
    );
    expect(page).toContain('## Notes\n\n- compact-js/era-8/vitest: no result file');
    expect(page).toMatch(
      /- `compact-js`, era 8: `ci\/test-job\.raw\.log` line \d+ \(result file missing in this run\)/
    );
  });

  it('an unreadable result file, but the log shows the group ran: counted from the log, with a note', () => {
    const dir = evidence();
    writeFileSync(join(dir, 'results/compact-js-node/reports/report/test-report.xml'), '<testsuites><testsuite>');
    const result = evaluate(dir);
    expect(result.problems).toEqual([]);
    expect(result.notes).toEqual([
      expect.stringContaining(
        'compact-js-node/era-9/vitest: results/compact-js-node/reports/report/test-report.xml is not readable JUnit (unclosed <testsuite>) in this run'
      )
    ]);
  });

  it('a group missing: in old-run mode the log must show the group ran, with totals', () => {
    const dir = evidence({ mode: 'old-run', log: jobLog(defaultResults(), { omit: ['types'] }) });
    expect(evaluate(dir).problems).toEqual([
      'compact-js/era-9/tstyche: no result file results/compact-js/reports/report/test-report-types.xml, and the log does not show the group ran with totals: the log shows no run of this group'
    ]);
  });

  it('a failed test', () => {
    const results = defaultResults();
    results['compact-js-node/reports/report/test-report.xml'] = [{ name: 'ok' }, { name: 'broken', status: 'failure' }];
    expect(evaluate(evidence({ results })).problems).toEqual([
      'compact-js-node/era-9/vitest: 1 failed and 0 errored test(s)'
    ]);
  });

  it('result file totals that differ from the log', () => {
    const results = defaultResults();
    const log = jobLog({ ...results, 'reports/scripts/test-report.xml': [{ name: 'a' }, { name: 'b' }] });
    expect(evaluate(evidence({ results, log })).problems).toEqual([
      expect.stringMatching(
        /^repository\/scripts\/vitest: results\/reports\/scripts\/test-report\.xml has 1 tests \(0 failed, 0 skipped\) but log line \d+ reports 2 \(0 failed, 0 skipped\)$/
      )
    ]);
  });

  it('a test task replayed from the turbo cache', () => {
    const dir = evidence({ log: jobLog(defaultResults(), { cache: 'hit' }) });
    expect(evaluate(dir).problems).toEqual([
      expect.stringMatching(
        /^@midnightntwrk\/compact-js:test: turbo replayed a cached result \(log line \d+\), so the tests did not run$/
      )
    ]);
  });

  it('a tarball that differs from what npm serves', () => {
    const dir = evidence();
    writeFileSync(
      join(dir, 'packages/midnightntwrk-compact-js-node-9.9.9.tgz'),
      gzipSync(Buffer.from('different bytes'))
    );
    expect(evaluate(dir).problems).toEqual([
      expect.stringMatching(/^compact-js-node: tarball sha512 sha512-\S+ differs from npm dist\.integrity sha512-\S+$/)
    ]);
  });

  it('provenance that names another run', () => {
    const dir = evidence();
    writeFileSync(join(dir, 'npm/compact-js.attestations.json'), JSON.stringify(attestations({ runId: 999 })));
    expect(evaluate(dir).problems).toEqual([`compact-js: provenance names run 999, not run ${RUN_ID}`]);
  });

  it('a test task run with turbo --force ("cache bypass") counts as executed', () => {
    expect(evaluate(evidence({ log: jobLog(defaultResults(), { cache: 'bypass' }) })).problems).toEqual([]);
  });

  it('provenance from a later attempt of the same run is accepted', () => {
    const dir = evidence();
    writeFileSync(join(dir, 'npm/compact-js.attestations.json'), JSON.stringify(attestations({ attempt: 2 })));
    expect(evaluate(dir).problems).toEqual([]);
  });

  it('a compactc whose release the log does not name', () => {
    const dir = evidence();
    editJson(join(dir, 'manifest.json'), (m) => {
      (m.tools as { compactc: object[] }).compactc.push({ version: '0.38.0-rc.0', line: 3, reused: true });
    });
    expect(evaluate(dir).problems).toEqual([
      'compactc 0.38.0-rc.0: the test job log does not show which release it came from'
    ]);
  });

  it('says on the page when the tests reused a compactc an earlier step downloaded', () => {
    const dir = evidence();
    editJson(join(dir, 'manifest.json'), (m) => {
      const [tool] = (m.tools as { compactc: Record<string, unknown>[] }).compactc;
      tool.reused = true;
    });
    const result = evaluate(dir);
    expect(result.problems).toEqual([]);
    expect(renderSummary(result)).toContain('(downloaded earlier in the job; the tests reused it)');
  });

  it('a version npm still did not list after the wait', () => {
    const dir = evidence();
    editJson(join(dir, 'manifest.json'), (m) => {
      (m.npm as Record<string, object>)['compact-js-command'] = { listed: false, attempts: 61, waitedSeconds: 1800 };
    });
    unlinkSync(join(dir, 'npm/compact-js-command.json'));
    expect(evaluate(dir).problems).toEqual([
      'compact-js-command: npm does not list @midnightntwrk/compact-js-command@9.9.9 (checked 61 times over 1800 s)'
    ]);
  });

  it('something that looks like a token in a file to be published', () => {
    const dir = evidence();
    // Built at run time so this source file does not itself look like it holds a token.
    writeFileSync(join(dir, 'ci/extra.log'), `x ${'gh' + 'p_'}${'A'.repeat(36)} y`);
    expect(evaluate(dir).problems).toEqual(['token scan: ci/extra.log: looks like it holds a GitHub token']);
  });

  it('a check without counts that failed', () => {
    const dir = evidence({
      steps: [
        { name: 'Run linter', conclusion: 'failure' },
        { name: 'Run tests', conclusion: 'success' }
      ]
    });
    expect(evaluate(dir).problems).toEqual([
      'lint: step "Run linter" ended with failure',
      'check-packaging: the test job has no step "Check packaging"'
    ]);
  });

  it('a group in which no test ran', () => {
    const results = defaultResults();
    results['compact-js/reports/report/test-report-types.xml'] = [];
    expect(evaluate(evidence({ results })).problems).toEqual(['compact-js/era-9/tstyche: no test ran']);
  });

  it('a package manifest at another version', () => {
    const dir = evidence();
    editJson(join(dir, 'source/compact-js/package.json'), (p) => {
      p.version = '9.9.8';
    });
    expect(evaluate(dir).problems).toEqual(['compact-js: package.json at the commit says 9.9.8, not 9.9.9']);
  });
});

describe('summarize.mjs on the command line', () => {
  const script = resolve(here, '../../evidence/summarize.mjs');

  it('exits 0 and writes SUMMARY.md, summary.json and tests.tsv for good evidence', () => {
    const dir = evidence();
    const run = spawnSync(process.execPath, [script, '--dir', dir], { encoding: 'utf8' });
    expect(run.status).toBe(0);
    expect(readFileSync(join(dir, 'SUMMARY.md'), 'utf8')).toContain('**Automated checks: all passed**');
    expect(JSON.parse(readFileSync(join(dir, 'summary.json'), 'utf8')).totals.total).toBe(11);
    expect(readFileSync(join(dir, 'tests.tsv'), 'utf8').trim().split('\n')).toHaveLength(12);
  });

  it('exits 1, prints the problem and still writes the page when a rule fires', () => {
    const dir = evidence({ log: jobLog(defaultResults(), { cache: 'hit' }) });
    const run = spawnSync(process.execPath, [script, '--dir', dir], { encoding: 'utf8' });
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('::error::@midnightntwrk/compact-js:test: turbo replayed a cached result');
    expect(readFileSync(join(dir, 'SUMMARY.md'), 'utf8')).toContain('**Automated checks: 1 problem(s), listed below**');
  });
});

describe('renderSummary, page layout', () => {
  it('has the plain title, no runner or source column, and one row per package and era', () => {
    const page = renderSummary(evaluate(evidence()));
    expect(page.split('\n')[0]).toBe('# compact-js Test Execution and Report Summary - 9.9.9');
    expect(page).toContain('| Package | Ledger era | Passed | Failed | Skipped | Total |\n');
    expect(page).not.toMatch(/\| (Package|Ledger era) \|[^\n]*\| (Runner|Source) \|/);
    // compact-js era 9: 2 unit tests + 1 type test, in one row, in both tables.
    expect(page).toContain('| `compact-js` | 9 | 3 | 0 | 0 | 3 |');
    expect(page).toContain('| 9 | 3 | 0 | 0 | 3 |');
    expect(page).not.toContain('type tests) |');
  });

  it('says once, under the table, where the results are, and which file holds each row', () => {
    const page = renderSummary(evaluate(evidence()));
    const block = page.slice(page.indexOf('### Where the results are'), page.indexOf('## Environment'));
    expect(block).toContain(
      '3. Unpack it and check every file in it: `mkdir evidence && tar -xzf test-evidence-v9.9.9.tar.gz -C evidence && cd evidence && sha256sum -c SHA256SUMS`.'
    );
    expect(block).toContain(
      '- `compact-js`, era 9: `results/compact-js/reports/report/test-report.xml` (unit tests) and `results/compact-js/reports/report/test-report-types.xml` (type tests)'
    );
    expect(page).not.toContain('How to check this bundle');
    expect(page.match(/sha256sum -c SHA256SUMS/g)).toHaveLength(1);
  });

  it('in old-run mode, names the log line of each group, and says counts from log there', () => {
    const page = renderSummary(evaluate(evidence({ mode: 'old-run' })));
    const block = page.slice(page.indexOf('### Where the results are'), page.indexOf('## Environment'));
    expect(block).toContain(
      "so every row is counted from the test job's log, `ci/test-job.raw.log` in the bundle (*counts from log*):"
    );
    expect(block).toMatch(/- `compact-js`, era 9: line \d+ \(unit tests\) and line \d+ \(type tests\)/);
  });

  it('has no section for checks without counts, but a failed check still shows under Problems', () => {
    const page = renderSummary(
      evaluate(
        evidence({
          steps: [
            { name: 'Run linter', conclusion: 'failure' },
            { name: 'Run tests', conclusion: 'success' },
            { name: 'Check packaging', conclusion: 'success' }
          ]
        })
      )
    );
    expect(page).not.toContain('Checks without test counts');
    expect(page).toContain('## Problems\n\n- lint: step "Run linter" ended with failure');
  });

  it('full mode: one block to paste that checks out the release commit, which holds the script', () => {
    const page = renderSummary(evaluate(evidence()));
    expect(page.slice(page.indexOf('## How to reproduce'))).toContain(
      `\`\`\`bash\ngit clone https://github.com/midnightntwrk/compact-js.git\ncd compact-js\ngit checkout ${'a'.repeat(40)}\nscripts/evidence/reproduce.sh 9.9.9\n\`\`\`\n`
    );
  });

  it('old run, outside the bundle with the tool commit: the block is pinned to the evidence scripts', () => {
    const tool = 'b'.repeat(40);
    const page = renderSummary(evaluate(evidence({ mode: 'old-run' })), { ...README, toolCommit: tool });
    const section = page.slice(page.indexOf('## How to reproduce'));
    expect(section).toContain(`git checkout ${tool}\nscripts/evidence/reproduce.sh 9.9.9\n`);
    expect(section).toContain(
      `The commit checked out above is where the reproduce script lives; the script then checks out the release commit \`${'a'.repeat(40)}\` from the bundle`
    );
  });

  it('old run without a usable tool commit, or inside the bundle: no block that cannot work', () => {
    const result = evaluate(evidence({ mode: 'old-run' }));
    const section = (page: string) => page.slice(page.indexOf('## How to reproduce'));
    const local = section(renderSummary(result, README));
    expect(local).toContain('The pinned command is added when CI builds the evidence');
    expect(local).not.toContain('```');
    expect(section(renderSummary(result, { ...README, toolCommit: 'not-a-commit' }))).not.toContain('```');
    const inside = section(renderSummary(result));
    expect(inside).toContain('The pinned command is on the Release page and in the README.');
    expect(inside).not.toContain('git checkout');
  });

  it('never tells a reader to check out main', () => {
    for (const mode of ['full', 'old-run'] as const) {
      const result = evaluate(evidence({ mode }));
      for (const options of [
        {},
        README,
        { ...README, page: true, readme: false },
        { ...README, toolCommit: 'c'.repeat(40) }
      ]) {
        expect(renderSummary(result, options)).not.toMatch(/git checkout main\b/);
      }
    }
  });
});

describe('renderSummary outside the bundle (README and release page)', () => {
  it('starts with the generated marker, links the bundle with its sha256, and names the files in it', () => {
    const page = renderSummary(evaluate(evidence()), README);
    expect(page.split('\n')[0]).toBe(README_MARKER);
    expect(page).toContain(
      `Everything this page reports is in the evidence bundle [\`test-evidence-v9.9.9.tar.gz\`](${README.bundleUrl}), sha256 \`${'c'.repeat(64)}\`, attached to the three Releases.`
    );
    expect(page).toContain('`ci/jobs.json`');
    expect(page).not.toContain('](ci/');
  });

  it('says who built the evidence; the page inside the bundle never does', () => {
    const result = evaluate(evidence());
    expect(renderSummary(result, { ...README, builtBy: 'the Test evidence job of [CD run 1](u)' })).toContain(
      '| Evidence built by | the Test evidence job of [CD run 1](u) |'
    );
    expect(renderSummary(result, { ...README, page: true, readme: false })).toContain(
      '| Evidence built by | built on a local machine, not in CI |'
    );
    expect(renderSummary(result)).not.toContain('Evidence built by');
  });

  it('refuses to write a README or release page without the bundle URL and sha256', () => {
    expect(() => renderSummary(evaluate(evidence()), { readme: true })).toThrow(
      'a README or release page needs --bundle-url, --bundle-sha256 and --content-sha256'
    );
  });
});
