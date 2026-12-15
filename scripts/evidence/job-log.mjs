// Reads a GitHub Actions job log, exactly as the API returns it, for what the test job reports
// in plain text: the per-run test totals, which turbo test tasks executed or replayed a cache
// hit, the tool versions, and the line coverage. Every value carries the 1-based line number it
// was read from, so the summary can point at it.
//
// It accepts the CI form (turbo writes `##[group]@scope/pkg:task` blocks, `::group::` in the job's
// own output) and the local form
// (every line prefixed `@scope/pkg:task: `), so the same code reads a re-run's output.

const TIMESTAMP = /^\uFEFF?\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z ?/;
// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;?]*[A-Za-z]/g;
const TASK_PREFIX = /^(@[\w-]+\/[\w-]+:[\w-]+): ?/;

/** Strips the timestamp and colour codes; keeps everything else. */
export const cleanLine = (line) => line.replace(TIMESTAMP, '').replace(ANSI, '').replace(/\r$/, '');

const parseCounts = (text) => {
  const counts = { passed: 0, failed: 0, skipped: 0, todo: 0 };
  for (const [, n, kind] of text.matchAll(/(\d+) (passed|failed|skipped|todo|fixme|expected fail)/g)) {
    const key = kind === 'fixme' ? 'todo' : kind === 'expected fail' ? 'passed' : kind;
    counts[key] += Number(n);
  }
  return counts;
};

/**
 * @param {string} raw the job log
 */
export const parseJobLog = (raw) => {
  const lines = raw.split('\n');
  const tasks = []; // { task, cache: 'hit' | 'miss' | undefined, line }
  const runs = []; // vitest and tstyche runs: { kind, task, step, files, counts, total, line }
  const env = {};
  const coverage = {}; // task -> { lines, line }
  const compactc = new Map(); // tag -> { repo, tag, version, line, reused? }
  const reused = new Map(); // version -> line of "Version <version> already exists"
  const compactEnv = {}; // COMPACT_REPO, COMPACT_TAG_PREFIX, as a step's env block shows them
  let step;
  let task;
  let run;
  let sawPrefix = false;

  const taskOf = (taskName) => {
    let entry = tasks.findLast((t) => t.task === taskName);
    if (!entry) {
      entry = { task: taskName, cache: undefined, line: undefined };
      tasks.push(entry);
    }
    return entry;
  };

  for (let i = 0; i < lines.length; i++) {
    const number = i + 1;
    let line = cleanLine(lines[i]);

    // `##[group]` is how a job log shows a group; `::group::` is what the job printed, as in a
    // file the job tees its own output into.
    const group = line.match(/^(?:##\[group\]|::group::)(.*)$/);
    if (group) {
      if (group[1].startsWith('Run ')) {
        step = group[1].slice(4);
        task = undefined;
      } else if (/^@[\w-]+\/[\w-]+:[\w-]+$/.test(group[1])) {
        task = group[1];
        taskOf(task);
      }
      continue;
    }
    // A turbo task's output ends with its group; what follows belongs to no task.
    if (line === '##[endgroup]' || line === '::endgroup::') {
      task = undefined;
      continue;
    }

    // Local (non-CI) form: the task is in each line's prefix, and a line without one is turbo's
    // own output or a later command's, so it belongs to no task.
    const prefixed = line.match(TASK_PREFIX);
    if (prefixed) {
      if (prefixed[1] !== task) {
        task = prefixed[1];
        taskOf(task);
      }
      line = line.slice(prefixed[0].length);
      sawPrefix = true;
    } else if (sawPrefix) {
      task = undefined;
    }

    // `bypass` is what turbo prints under --force: the task ran.
    const cache = line.match(/^cache (hit|miss|bypass)/);
    if (cache && task) {
      const entry = taskOf(task);
      if (entry.cache === undefined) {
        entry.cache = cache[1];
        entry.line = number;
      }
      continue;
    }

    if (/^ RUN {2}v\d/.test(line)) {
      run = { kind: 'vitest', task, step, files: [], projects: new Set(), line: number };
      runs.push(run);
      continue;
    }
    if (/^···· TSTyche \d/.test(line) || /^TSTyche \d/.test(line)) {
      run = { kind: 'tstyche', task, step, files: [], projects: new Set(), line: number };
      runs.push(run);
      continue;
    }
    if (run?.kind === 'vitest') {
      const file = line.match(/^ [✓×↓❯] {1,2}(?:([\w-]+) {2})?(\S+\.test\.ts)\b/);
      if (file) {
        run.files.push(file[2]);
        if (file[1]) run.projects.add(file[1]);
        continue;
      }
      const tests = line.match(/^ {6}Tests {2}(.*)\((\d+)\)\s*$/);
      if (tests) {
        run.counts = parseCounts(tests[1]);
        run.total = Number(tests[2]);
        run.totalLine = number;
        run = undefined;
        continue;
      }
    }
    if (run?.kind === 'tstyche') {
      const tests = line.match(/^Tests:\s+(.*), (\d+) total\s*$/);
      if (tests) {
        run.counts = parseCounts(tests[1]);
        run.total = Number(tests[2]);
        run.totalLine = number;
        run = undefined;
        continue;
      }
    }

    const all = line.match(/^All files\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)/);
    if (all && task && !coverage[task]) {
      coverage[task] = { lines: all[4], line: number };
      continue;
    }

    const kv = line.match(/^(Image|Version|node|npm|yarn): (\S+)\s*$/);
    if (kv) {
      const key = { Image: 'runnerImage', Version: 'runnerImageVersion' }[kv[1]] ?? kv[1];
      // `Version:` also appears in the provisioner block; the runner image's comes right after `Image:`.
      if (key === 'runnerImageVersion' && !(env.runnerImage && !env.runnerImageVersion)) continue;
      if (!env[key]) env[key] = { value: kv[2], line: number };
      continue;
    }

    const fetch = line.match(
      /Trying to fetch release from: https:\/\/api\.github\.com\/repos\/([^/]+\/[^/]+)\/releases\/tags\/(\S+)/
    );
    if (fetch && !compactc.has(fetch[2])) {
      const version = fetch[2].match(/(\d+\.\d+\.\d+.*)$/)?.[1];
      compactc.set(fetch[2], { repo: fetch[1], tag: fetch[2], version, line: number });
      continue;
    }

    const exists = line.match(/Version (\S+) already exists\. Use --force to re-download\./);
    if (exists && !reused.has(exists[1])) reused.set(exists[1], number);

    const compactVar = line.match(/^\s*(COMPACT_REPO|COMPACT_TAG_PREFIX): (\S+)\s*$/);
    if (compactVar && !compactEnv[compactVar[1]]) compactEnv[compactVar[1]] = compactVar[2];
  }

  // fetch-compactc prints the release it downloads only when it downloads it. When an earlier step
  // already did (`yarn lint` builds the test contracts first, with turbo showing errors only), the
  // tests' own compile prints "Version <v> already exists" instead. It would have fetched the same
  // release: COMPACT_REPO and COMPACT_TAG_PREFIX plus the version, which a CI log shows in each
  // step's env block. Without them the entry has no release, and the summary fails on it.
  const versions = new Set([...compactc.values()].map((tool) => tool.version));
  for (const [version, line] of reused) {
    if (versions.has(version)) continue;
    const { COMPACT_REPO: repo, COMPACT_TAG_PREFIX: prefix } = compactEnv;
    const tag = repo && prefix ? `${prefix}${version}` : undefined;
    compactc.set(tag ?? version, { ...(tag ? { repo, tag } : {}), version, line, reused: true });
  }

  return { tasks, runs, env, coverage, compactc: [...compactc.values()] };
};

/** The era of the run whose test files sit outside any `test/eraN/` folder: the main vitest config's. */
export const DEFAULT_ERA = '9';

/** `test/era10/X.test.ts` is era 10; a file outside any `test/eraN/` folder is DEFAULT_ERA. */
export const eraOfFile = (file) => /^test\/era(\d+)\//.exec(file)?.[1] ?? DEFAULT_ERA;

/**
 * Finds the log run that belongs to an expected group, or explains why none does.
 *
 * A package's vitest runs for each ledger era share its `test` turbo task; they are told apart by
 * their test files. Every file of an era N run sits under `test/eraN/` (era 8, era 10); every file
 * of the main run sits outside any `test/eraN/` folder, and that run is era 9 (DEFAULT_ERA). A run
 * whose files point at more than one era matches no group.
 *
 * @returns {{ run?: object, problem?: string }}
 */
export const findGroupRun = (parsed, group) => {
  const { log } = group;
  const candidates = parsed.runs.filter((run) => {
    if (run.kind !== log.kind) return false;
    if (log.project) return run.task === undefined && run.projects.has(log.project);
    if (run.task !== log.task) return false;
    if (log.kind !== 'vitest') return true;
    if (run.files.length === 0) return false;
    const eras = new Set(run.files.map(eraOfFile));
    return eras.size === 1 && eras.has(log.era); // mixed: matches no era
  });
  if (candidates.length === 0) return { problem: 'the log shows no run of this group' };
  if (candidates.length > 1) {
    return {
      problem: `the log shows ${candidates.length} runs of this group (lines ${candidates.map((r) => r.line).join(', ')})`
    };
  }
  const [run] = candidates;
  if (run.total === undefined) return { run, problem: `the run that starts at log line ${run.line} shows no totals` };
  return { run };
};
