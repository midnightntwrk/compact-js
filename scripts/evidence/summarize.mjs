#!/usr/bin/env node
// Checks a collected evidence directory and writes its summary page. Everything on the page is
// read from the collected files; nothing is typed in by hand.
//
// Writes into the evidence directory:
//   SUMMARY.md    the page a QA reader signs off
//   summary.json  the same facts, machine-readable
//   tests.tsv     every test case as package, era, runner, suite, name, status — a multiset: a
//                 test name that appears twice (an `it.each` with equal rows) appears twice
//
// Exits 1 when any check fails, after writing all three, so the page shows why.
//
// Usage: node scripts/evidence/summarize.mjs --dir <evidence dir>
//        node scripts/evidence/summarize.mjs --dir <evidence dir> (--page | --readme) \
//          --bundle-url <url> --bundle-sha256 <hex> --content-sha256 <hex> [--built-by <markdown>] \
//          [--tool-commit <sha>] --out <file>
//
// The SUMMARY.md inside the bundle never says where or by whom the bundle was built, so the same
// run always gives the same bundle content (the same content sha256, see pack.mjs). `--page`
// writes the copy attached to the Releases and `--readme` the copy kept under
// qa/tests/evidence/<version>/ (with the QA sign-off line); both link the bundle with its two
// digests and say who built it ("built on a local machine, not in CI" when --built-by is not
// given). They name the files inside the bundle rather than link them.

import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { EXPECTED_CHECKS, expectedGroups, NPM_SCOPE, PACKAGES, TEST_TASK } from './groups.mjs';
import { findGroupRun, parseJobLog } from './job-log.mjs';
import { countCases, parseJunit } from './junit.mjs';
import { scanDirectory } from './tokens.mjs';

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const sha512Integrity = (file) => `sha512-${createHash('sha512').update(readFileSync(file)).digest('base64')}`;

/** The SLSA provenance statement inside npm's attestations response. */
export const readProvenance = (attestations) => {
  const entry = attestations?.attestations?.find((a) => /slsa\.dev\/provenance/.test(a.predicateType ?? ''));
  if (!entry) return undefined;
  const statement = JSON.parse(Buffer.from(entry.bundle.dsseEnvelope.payload, 'base64').toString('utf8'));
  const invocationId = statement.predicate?.runDetails?.metadata?.invocationId ?? '';
  const [, runId, attempt] = invocationId.match(/\/actions\/runs\/(\d+)\/attempts\/(\d+)/) ?? [];
  const workflow = statement.predicate?.buildDefinition?.externalParameters?.workflow ?? {};
  return {
    invocationId,
    runId: runId && Number(runId),
    attempt: attempt && Number(attempt),
    commit: statement.predicate?.buildDefinition?.resolvedDependencies?.[0]?.digest?.gitCommit,
    workflowPath: workflow.path,
    repository: workflow.repository
  };
};

/** Every turbo test task must have executed (or been forced), never replayed a cached result. */
export const checkTestTasks = (parsed) => {
  const problems = [];
  const testTasks = parsed.tasks.filter((t) => TEST_TASK.test(t.task));
  if (testTasks.length === 0) problems.push('test job log: no turbo test task found');
  for (const t of testTasks) {
    if (t.cache === 'hit')
      problems.push(`${t.task}: turbo replayed a cached result (log line ${t.line}), so the tests did not run`);
    if (t.cache === undefined) problems.push(`${t.task}: the log does not say whether turbo executed it`);
  }
  return { testTasks, problems };
};

/**
 * Counts every expected test group, each from its own source: its result file when there is a
 * readable one, otherwise — where allowed — the test output (log), and checks the two agree.
 *
 * Shared by `summarize.mjs` and `verify.mjs` (over a bundle or a re-run) and by
 * `check-results.mjs` (the CI gate over a run's own files).
 *
 * @param {{
 *   parsed: object,              the log, read by parseJobLog
 *   logFile: string,             its name, for messages and links
 *   resultsDir: string,          where the result files are, at their repository paths
 *   sourceDir: string,           the tested source's `<pkg>/package.json` files (see expectedGroups)
 *   resultsLabel?: string,       how messages name that folder ('results' in a bundle, '' for a checkout)
 *   fallbackToLog?: boolean,     a missing or unreadable result file is counted from the log, with a note
 *   requireLog?: boolean,        a result file must agree with the log (false where the log may be a
 *                                cache replay, as in pull-request runs)
 *   noteFallback?: boolean,      write a note for each group counted from the log
 *   hint?: string                appended to a missing-file problem
 * }} input
 * @returns {{ groups: object[], cases: object[], problems: string[], notes: string[] }}
 */
export const evaluateGroups = ({
  parsed,
  logFile,
  resultsDir,
  sourceDir,
  resultsLabel = 'results',
  fallbackToLog = true,
  requireLog = true,
  noteFallback = true,
  hint = ''
}) => {
  const problems = [];
  const notes = [];
  const logRef = (line) => ({ file: logFile, line });
  const cases = [];
  const groups = expectedGroups(sourceDir).map((group) => {
    const resultFile = resultsLabel ? `${resultsLabel}/${group.junit}` : group.junit;
    const entry = { ...group, problems: [] };
    const fail = (message) => {
      entry.problems.push(message);
      problems.push(`${group.id}: ${message}`);
    };
    const { run, problem: logProblem } = findGroupRun(parsed, group);
    const logCounts =
      run?.total !== undefined
        ? {
            total: run.total,
            passed: run.counts.passed,
            failed: run.counts.failed,
            error: 0,
            skipped: run.counts.skipped + run.counts.todo,
            source: logRef(run.totalLine)
          }
        : undefined;

    // 1. The result file, when it is there and readable.
    const resultPath = path.join(resultsDir, group.junit);
    let groupCases;
    let fileProblem;
    if (!existsSync(resultPath)) {
      fileProblem = `no result file ${resultFile}`;
    } else {
      try {
        groupCases = parseJunit(readFileSync(resultPath, 'utf8'));
      } catch (error) {
        fileProblem = `${resultFile} is not readable JUnit (${error.message})`;
      }
    }

    if (groupCases) {
      entry.counts = { ...countCases(groupCases), source: { file: resultFile } };
      entry.from = 'file';
      entry.skippedNames = groupCases.filter((c) => c.status === 'skipped').map((c) => `${c.suite} > ${c.name}`);
      for (const c of groupCases) cases.push({ group, ...c });
      if (requireLog) {
        if (!logCounts) {
          fail(`the log does not confirm this group ran: ${logProblem}`);
        } else {
          const file = entry.counts;
          const differs =
            file.total !== logCounts.total ||
            file.failed + file.error !== logCounts.failed ||
            file.skipped !== logCounts.skipped;
          if (differs) {
            fail(
              `${resultFile} has ${file.total} tests (${file.failed + file.error} failed, ${file.skipped} skipped) but log line ${logCounts.source.line} reports ${logCounts.total} (${logCounts.failed} failed, ${logCounts.skipped} skipped)`
            );
          }
        }
      }
    } else if (!fallbackToLog) {
      // 2a. Strict: the result file is required.
      fail(`${fileProblem}${hint}`);
    } else if (!logCounts) {
      // 2b. No result file and no run in the log: the group did not run, as far as anyone can tell.
      fail(`${fileProblem}, and the log does not show the group ran with totals: ${logProblem}`);
    } else {
      // 2c. Counted from the log, and said so.
      entry.counts = logCounts;
      entry.from = 'log';
      entry.fileProblem = fileProblem;
      if (noteFallback) {
        notes.push(
          `${group.id}: ${fileProblem} in this run, so this group is counted from the test output (${logFile} line ${logCounts.source.line}: ${logCounts.total} tests, ${logCounts.failed} failed)`
        );
      }
    }

    if (entry.counts) {
      if (entry.counts.total === 0) fail('no test ran');
      if (entry.counts.failed + entry.counts.error > 0) {
        fail(`${entry.counts.failed} failed and ${entry.counts.error} errored test(s)`);
      }
    }
    return entry;
  });

  return { groups, cases, problems, notes };
};

/**
 * Runs every check over an evidence directory.
 * @param {string} dir
 */
export const evaluate = (dir) => {
  const problems = [];
  const manifest = readJson(path.join(dir, 'manifest.json'));
  const { mode, version, repo } = manifest;
  // A sample is built from a local run to show the page; nothing was published, so the npm and
  // provenance checks do not apply and the page says so.
  const sample = manifest.sample === true;
  if (!['full', 'old-run'].includes(mode)) problems.push(`manifest.json: unknown mode "${mode}"`);
  const logFile = path.join(dir, manifest.log.file);
  const parsed = parseJobLog(readFileSync(logFile, 'utf8'));

  // 1. Test groups.
  // Each group from its own source: a run older than the results artifact has none, and a
  // release whose result file went missing is counted from the log, with a note.
  const evaluated = evaluateGroups({
    parsed,
    logFile: manifest.log.file,
    resultsDir: path.join(dir, 'results'),
    sourceDir: path.join(dir, 'source'),
    noteFallback: mode === 'full'
  });
  const { groups, cases, notes } = evaluated;
  problems.push(...evaluated.problems);

  // 2. Turbo must have executed every test task, not replayed a cached result.
  const { testTasks, problems: taskProblems } = checkTestTasks(parsed);
  problems.push(...taskProblems);

  // 3. Checks without counts, and the job itself.
  const testJob = manifest.testJob;
  if (testJob.conclusion !== 'success') problems.push(`test job: ended with ${testJob.conclusion}`);
  const checks = EXPECTED_CHECKS.map((check) => {
    const step = testJob.steps.find((s) => s.name === check.step);
    if (!step) problems.push(`${check.id}: the test job has no step "${check.step}"`);
    else if (step.conclusion !== 'success')
      problems.push(`${check.id}: step "${check.step}" ended with ${step.conclusion}`);
    return { ...check, conclusion: step?.conclusion ?? 'missing' };
  });

  // 4. Packages: tarball = npm, provenance = this run, manifest version = this version.
  const packages = PACKAGES.map((pkg) => {
    const name = `${NPM_SCOPE}/${pkg}`;
    const tarball = `packages/${NPM_SCOPE.slice(1)}-${pkg}-${version}.tgz`;
    const entry = {
      pkg,
      name,
      tarball,
      problems: [],
      coverage: parsed.coverage[`${NPM_SCOPE}/${pkg}:test`],
      testTask: testTasks.find((t) => t.task === `${NPM_SCOPE}/${pkg}:test`)
    };
    const fail = (message) => {
      entry.problems.push(message);
      problems.push(`${pkg}: ${message}`);
    };

    const source = readJson(path.join(dir, 'source', pkg, 'package.json'));
    if (source.version !== version) fail(`package.json at the commit says ${source.version}, not ${version}`);
    const deps = { ...source.dependencies, ...source.peerDependencies, ...source.devDependencies };
    entry.siblings = PACKAGES.filter((other) => other !== pkg && `${NPM_SCOPE}/${other}` in deps);

    if (sample) {
      entry.notChecked = true;
      return entry;
    }

    if (!existsSync(path.join(dir, tarball))) fail(`no tarball ${tarball}`);
    else entry.integrity = sha512Integrity(path.join(dir, tarball));

    const npmFile = `npm/${pkg}.json`;
    const listing = manifest.npm?.[pkg];
    if (!listing?.listed || !existsSync(path.join(dir, npmFile))) {
      fail(
        `npm does not list ${name}@${version}${listing ? ` (checked ${listing.attempts} times over ${listing.waitedSeconds} s)` : ''}`
      );
    } else {
      entry.npmFile = npmFile;
      entry.npmIntegrity = readJson(path.join(dir, npmFile)).dist?.integrity;
      entry.integrityMatches = entry.integrity !== undefined && entry.integrity === entry.npmIntegrity;
      if (!entry.integrityMatches)
        fail(
          `tarball sha512 ${entry.integrity ?? '(none)'} differs from npm dist.integrity ${entry.npmIntegrity ?? '(none)'}`
        );

      const attestationsFile = `npm/${pkg}.attestations.json`;
      const provenance = existsSync(path.join(dir, attestationsFile))
        ? readProvenance(readJson(path.join(dir, attestationsFile)))
        : undefined;
      entry.provenanceFile = attestationsFile;
      entry.provenance = provenance;
      if (!provenance) fail('npm has no provenance attestation for this version');
      else {
        if (provenance.runId !== manifest.runId)
          fail(`provenance names run ${provenance.runId}, not run ${manifest.runId}`);
        if (provenance.commit !== manifest.run.headSha)
          fail(`provenance names commit ${provenance.commit}, not ${manifest.run.headSha}`);
        if (provenance.workflowPath !== manifest.run.workflowPath) {
          fail(`provenance names workflow ${provenance.workflowPath}, not ${manifest.run.workflowPath}`);
        }
        if (provenance.repository !== `https://github.com/${repo}`)
          fail(`provenance names repository ${provenance.repository}`);
      }
    }
    return entry;
  });

  // 5. Environment.
  const env = parsed.env;
  // A local sample has no runner header and keeps no coverage zip; a CI run must have both.
  for (const key of sample ? [] : ['runnerImage', 'runnerImageVersion', 'node', 'yarn']) {
    if (!env[key]) problems.push(`test job log: no ${key} line`);
  }
  const compactc = (manifest.tools?.compactc ?? []).map((tool) => {
    if (!tool.file) {
      problems.push(`compactc ${tool.version}: the test job log does not show which release it came from`);
      return tool;
    }
    const release = readJson(path.join(dir, tool.file));
    const asset = release.assets.find((a) => /_x86_64-unknown-linux[^/]*\.zip$/.test(a.name));
    if (!asset?.digest)
      problems.push(`compactc ${tool.version}: no digest for the linux x86_64 archive in ${tool.file}`);
    return { ...tool, asset: asset?.name, digest: asset?.digest, releaseUrl: release.html_url };
  });
  if (compactc.length === 0) problems.push('test job log: no compactc download found');

  // 6. Nothing that looks like a credential may be published.
  problems.push(...scanDirectory(dir).map((p) => `token scan: ${p}`));

  const totals = groups.reduce(
    (sum, g) => {
      if (!g.counts) return sum;
      for (const key of ['total', 'passed', 'failed', 'error', 'skipped']) sum[key] += g.counts[key];
      return sum;
    },
    { total: 0, passed: 0, failed: 0, error: 0, skipped: 0 }
  );

  const coverageDir = path.join(dir, 'coverage');
  const coverageFiles = existsSync(coverageDir)
    ? readdirSync(coverageDir)
        .sort()
        .map((f) => `coverage/${f}`)
    : [];
  if (coverageFiles.length === 0 && !sample) problems.push('no coverage report in coverage/');

  return {
    manifest,
    sample,
    groups,
    checks,
    packages,
    env,
    compactc,
    testTasks,
    cases,
    notes,
    totals,
    coverageFiles,
    problems
  };
};

/** Sorted multiset of test cases: one line per case, duplicates kept. */
export const renderTestsTsv = (result) =>
  `${['package', 'era', 'runner', 'suite', 'name', 'status'].join('\t')}\n${result.cases
    .map((c) => [c.group.package, c.group.era, c.group.runner, c.suite, c.name, c.status].join('\t'))
    .sort()
    .join('\n')}${result.cases.length ? '\n' : ''}`;

const formatUtc = (iso) => `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;

const duration = (from, to) => {
  const seconds = Math.round((Date.parse(to) - Date.parse(from)) / 1000);
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
};

/** First line of a README this script wrote; the sign-off check and the release linking look for it. */
export const README_MARKER = '<!-- generated by scripts/evidence/summarize.mjs: edit only the QA sign-off line -->';
export const SIGNOFF_PREFIX = '**QA sign-off:** ';
export const LOCAL_BUILD = 'built on a local machine, not in CI';

/** The release asset names without extension; a sample says so in its file name too. */
export const assetBase = (manifest) => `test-evidence-${manifest.sample ? 'SAMPLE-' : ''}v${manifest.version}`;

/**
 * One row per package and ledger era: compact-js era 9 adds its type tests to its unit tests.
 * The groups stay separate everywhere else — collected, checked and verified one by one.
 */
export const tableRows = (groups) => {
  const rows = [];
  for (const group of groups) {
    const key = `${group.package}|${group.era}`;
    let row = rows.find((r) => r.key === key);
    if (!row) {
      row = { key, package: group.package, era: group.era, label: group.label, groups: [] };
      rows.push(row);
    }
    row.groups.push(group);
  }
  for (const row of rows) {
    row.counts = row.groups.every((g) => g.counts)
      ? row.groups.reduce(
          (sum, g) => {
            for (const k of ['total', 'passed', 'failed', 'error', 'skipped']) sum[k] += g.counts[k];
            return sum;
          },
          { total: 0, passed: 0, failed: 0, error: 0, skipped: 0 }
        )
      : undefined;
  }
  return rows;
};

/**
 * @param {ReturnType<typeof evaluate>} result
 * @param {{ readme?: boolean, page?: boolean, bundleUrl?: string, bundleSha256?: string, contentSha256?: string, builtBy?: string, toolCommit?: string }} options
 *   With neither readme nor page: the SUMMARY.md inside the bundle, which never names where or by
 *   whom the bundle was built, so the same run always gives the same bundle content. `page` is the copy
 *   attached to the Releases, `readme` the copy for qa/tests/evidence/<version>/ with the sign-off
 *   line; both link the bundle and say who built it.
 */
export const renderSummary = (
  result,
  { readme = false, page = false, bundleUrl, bundleSha256, contentSha256, builtBy, toolCommit } = {}
) => {
  const outside = readme || page;
  const hex = (value) => /^[0-9a-f]{64}$/.test(value ?? '');
  if (outside && (!bundleUrl || !hex(bundleSha256) || !hex(contentSha256))) {
    throw new Error('a README or release page needs --bundle-url, --bundle-sha256 and --content-sha256');
  }
  const { manifest, sample, groups, packages, env, compactc, totals, problems, notes = [] } = result;
  const { version, repo, runId } = manifest;
  // Inside the bundle, files are linked; outside it they are named, since they live in the bundle.
  const target = (text, file) => (outside ? `\`${file}\`` : `[${text}](${file})`);
  const link = (text, source) =>
    source?.line ? `${target(text, source.file)} (line ${source.line})` : target(text, source.file);
  const logLink = (text, line) => link(text, { file: manifest.log.file, line });
  const sha = manifest.run.headSha;
  const testJob = manifest.testJob;
  const publishAttempt = packages.find((p) => p.provenance?.attempt)?.provenance.attempt;
  const fromLog = groups.filter((g) => g.from === 'log');
  const bundle = `${assetBase(manifest)}.tar.gz`;
  const rows = tableRows(groups);
  const row = (cells) => `| ${cells.join(' | ')} |`;
  const yes = (ok) => (ok ? '✓' : '✗');
  const countCells = (c) => (c ? [c.passed, c.failed + c.error, c.skipped, c.total] : ['—', '—', '—', '**missing**']);
  const rowName = (r) => (r.package === 'repository' ? r.label : `\`${r.package}\``);

  const lines = [];
  if (readme) lines.push(README_MARKER, '');
  lines.push(
    `# ${sample ? 'SAMPLE, not a release - ' : ''}compact-js Test Execution and Report Summary - ${version}`,
    ''
  );
  if (sample) {
    lines.push(
      `**SAMPLE, not a release**${manifest.sampleNote ? ` (${manifest.sampleNote})` : ''}. Nothing was published, so there is no npm or provenance check.`,
      ''
    );
  }
  lines.push(
    // Deliberately not ✅/❌: those belong to the QA sign-off line, which this is not.
    `**Automated checks: ${problems.length === 0 ? 'all passed' : `${problems.length} problem(s), listed below`}** · ` +
      `compact-js ${version} · commit \`${sha.slice(0, 8)}\` · ` +
      (sample
        ? `local run · `
        : `CD [run ${runId}](${manifest.run.url}) (tests: attempt ${testJob.runAttempt}, publish: attempt ${publishAttempt ?? 'unknown'}) · `) +
      `${formatUtc(testJob.completedAt)} · **${totals.passed} passed, ${totals.failed + totals.error} failed, ${totals.skipped} skipped**`,
    ''
  );
  if (readme) {
    lines.push(
      `${SIGNOFF_PREFIX}⏳ Awaiting QA`,
      '',
      '*QA: replace the line above with `**QA sign-off:** ✅ Approved` or `**QA sign-off:** ❌ Not approved — <reason>`. Files named on this page are inside the evidence bundle.*',
      ''
    );
  }
  const fromFile = groups.filter((g) => g.from === 'file');
  lines.push(
    fromLog.length === 0
      ? '**Input: full.** Every test group has a result file in the evidence bundle.'
      : manifest.mode === 'old-run'
        ? `**Input: old run.** This run did not keep result files: it was made before CD saved them. ${fromLog.length === groups.length ? 'Every test group is' : `${fromLog.length} of the ${groups.length} test groups are`} counted from the test job's log, so test names are not available.`
        : `**Input: mixed.** ${fromFile.length} of the ${groups.length} test groups come from result files and ${fromLog.length} from the test job's log, because ${fromLog.length === 1 ? 'its result file was' : 'their result files were'} missing in this run (see Notes).`,
    ''
  );

  if (problems.length > 0) {
    lines.push('## Problems', '', ...problems.map((p) => `- ${p}`), '');
  }
  if (notes.length > 0) {
    lines.push('## Notes', '', ...notes.map((n) => `- ${n}`), '');
  }

  lines.push('## Overview', '', row(['Field', 'Value']), row(['---', '---']));
  lines.push(row(['Version', `${version} (${packages.map((p) => `\`${p.name}\``).join(', ')})`]));
  lines.push(row(['Source', `commit [\`${sha}\`](https://github.com/${repo}/commit/${sha})`]));
  const times = `${formatUtc(testJob.startedAt)} → ${formatUtc(testJob.completedAt)} (${duration(testJob.startedAt, testJob.completedAt)} wall clock)`;
  if (sample) {
    lines.push(row(['Build run', 'a local run, not a CD run']));
  } else {
    lines.push(
      row([
        'Build run',
        `CD [run ${runId}](${manifest.run.url}), event \`${manifest.run.event}\`, workflow \`${manifest.run.workflowPath}\` (${link('run.json', { file: 'ci/run.json' })})`
      ])
    );
  }
  if (outside) lines.push(row(['Evidence built by', builtBy || LOCAL_BUILD]));
  if (sample) {
    lines.push(row(['Test job', `${testJob.name}, ${times}`]));
    lines.push(
      row([
        'Test job log',
        `${link('test-job.raw.log', { file: manifest.log.file })}, the local run's output; sha256 \`${manifest.log.sha256}\``
      ])
    );
  } else {
    lines.push(
      row([
        'Test job',
        `[${testJob.name}](${testJob.url}), attempt ${testJob.runAttempt}, ${times} (${link('jobs.json', { file: 'ci/jobs.json' })})`
      ])
    );
    lines.push(
      row([
        'Test job log',
        `${link('test-job.raw.log', { file: manifest.log.file })}, as \`${manifest.log.source}\` returns it; sha256 \`${manifest.log.sha256}\`. GitHub's \`***\` masks are its only redaction.`
      ])
    );
  }
  lines.push('');

  lines.push('## Test Execution Summary', '');
  lines.push(row(['Package', 'Ledger era', 'Passed', 'Failed', 'Skipped', 'Total']));
  lines.push(row(['---', ':---:', '---:', '---:', '---:', '---:']));
  for (const r of rows) lines.push(row([rowName(r), r.era, ...countCells(r.counts)]));
  lines.push(
    row([
      '**Total**',
      '',
      `**${totals.passed}**`,
      `**${totals.failed + totals.error}**`,
      `**${totals.skipped}**`,
      `**${totals.total}**`
    ])
  );
  lines.push('');

  // Said once, here: where the numbers above can be checked.
  lines.push('### Where the results are', '');
  lines.push(
    outside
      ? `Everything this page reports is in the evidence bundle [\`${bundle}\`](${bundleUrl}), sha256 \`${bundleSha256}\`, attached to the three Releases. Its content sha256 (the sha256 of the uncompressed archive) is \`${contentSha256}\`: that one is the same wherever the bundle is built from the same run, while the compressed file can differ with the compressor's version.`
      : `Everything this page reports is in the evidence bundle \`${bundle}\`, the archive this page is in. Its sha256 and content sha256 are on the Release page and in the README.`,
    '',
    `1. Download \`${bundle}\` from the Release.`,
    `2. Check it: \`sha256sum ${bundle}\` must print the sha256 ${outside ? 'above' : 'given on the Release page'}, and \`gzip -dc ${bundle} | sha256sum\` the content sha256.`,
    `3. Unpack it and check every file in it: \`mkdir evidence && tar -xzf ${bundle} -C evidence && cd evidence && sha256sum -c SHA256SUMS\`.`,
    ''
  );
  const kind = (g, r) => (r.groups.length > 1 ? ` (${g.runner === 'tstyche' ? 'type tests' : 'unit tests'})` : '');
  const where = (g, r) => {
    if (!g.counts) return `**missing**${kind(g, r)}`;
    if (g.from === 'log') {
      const missing = manifest.mode === 'full' ? ' (result file missing in this run)' : '';
      return `${fromFile.length > 0 ? `\`${manifest.log.file}\` ` : ''}line ${g.counts.source.line}${kind(g, r)}${missing}`;
    }
    return `\`${g.counts.source.file}\`${kind(g, r)}`;
  };
  lines.push(
    fromLog.length === 0
      ? 'In the bundle, each row of the table comes from:'
      : manifest.mode === 'old-run'
        ? `This run kept no result files, so ${fromLog.length === groups.length ? 'every row is' : 'some rows are'} counted from the test job's log, \`${manifest.log.file}\` in the bundle (*counts from log*):`
        : `In the bundle, each row comes from a result file, or, where that file was missing in this run, from the test job's log, \`${manifest.log.file}\` (*counts from log*):`,
    ''
  );
  for (const r of rows) {
    const era = r.era === '-' ? '' : `, era ${r.era}`;
    lines.push(`- ${rowName(r)}${era}: ${r.groups.map((g) => where(g, r)).join(' and ')}`);
  }
  lines.push('');

  lines.push('## Environment', '', row(['Item', 'Value', 'Source']), row(['---', '---', '---']));
  const envRow = (label, key) =>
    env[key] && lines.push(row([label, `\`${env[key].value}\``, logLink('log', env[key].line)]));
  envRow('Runner image', 'runnerImage');
  envRow('Runner image version', 'runnerImageVersion');
  envRow('Node.js', 'node');
  envRow('npm', 'npm');
  envRow('Yarn', 'yarn');
  lines.push(
    row(['Runner label', `\`${(testJob.labels ?? []).join(', ')}\``, link('jobs.json', { file: 'ci/jobs.json' })])
  );
  for (const tool of compactc) {
    lines.push(
      row([
        `compactc ${tool.version}`,
        `\`${tool.asset ?? 'no linux x86_64 archive'}\` from [${tool.repo} ${tool.tag}](${tool.releaseUrl}), \`${tool.digest ?? 'no digest'}\`${tool.reused ? ' (downloaded earlier in the job; the tests reused it)' : ''}`,
        `${logLink('log', tool.line)}${tool.file ? `, ${link(path.basename(tool.file), { file: tool.file })}` : ''}`
      ])
    );
  }
  lines.push('');

  lines.push('## What is not tested', '');
  lines.push(
    '- **No deployed network.** compact-js is a library; these are unit, type and integration tests run in CI. Nothing here runs against devnet, testnet or mainnet.',
    '- **Inputs are not fixed.** Some tests use random ledger sample values (for example `sampleSigningKey`, `sampleContractAddress`), so their inputs differ between runs.'
  );
  const skipped = groups.flatMap((g) => (g.skippedNames ?? []).map((n) => `\`${g.id}\`: ${n}`));
  const skippedFromLog = groups.filter((g) => g.from === 'log' && g.counts.skipped > 0);
  if (skipped.length === 0 && skippedFromLog.length === 0) lines.push('- **Skipped tests:** none.');
  else {
    lines.push('- **Skipped tests:**', ...skipped.map((s) => `  - ${s}`));
    for (const g of skippedFromLog)
      lines.push(`  - \`${g.id}\`: ${g.counts.skipped} skipped, names not available (counts from log)`);
  }
  lines.push('');

  for (const p of packages) {
    lines.push(`## ${p.pkg}`, '');
    lines.push(
      row(['Ledger era', 'Passed', 'Failed', 'Skipped', 'Total']),
      row([':---:', '---:', '---:', '---:', '---:'])
    );
    for (const r of rows.filter((x) => x.package === p.pkg)) lines.push(row([r.era, ...countCells(r.counts)]));
    lines.push('');
    if (p.notChecked) {
      lines.push('- **Tarball = npm, provenance = this run:** not checked (sample: nothing was published)');
    } else {
      const npmLink = p.npmFile ? ` (${link(path.basename(p.npmFile), { file: p.npmFile })})` : '';
      const tarLink = target(`\`${path.basename(p.tarball)}\``, p.tarball);
      lines.push(
        p.integrityMatches
          ? `- **Tarball = npm:** ✓ ${tarLink} sha512 \`${p.integrity}\`, equal to npm \`dist.integrity\`${npmLink}`
          : `- **Tarball = npm:** ✗ ${tarLink} sha512 \`${p.integrity ?? 'none'}\`, but npm \`dist.integrity\` is \`${p.npmIntegrity ?? 'none'}\`${npmLink}`
      );
      lines.push(
        `- **npm provenance = this run:** ${yes(p.provenance && !p.problems.some((x) => x.startsWith('provenance')))} ${p.provenance ? `\`${p.provenance.invocationId}\`, commit \`${p.provenance.commit}\` (${link(path.basename(p.provenanceFile), { file: p.provenanceFile })})` : 'none'}`
      );
    }
    if (p.testTask)
      lines.push(
        `- **Tests executed, not replayed from cache:** ${yes(p.testTask.cache === 'miss' || p.testTask.cache === 'bypass')} turbo says \`cache ${p.testTask.cache}\` (${logLink('log', p.testTask.line)})`
      );
    if (p.coverage)
      lines.push(`- **Line coverage (ledger 9 vitest):** ${p.coverage.lines}% (${logLink('log', p.coverage.line)})`);
    lines.push(
      `- **Depends on sibling packages (its tests run against them, built from the same commit):** ${p.siblings.length ? p.siblings.map((x) => `\`${x}\``).join(', ') : 'none'} (${link('package.json', { file: `source/${p.pkg}/package.json` })})`,
      ''
    );
  }

  lines.push('## Repository-level tests', '');
  for (const r of rows.filter((x) => x.package === 'repository')) {
    const c = r.counts;
    lines.push(
      c
        ? `- ${r.label}: ${c.passed} passed, ${c.failed + c.error} failed, ${c.skipped} skipped, ${c.total} total`
        : `- ${r.label}: **missing**`
    );
  }
  lines.push('');
  for (const file of result.coverageFiles) {
    lines.push(`Coverage report as CI built it (HTML, zipped): ${link(path.basename(file), { file })}.`, '');
  }

  // One block a reader pastes as it is, always at a pinned commit, never at `main`, which moves.
  // A full-mode release commit holds reproduce.sh itself. An old commit does not, so the block
  // checks out the commit of the evidence scripts that built the page (toolCommit), and the
  // script then checks out the release commit from the bundle. That commit depends on who built
  // the evidence, so only the pages outside the bundle carry it.
  const full = manifest.mode === 'full';
  const compared =
    fromLog.length === 0
      ? 'the same tests and statuses'
      : fromFile.length === 0
        ? 'the same counts per test group'
        : 'the same tests and statuses where there are result files, the same counts elsewhere';
  const checks = `${compared}${sample ? '' : ', and tarballs byte-identical to npm'}`;
  const block = (commit) => [
    '```bash',
    `git clone https://github.com/${repo}.git`,
    'cd compact-js',
    `git checkout ${commit}`,
    `scripts/evidence/reproduce.sh ${version}`,
    '```',
    ''
  ];
  lines.push('## How to reproduce', '');
  if (full) {
    lines.push(
      ...block(sha),
      `It runs the same tests as CI on the release commit in a pinned container and checks by itself that the results match this bundle: ${checks}. It needs Docker, git, curl and Node, and no token; if GitHub's limit for calls without one is reached, add \`--github-token-env GITHUB_TOKEN\`.`,
      ''
    );
  } else if (!outside) {
    lines.push(
      `The pinned command is on the Release page and in the README. It checks out the commit of the evidence scripts that built them; the script then checks out the release commit \`${sha}\` from the bundle and runs the tests there.`,
      ''
    );
  } else if (toolCommit && /^[0-9a-f]{40}$/.test(toolCommit)) {
    lines.push(
      ...block(toolCommit),
      `The commit checked out above is where the reproduce script lives; the script then checks out the release commit \`${sha}\` from the bundle, runs the same tests as CI there in a pinned container, and checks by itself that the results match this bundle: ${checks}. It needs Docker, git, curl and Node, and no token; if GitHub's limit for calls without one is reached, add \`--github-token-env GITHUB_TOKEN\`.`,
      ''
    );
  } else {
    lines.push(
      `The pinned command is added when CI builds the evidence: it checks out the commit of the evidence scripts that built the page, which a local build does not have on GitHub. The script then checks out the release commit \`${sha}\` from the bundle and runs the tests there.`,
      ''
    );
  }
  return lines.join('\n');
};

const main = () => {
  const { values } = parseArgs({
    options: {
      dir: { type: 'string' },
      readme: { type: 'boolean', default: false },
      page: { type: 'boolean', default: false },
      'bundle-url': { type: 'string' },
      'bundle-sha256': { type: 'string' },
      'content-sha256': { type: 'string' },
      'built-by': { type: 'string' },
      'tool-commit': { type: 'string' },
      out: { type: 'string' }
    }
  });
  if (!values.dir) throw new Error('missing --dir');
  const result = evaluate(values.dir);
  for (const problem of result.problems) console.error(`::error::${problem}`);
  if (values.readme || values.page) {
    if (!values.out) throw new Error('--readme and --page need --out');
    writeFileSync(
      values.out,
      renderSummary(result, {
        readme: values.readme,
        page: values.page,
        bundleUrl: values['bundle-url'],
        bundleSha256: values['bundle-sha256'],
        contentSha256: values['content-sha256'],
        builtBy: values['built-by'],
        toolCommit: values['tool-commit']
      })
    );
    return result.problems.length > 0 ? 1 : 0;
  }
  writeFileSync(path.join(values.dir, 'SUMMARY.md'), renderSummary(result));
  writeFileSync(path.join(values.dir, 'tests.tsv'), renderTestsTsv(result));
  writeFileSync(
    path.join(values.dir, 'summary.json'),
    `${JSON.stringify(
      {
        version: result.manifest.version,
        mode: result.manifest.mode,
        runId: result.manifest.runId,
        commit: result.manifest.run.headSha,
        totals: result.totals,
        groups: result.groups.map(({ id, package: pkg, era, runner, from, counts, problems }) => ({
          id,
          package: pkg,
          era,
          runner,
          from: from ?? null,
          counts: counts ?? null,
          problems
        })),
        checks: result.checks.map(({ id, conclusion }) => ({ id, conclusion })),
        packages: result.packages.map(({ pkg, integrity, npmIntegrity, integrityMatches, provenance, siblings }) => ({
          pkg,
          integrity,
          npmIntegrity,
          integrityMatches: integrityMatches ?? false,
          provenance: provenance ?? null,
          siblings
        })),
        problems: result.problems
      },
      null,
      2
    )}\n`
  );
  console.log(
    `${result.totals.total} tests in ${result.groups.filter((g) => g.counts).length} groups, ${result.problems.length} problem(s)`
  );
  return result.problems.length > 0 ? 1 : 0;
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`::error::summarize: ${error.message}`);
    process.exitCode = 1;
  }
}
