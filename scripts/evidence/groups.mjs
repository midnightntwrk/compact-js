// What a release's test evidence must contain. Every entry here must be present in the
// evidence, or the summary fails; none of them carries an expected test count, because the
// count changes with every test added and is read from the results instead.
//
// Adding a test group to CI means adding it here, in the same change.

export const PACKAGES = ['compact-js', 'compact-js-node', 'compact-js-command'];

export const NPM_SCOPE = '@midnightntwrk';

/**
 * One entry per test run that produces counts.
 *
 * `junit` is the result file, relative to the repository root, as CI writes it and as the
 * results artifact keeps it. `log` says how to find the same run in the test job's log, which
 * is the only source for runs older than the results artifact.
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
    id: 'repository/scripts/vitest',
    package: 'repository',
    era: '-',
    runner: 'vitest',
    label: '`test-scripts` (release scripts)',
    junit: 'reports/scripts/test-report.xml',
    log: { project: 'scripts', kind: 'vitest' }
  }
];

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
