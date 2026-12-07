#!/usr/bin/env node
// Compares a re-run (from rerun.sh) with an evidence bundle and prints PASS or FAIL per item.
//
// "The same results" means:
//   (a) for a group with result files on both sides: the same multiset of tests — package, era,
//       runner, file, name, status. For a group counted from a log (an old run, or a result file
//       missing in one run): the same counts.
//   (b) every tarball the re-run packed has the sha512 of npm `dist.integrity` (as recorded in
//       the bundle), and the same bytes as the tarball in the bundle.
// Durations, timestamps, hostnames and coverage decimals are not compared.
//
// Exits 1 when any item fails.
//
// Usage: node scripts/evidence/verify.mjs --bundle <evidence dir> --rerun <rerun dir>

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { NPM_SCOPE, PACKAGES } from './groups.mjs';
import { parseJobLog } from './job-log.mjs';
import { evaluateGroups } from './summarize.mjs';

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const integrity = (file) => `sha512-${createHash('sha512').update(readFileSync(file)).digest('base64')}`;
const key = (c) => [c.group.package, c.group.era, c.group.runner, c.suite, c.name, c.status].join('\t');

/** Lines in `a` but not in `b`, counting repeats: a multiset difference. */
const minus = (a, b) => {
  const left = new Map();
  for (const line of b) left.set(line, (left.get(line) ?? 0) + 1);
  return a.filter((line) => {
    const n = left.get(line) ?? 0;
    if (n === 0) return true;
    left.set(line, n - 1);
    return false;
  });
};

/**
 * @returns {{ items: { name: string, pass: boolean, detail: string }[], notes: string[] }}
 */
export const verify = ({ bundle, rerun }) => {
  const manifest = readJson(path.join(bundle, 'manifest.json'));
  const items = [];
  const add = (name, pass, detail) => items.push({ name, pass, detail });

  // The re-run tests the bundle's commit, so both sides expect the groups of the bundle's source.
  const sourceDir = path.join(bundle, 'source');
  const original = evaluateGroups({
    parsed: parseJobLog(readFileSync(path.join(bundle, manifest.log.file), 'utf8')),
    logFile: manifest.log.file,
    resultsDir: path.join(bundle, 'results'),
    sourceDir
  });
  const again = evaluateGroups({
    parsed: parseJobLog(readFileSync(path.join(rerun, 'test.log'), 'utf8')),
    logFile: 'test.log',
    resultsDir: path.join(rerun, 'results'),
    sourceDir
  });
  const byCounts = [];
  for (const problem of again.problems) add('re-run', false, problem);

  for (const [i, group] of original.groups.entries()) {
    const a = group.counts;
    const b = again.groups[i].counts;
    const show = (c) =>
      c ? `${c.passed} passed, ${c.failed + c.error} failed, ${c.skipped} skipped, ${c.total} total` : 'missing';
    const same =
      a &&
      b &&
      a.total === b.total &&
      a.passed === b.passed &&
      a.failed + a.error === b.failed + b.error &&
      a.skipped === b.skipped;
    add(`${group.id}: counts`, Boolean(same), `bundle ${show(a)}; re-run ${show(b)}`);

    if (group.from !== 'file' || again.groups[i].from !== 'file') {
      byCounts.push(group.id);
    } else {
      const mine = original.cases.filter((c) => c.group.id === group.id).map(key);
      const theirs = again.cases.filter((c) => c.group.id === group.id).map(key);
      const missing = minus(mine, theirs);
      const extra = minus(theirs, mine);
      const sample = [...missing.map((l) => `only in bundle: ${l}`), ...extra.map((l) => `only in re-run: ${l}`)].slice(
        0,
        10
      );
      add(
        `${group.id}: test list and statuses`,
        missing.length === 0 && extra.length === 0,
        missing.length === 0 && extra.length === 0
          ? `${mine.length} tests, identical`
          : `${missing.length} only in the bundle, ${extra.length} only in the re-run${sample.length ? `:\n      ${sample.join('\n      ')}` : ''}`
      );
    }
  }

  const notes = [];
  if (byCounts.length === original.groups.length) {
    notes.push('No group has result files on both sides, so (a) compares counts per group, not names.');
  } else if (byCounts.length > 0) {
    notes.push(`Compared by counts only, as a result file is missing on one side: ${byCounts.join(', ')}.`);
  }

  if (manifest.sample === true) {
    notes.push('Sample: nothing was published, so (b) is not compared.');
  } else {
    for (const pkg of PACKAGES) {
      const tarball = `${NPM_SCOPE.slice(1)}-${pkg}-${manifest.version}.tgz`;
      const mine = path.join(rerun, 'packages', tarball);
      if (!existsSync(mine)) {
        add(
          `${pkg}: tarball`,
          false,
          `the re-run packed no ${tarball} (it has: ${existsSync(path.join(rerun, 'packages')) ? readdirSync(path.join(rerun, 'packages')).join(', ') : 'nothing'})`
        );
        continue;
      }
      const packed = integrity(mine);
      const npmFile = path.join(bundle, 'npm', `${pkg}.json`);
      const npm = existsSync(npmFile) ? readJson(npmFile).dist?.integrity : undefined;
      add(
        `${pkg}: tarball = npm dist.integrity`,
        packed === npm,
        `re-run ${packed}; npm ${npm ?? 'not in the bundle'}`
      );
      const theirs = path.join(bundle, 'packages', tarball);
      if (existsSync(theirs)) {
        add(`${pkg}: tarball = bundle tarball`, readFileSync(mine).equals(readFileSync(theirs)), 'byte for byte');
      }
    }
  }
  notes.push('Not compared: durations, timestamps, hostnames, coverage decimals.');
  return { items, notes };
};

const main = () => {
  const { values } = parseArgs({ options: { bundle: { type: 'string' }, rerun: { type: 'string' } } });
  if (!values.bundle || !values.rerun) throw new Error('usage: verify.mjs --bundle <evidence dir> --rerun <rerun dir>');
  const { items, notes } = verify({ bundle: values.bundle, rerun: values.rerun });
  for (const item of items) console.log(`${item.pass ? 'PASS' : 'FAIL'}  ${item.name} — ${item.detail}`);
  for (const note of notes) console.log(`NOTE  ${note}`);
  const failed = items.filter((item) => !item.pass).length;
  console.log(
    failed === 0 ? `RESULT: PASS (${items.length} items)` : `RESULT: FAIL (${failed} of ${items.length} items)`
  );
  return failed === 0 ? 0 : 1;
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`::error::verify: ${error.message}`);
    process.exitCode = 1;
  }
}
