#!/usr/bin/env node
// Checks a CI run's own test results, right after the tests, in two strengths.
//
//   --mode pr       every run that does not publish (pull requests, pushes, the nightly run).
//                   Strict about the result files, so a broken reporter or an outdated list of
//                   test groups shows up in the pull request that caused it, not at release time:
//                   every group in scripts/evidence/groups.mjs needs a readable result file with
//                   at least one test and no failure, and a result file the list does not name is
//                   an error. No turbo cache rule: these runs may replay cached results.
//   --mode release  a run that will publish (ci-base.yaml, force-tests). It blocks only when a
//                   group really did not run, or something failed: a group whose result file is
//                   missing or unreadable passes with a warning when the test output shows it ran
//                   with totals and no failure (the evidence then counts it from the log). A turbo
//                   test task replayed from the cache blocks.
//
// The rules are the evidence rules themselves: summarize.mjs's evaluateGroups and checkTestTasks
// over groups.mjs.
//
// Usage: node scripts/evidence/check-results.mjs --mode <pr|release> --root <checkout> [--log <test output>]

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { EXPECTED_GROUPS, PACKAGES } from './groups.mjs';
import { parseJobLog } from './job-log.mjs';
import { checkTestTasks, evaluateGroups } from './summarize.mjs';

export const UPDATE_HINT =
  '. If a test group was added, renamed or removed, update EXPECTED_GROUPS in scripts/evidence/groups.mjs to match';

/** Every JUnit file the test run left in the checkout, by repository path. */
export const findResultFiles = (root) =>
  ['reports', ...PACKAGES.map((pkg) => `${pkg}/reports`)].flatMap((dir) =>
    existsSync(path.join(root, dir))
      ? readdirSync(path.join(root, dir), { recursive: true })
          .map((entry) => `${dir}/${String(entry).split(path.sep).join('/')}`)
          .filter((file) => file.endsWith('.xml'))
      : []
  );

/**
 * @param {{ mode: 'pr' | 'release', root: string, log?: string }} input
 * @returns {{ problems: string[], warnings: string[], lines: string[] }}
 */
export const checkResults = ({ mode, root, log }) => {
  if (mode !== 'pr' && mode !== 'release') throw new Error(`--mode must be pr or release, not ${mode}`);
  const release = mode === 'release';
  if (release && (!log || !existsSync(log))) {
    return { problems: [`no test output at ${log ?? '(none given)'}`], warnings: [], lines: [] };
  }
  const parsed = parseJobLog(log && existsSync(log) ? readFileSync(log, 'utf8') : '');
  const evaluated = evaluateGroups({
    parsed,
    logFile: log ? path.basename(log) : 'test output',
    resultsDir: root,
    sourceDir: root,
    resultsLabel: '',
    fallbackToLog: release,
    requireLog: release,
    hint: UPDATE_HINT
  });
  const problems = [...evaluated.problems];
  const warnings = [...evaluated.notes];

  const expected = new Set(EXPECTED_GROUPS.map((g) => g.junit));
  for (const file of findResultFiles(root).filter((f) => !expected.has(f))) {
    const message = `${file} is a result file that scripts/evidence/groups.mjs does not list. If it belongs to a new test group (for example a new ledger era), add that group to EXPECTED_GROUPS`;
    (release ? warnings : problems).push(message);
  }

  const lines = evaluated.groups.map((g) =>
    g.counts
      ? `${g.id}: ${g.counts.total} tests, ${g.counts.failed + g.counts.error} failed, ${g.counts.skipped} skipped (from ${g.from === 'file' ? 'its result file' : 'the test output'})`
      : `${g.id}: no result`
  );
  if (release) {
    const tasks = checkTestTasks(parsed);
    problems.push(...tasks.problems);
    lines.push(...tasks.testTasks.map((t) => `${t.task}: turbo cache ${t.cache ?? 'unknown'}`));
  }
  return { problems, warnings, lines };
};

const main = () => {
  const { values } = parseArgs({
    options: { mode: { type: 'string' }, root: { type: 'string', default: '.' }, log: { type: 'string' } }
  });
  if (!values.mode) throw new Error('usage: check-results.mjs --mode <pr|release> --root <checkout> [--log <file>]');
  const { problems, warnings, lines } = checkResults(values);
  const name = values.mode === 'release' ? 'pre-publish check' : 'result check';
  for (const line of lines) console.log(line);
  for (const warning of warnings) console.log(`::warning::${name}: ${warning}`);
  for (const problem of problems) console.error(`::error::${name}: ${problem}`);
  if (values.mode === 'release') {
    console.log(
      problems.length === 0
        ? `Pre-publish check passed${warnings.length ? ` with ${warnings.length} warning(s)` : ''}: every test group ran, nothing failed, no test task was replayed from the turbo cache.`
        : `Pre-publish check failed with ${problems.length} problem(s): nothing will be published from this run.`
    );
  } else {
    console.log(
      problems.length === 0
        ? 'Result check passed: every test group in scripts/evidence/groups.mjs has a result file with tests and no failure.'
        : `Result check failed with ${problems.length} problem(s).`
    );
  }
  return problems.length === 0 ? 0 : 1;
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`::error::check-results: ${error.message}`);
    process.exitCode = 1;
  }
}
