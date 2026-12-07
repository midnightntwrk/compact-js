#!/usr/bin/env node
// Collects the test evidence of one CD run into a directory, from the GitHub API and the npm
// registry only — never from a file the run wrote about itself:
//
//   ci/        the run, its jobs and artifacts as the API lists them, and the test job's log
//              exactly as the API returns it (GitHub has masked the secrets it knows in it)
//   results/   the JUnit files from the results artifact, at their repository paths (full mode)
//   packages/  the three tarballs CI packed
//   coverage/  the coverage report CI built
//   npm/       each package's registry entry and its attestations
//   source/    each package's package.json at the run's commit
//   tools/     the compactc release(s) the build fetched, with their asset digests
//   manifest.json  what was collected, from where, with sha256 values
//
// It checks nothing about the results; `summarize.mjs` does. It fails when something cannot be
// collected, and when npm still does not list the version after the wait.
//
// Usage: GH_TOKEN=... node scripts/evidence/collect.mjs --repo <owner/name> --run-id <id> \
//          --version <x.y.z> --mode <full|old-run> --out <empty dir> [--npm-wait-minutes 30]

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import {
  COVERAGE_ARTIFACT,
  NPM_SCOPE,
  PACKAGES,
  PACKAGES_ARTIFACT,
  PUBLISH_JOB_NAME,
  RESULTS_ARTIFACT,
  TEST_JOB_NAME
} from './groups.mjs';
import { createGitHub, fetchNpmAttestations, waitForNpmVersion } from './http.mjs';
import { parseJobLog } from './job-log.mjs';

export const sha256File = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

const writeJson = (file, value) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
};

const unzip = (zip, directory) => {
  mkdirSync(directory, { recursive: true });
  const result = spawnSync('unzip', ['-q', '-o', zip, '-d', directory]);
  if (result.status !== 0) throw new Error(`cannot unzip ${path.basename(zip)}: ${String(result.stderr).trim()}`);
};

const listFiles = (directory) =>
  readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));

/** The latest completed attempt of a job; re-runs leave earlier attempts in the list. */
export const pickJob = (jobs, name) =>
  jobs
    .filter((job) => job.name === name && job.status === 'completed')
    .sort((a, b) => b.run_attempt - a.run_attempt)[0];

// The API fields kept in the bundle: the ones that describe the evidence and do not change after
// it. Collecting the same run twice — or again after re-running only the evidence job — must give
// the same bundle content. Dropped from the run: `run_attempt`, `run_started_at`, `status`, `conclusion`
// and `updated_at` (they change when any job of the run is re-run, the evidence job included),
// its nested repository objects (they change with the repository), the `url`/`*_url` API links
// and `node_id`. The test job's and the publish job's own attempts are kept: they are facts about
// the evidence.
export const RUN_FIELDS = [
  'id',
  'name',
  'path',
  'event',
  'head_branch',
  'head_sha',
  'run_number',
  'workflow_id',
  'created_at',
  'html_url'
];
export const JOB_FIELDS = [
  'id',
  'run_id',
  'run_attempt',
  'name',
  'status',
  'conclusion',
  'started_at',
  'completed_at',
  'html_url',
  'labels',
  'runner_name',
  'workflow_name',
  'head_sha'
];
export const STEP_FIELDS = ['number', 'name', 'status', 'conclusion', 'started_at', 'completed_at'];
// An artifact's `expired` flag is dropped: it flips when GitHub deletes the artifact.
export const ARTIFACT_FIELDS = ['id', 'name', 'size_in_bytes', 'digest', 'created_at', 'expires_at'];
const EVIDENCE_ARTIFACTS = [PACKAGES_ARTIFACT, COVERAGE_ARTIFACT, RESULTS_ARTIFACT];

/**
 * What the bundle keeps of the run, its jobs and its artifacts: only the test job and the publish
 * job (the evidence job itself, and any re-run of it, never appear), only the artifacts the
 * evidence is read from, and only stable fields.
 */
export const ciRecords = ({ run, jobs, artifacts }) => {
  const testJob = pickJob(jobs, TEST_JOB_NAME);
  const publishJob = pickJob(jobs, PUBLISH_JOB_NAME);
  const jobJson = (job) => ({
    ...pick(job, JOB_FIELDS),
    steps: (job.steps ?? []).map((step) => pick(step, STEP_FIELDS))
  });
  return {
    testJob,
    publishJob,
    runJson: pick(run, RUN_FIELDS),
    jobsJson: [testJob, publishJob].filter(Boolean).map(jobJson),
    artifactsJson: artifacts
      .filter((artifact) => EVIDENCE_ARTIFACTS.includes(artifact.name))
      .map((artifact) => pick(artifact, ARTIFACT_FIELDS))
      .sort((a, b) => a.id - b.id),
    runManifest: {
      url: run.html_url,
      headSha: run.head_sha,
      workflowPath: run.path,
      event: run.event,
      createdAt: run.created_at
    }
  };
};

export const pick = (object, fields) =>
  Object.fromEntries(fields.filter((field) => field in object).map((field) => [field, object[field]]));

const jobRecord = (job) =>
  job && {
    id: job.id,
    name: job.name,
    runAttempt: job.run_attempt,
    conclusion: job.conclusion,
    startedAt: job.started_at,
    completedAt: job.completed_at,
    url: job.html_url,
    labels: job.labels,
    steps: (job.steps ?? []).map(({ name, conclusion }) => ({ name, conclusion }))
  };

export const collect = async ({
  repo,
  runId,
  version,
  mode,
  out,
  token,
  apiUrl,
  npmWaitMinutes,
  log = console.log
}) => {
  if (!['full', 'old-run'].includes(mode)) throw new Error(`--mode must be full or old-run, not ${mode}`);
  if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) throw new Error(`not a version: ${version}`);
  if (existsSync(out) && readdirSync(out).length > 0) throw new Error(`${out} is not empty`);
  mkdirSync(out, { recursive: true });

  const gh = createGitHub({ token, apiUrl });
  const repoPath = `/repos/${repo}`;
  // No collection time or other per-collection value: collecting the same run twice must give the
  // same bundle content (the same content sha256, see pack.mjs).
  const manifest = { schema: 1, mode, repo, version, runId: Number(runId) };

  log(`run ${runId}`);
  const run = gh.json(`${repoPath}/actions/runs/${runId}`);
  const jobs = gh.list(`${repoPath}/actions/runs/${runId}/jobs?filter=all`, 'jobs');
  const artifacts = gh.list(`${repoPath}/actions/runs/${runId}/artifacts`, 'artifacts');
  const records = ciRecords({ run, jobs, artifacts });
  const { testJob } = records;
  if (!testJob) throw new Error(`run ${runId} has no completed "${TEST_JOB_NAME}" job`);
  writeJson(path.join(out, 'ci/run.json'), records.runJson);
  writeJson(path.join(out, 'ci/jobs.json'), records.jobsJson);
  writeJson(path.join(out, 'ci/artifacts.json'), records.artifactsJson);
  manifest.run = records.runManifest;
  manifest.testJob = jobRecord(testJob);
  manifest.publishJob = jobRecord(records.publishJob) ?? null;

  log(`test job ${testJob.id} (attempt ${testJob.run_attempt}) log`);
  const logFile = path.join(out, 'ci/test-job.raw.log');
  gh.get(`${repoPath}/actions/jobs/${testJob.id}/logs`, { output: logFile });
  manifest.log = {
    file: 'ci/test-job.raw.log',
    sha256: sha256File(logFile),
    source: `GET ${repoPath}/actions/jobs/${testJob.id}/logs`
  };

  manifest.artifacts = {};
  const scratch = mkdtempSync(path.join(tmpdir(), 'evidence-'));
  try {
    const download = (name, required) => {
      const artifact = artifacts
        .filter((a) => a.name === name && !a.expired)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
      if (!artifact) {
        if (required) throw new Error(`run ${runId} has no unexpired artifact "${name}"`);
        return undefined;
      }
      log(`artifact "${name}"`);
      const zip = path.join(scratch, `${artifact.id}.zip`);
      gh.get(`${repoPath}/actions/artifacts/${artifact.id}/zip`, { output: zip });
      const sha256 = sha256File(zip);
      if (artifact.digest && artifact.digest !== `sha256:${sha256}`) {
        throw new Error(`artifact "${name}" downloaded with sha256 ${sha256}, but GitHub lists ${artifact.digest}`);
      }
      manifest.artifacts[name] = {
        id: artifact.id,
        digest: artifact.digest ?? null,
        sha256,
        expiresAt: artifact.expires_at
      };
      const directory = path.join(scratch, String(artifact.id));
      unzip(zip, directory);
      return directory;
    };

    const packages = download(PACKAGES_ARTIFACT, true);
    const inner = listFiles(packages).filter((file) => file.endsWith('.zip'));
    if (inner.length !== 1) throw new Error(`"${PACKAGES_ARTIFACT}" holds ${inner.length} zip files, expected 1`);
    unzip(inner[0], path.join(scratch, 'tarballs'));
    mkdirSync(path.join(out, 'packages'), { recursive: true });
    for (const pkg of PACKAGES) {
      const tarball = `${NPM_SCOPE.slice(1)}-${pkg}-${version}.tgz`;
      const source = path.join(scratch, 'tarballs', tarball);
      if (!existsSync(source)) throw new Error(`"${PACKAGES_ARTIFACT}" has no ${tarball}`);
      writeFileSync(path.join(out, 'packages', tarball), readFileSync(source));
    }

    const coverage = download(COVERAGE_ARTIFACT, true);
    const reports = listFiles(coverage);
    if (reports.length !== 1) throw new Error(`"${COVERAGE_ARTIFACT}" holds ${reports.length} files, expected 1`);
    mkdirSync(path.join(out, 'coverage'), { recursive: true });
    writeFileSync(path.join(out, 'coverage', path.basename(reports[0])), readFileSync(reports[0]));

    // Optional even in full mode: a release whose result files went missing is still evidenced,
    // each such group counted from the log with a note on the page (summarize.mjs).
    const results = download(RESULTS_ARTIFACT, false);
    manifest.resultsArtifact = Boolean(results);
    if (results) {
      for (const file of listFiles(results)) {
        const target = path.join(out, 'results', path.relative(results, file));
        mkdirSync(path.dirname(target), { recursive: true });
        writeFileSync(target, readFileSync(file));
      }
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }

  for (const pkg of PACKAGES) {
    const manifestPath = `${pkg}/package.json`;
    const body = gh.get(`${repoPath}/contents/${manifestPath}?ref=${run.head_sha}`, {
      accept: 'application/vnd.github.raw+json'
    });
    mkdirSync(path.join(out, 'source', pkg), { recursive: true });
    writeFileSync(path.join(out, 'source', manifestPath), body);
  }

  manifest.tools = { compactc: [] };
  for (const fetched of parseJobLog(readFileSync(logFile, 'utf8')).compactc) {
    // No release named in the log: recorded as such, and the summary fails on it.
    if (!fetched.tag) {
      manifest.tools.compactc.push(fetched);
      continue;
    }
    const release = gh.json(`/repos/${fetched.repo}/releases/tags/${encodeURIComponent(fetched.tag)}`);
    const file = `tools/compactc-${fetched.version}.release.json`;
    writeJson(path.join(out, file), {
      source: `GET /repos/${fetched.repo}/releases/tags/${fetched.tag}`,
      tag_name: release.tag_name,
      html_url: release.html_url,
      assets: release.assets.map(({ name, digest, browser_download_url }) => ({ name, digest, browser_download_url }))
    });
    manifest.tools.compactc.push({ ...fetched, file });
  }

  manifest.npm = {};
  let unlisted = 0;
  for (const pkg of PACKAGES) {
    const name = `${NPM_SCOPE}/${pkg}`;
    log(`npm ${name}@${version}`);
    const { listed, document, attempts, waitedSeconds } = await waitForNpmVersion(name, version, {
      waitMinutes: npmWaitMinutes
    });
    // How long the wait took differs between collections, so it is kept only when it failed.
    manifest.npm[pkg] = listed ? { name, listed } : { name, listed, attempts, waitedSeconds };
    if (!listed) {
      unlisted++;
      continue;
    }
    writeJson(path.join(out, `npm/${pkg}.json`), document);
    // Attestations are written with the version, but read through the same CDN; give them a
    // few minutes too.
    let attestations;
    for (let attempt = 0; attempt < 10 && !attestations; attempt++) {
      if (attempt > 0) await sleep(30_000);
      attestations = await fetchNpmAttestations(name, version);
    }
    if (attestations) writeJson(path.join(out, `npm/${pkg}.attestations.json`), attestations);
    manifest.npm[pkg].attestations = Boolean(attestations);
  }

  writeJson(path.join(out, 'manifest.json'), manifest);
  if (unlisted > 0) {
    throw new Error(
      `${unlisted} package(s) still not on npm after ${npmWaitMinutes} minutes; manifest.json records which`
    );
  }
  return manifest;
};

const main = async () => {
  const { values } = parseArgs({
    options: {
      repo: { type: 'string' },
      'run-id': { type: 'string' },
      version: { type: 'string' },
      mode: { type: 'string' },
      out: { type: 'string' },
      'npm-wait-minutes': { type: 'string', default: '30' }
    }
  });
  const missing = ['repo', 'run-id', 'version', 'mode', 'out'].filter((name) => !values[name]);
  if (missing.length > 0) throw new Error(`missing ${missing.map((name) => `--${name}`).join(', ')}`);
  await collect({
    repo: values.repo,
    runId: values['run-id'],
    version: values.version,
    mode: values.mode,
    out: values.out,
    token: process.env.GH_TOKEN,
    apiUrl: process.env.GITHUB_API_URL,
    npmWaitMinutes: Number(values['npm-wait-minutes'])
  });
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`::error::collect: ${error.message}`);
    process.exitCode = 1;
  });
}
