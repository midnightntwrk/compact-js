// What a release's test evidence must contain. Every entry here must be present in the
// evidence, or the summary fails; none of them carries an expected test count, because the
// count changes with every test added and is read from the results instead.
//
// Adding a test group to CI means adding it here, in the same change.

import { readFileSync } from 'node:fs';
import path from 'node:path';

export const PACKAGES = ['compact-js', 'compact-js-node', 'compact-js-command'];

export const NPM_SCOPE = '@midnightntwrk';

/**
 * One entry per test run that produces counts.
 *
 * `junit` is the result file, relative to the repository root, as CI writes it and as the
 * results artifact keeps it. `log` says how to find the same run in the test job's log, which
 * is the only source for runs older than the results artifact.
 *
 * `when`, if set, limits the group to releases whose source has it: see `expectedGroups`.
 */
export const EXPECTED_GROUPS = [
  {
    id: 'compact-js/era-9/vitest',
    package: 'compact-js',
    era: '9',
    runner: 'vitest',
    junit: 'compact-js/reports/report/test-report.xml',
    log: { task: '@midnightntwrk/compact-js:test', kind: 'vitest', era: '9' }
  },
  {
    id: 'compact-js/era-9/tstyche',
    package: 'compact-js',
    era: '9',
    runner: 'tstyche',
    junit: 'compact-js/reports/report/test-report-types.xml',
    log: { task: '@midnightntwrk/compact-js:test', kind: 'tstyche' }
  },
  {
    id: 'compact-js/era-8/vitest',
    package: 'compact-js',
    era: '8',
    runner: 'vitest',
    junit: 'compact-js/reports/report/test-report-era8.xml',
    log: { task: '@midnightntwrk/compact-js:test', kind: 'vitest', era: '8' }
  },
  {
    id: 'compact-js/era-10/vitest',
    package: 'compact-js',
    era: '10',
    runner: 'vitest',
    junit: 'compact-js/reports/report/test-report-era10.xml',
    log: { task: '@midnightntwrk/compact-js:test', kind: 'vitest', era: '10' },
    // Releases made before the era 10 tests existed have no such script and no such group.
    when: { package: 'compact-js', script: 'test-ledger-era-10' }
  },
  {
    id: 'compact-js-node/era-9/vitest',
    package: 'compact-js-node',
    era: '9',
    runner: 'vitest',
    junit: 'compact-js-node/reports/report/test-report.xml',
    log: { task: '@midnightntwrk/compact-js-node:test', kind: 'vitest', era: '9' }
  },
  {
    id: 'compact-js-command/era-9/vitest',
    package: 'compact-js-command',
    era: '9',
    runner: 'vitest',
    junit: 'compact-js-command/reports/report/test-report.xml',
    log: { task: '@midnightntwrk/compact-js-command:test', kind: 'vitest', era: '9' }
  },
  {
    id: 'compact-js-command/era-8/vitest',
    package: 'compact-js-command',
    era: '8',
    runner: 'vitest',
    junit: 'compact-js-command/reports/report/test-report-era8.xml',
    log: { task: '@midnightntwrk/compact-js-command:test', kind: 'vitest', era: '8' }
  },
  {
    id: 'compact-js-command/era-10/vitest',
    package: 'compact-js-command',
    era: '10',
    runner: 'vitest',
    junit: 'compact-js-command/reports/report/test-report-era10.xml',
    log: { task: '@midnightntwrk/compact-js-command:test', kind: 'vitest', era: '10' },
    // Releases made before the CLI's era 10 tests existed have no such script and no such group.
    when: { package: 'compact-js-command', script: 'test-ledger-era-10' }
  },
  {
    id: 'repository/scripts/vitest',
    package: 'repository',
    era: '-',
    runner: 'vitest',
    label: '`test-scripts` (release scripts)',
    junit: 'reports/scripts/test-report.xml',
    log: { project: 'scripts', kind: 'vitest' }
  }
];

/**
 * The groups that a release's tests must show, given its source: `<sourceDir>/<pkg>/package.json`
 * at the tested commit (the checkout, or `source/` in an evidence bundle). A group with `when` is
 * expected only when that package's package.json has that script, so the evidence for a release
 * made before the group existed does not ask for it. A package.json that is missing or not
 * readable counts as having the script: a broken source fails the check, it does not drop a group.
 */
export const expectedGroups = (sourceDir) =>
  EXPECTED_GROUPS.filter((group) => {
    if (!group.when) return true;
    try {
      const manifest = JSON.parse(readFileSync(path.join(sourceDir, group.when.package, 'package.json'), 'utf8'));
      return typeof manifest.scripts?.[group.when.script] === 'string';
    } catch {
      return true;
    }
  });

/** Checks that pass or fail without test counts, read from the test job's steps. */
export const EXPECTED_CHECKS = [
  { id: 'lint', label: '`yarn lint` (ESLint)', step: 'Run linter' },
  {
    id: 'test-typecheck',
    label: '`test-typecheck` (`tsc -b tsconfig.test.json`, run inside `yarn test` by `run-all.mjs`)',
    step: 'Run tests'
  },
  { id: 'check-packaging', label: '`yarn package && yarn check-packaging`', step: 'Check packaging' }
];

/** Turbo tasks whose output is test results: a cache hit would replay an older run's results. */
export const TEST_TASK = /^@midnightntwrk\/[\w-]+:test(-ledger-era-\d+)?$/;

export const TEST_JOB_NAME = 'Build, Lint and Test / Build, Lint and Test';
export const PUBLISH_JOB_NAME = 'Publish';

/** Name of the workflow artifact the test job uploads its result files in (full mode). */
export const RESULTS_ARTIFACT = 'Test results compact-js';
export const PACKAGES_ARTIFACT = 'Packages compact-js';
export const COVERAGE_ARTIFACT = 'Coverage Report compact-js';
