// Looks for credentials in everything about to be published. GitHub masks secrets it knows in
// job logs, but not a token it was never told about, and the bundle is public.
//
// The patterns are the documented token formats with their full length, not bare prefixes:
// `npm_` alone matches ordinary text such as the `npm_and_yarn` branch names Dependabot uses,
// which appear in this repository's job logs.

import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';

export const TOKEN_PATTERNS = [
  { name: 'GitHub token', pattern: /\bgh[pousr]_[A-Za-z0-9]{36,}/ },
  { name: 'GitHub fine-grained token', pattern: /\bgithub_pat_[A-Za-z0-9_]{22,}/ },
  { name: 'npm token', pattern: /\bnpm_[A-Za-z0-9]{36}\b/ }
];

/** @returns {{ name: string }[]} the patterns found in `text` (never the matched value). */
export const findTokens = (text) => TOKEN_PATTERNS.filter(({ pattern }) => pattern.test(text));

/** The text a file holds, with gzip and zip contents expanded so a token inside an archive is seen too. */
const readableContents = (file) => {
  const bytes = readFileSync(file);
  if (file.endsWith('.gz') || file.endsWith('.tgz')) return gunzipSync(bytes).toString('latin1');
  if (file.endsWith('.zip')) {
    // `unzip -p` writes the contents of every member, one after another.
    const result = spawnSync('unzip', ['-p', file], { maxBuffer: 1024 * 1024 * 1024 });
    if (result.status !== 0) throw new Error(`cannot read ${file}: ${String(result.stderr).trim()}`);
    return result.stdout.toString('latin1');
  }
  return bytes.toString('latin1');
};

/**
 * Scans every file under `directory`.
 * @returns {string[]} one problem per file and pattern found
 */
export const scanDirectory = (directory) => {
  const problems = [];
  const files = readdirSync(directory, { recursive: true })
    .map((entry) => path.join(directory, entry))
    .filter((file) => statSync(file).isFile())
    .sort();
  for (const file of files) {
    let contents;
    try {
      contents = readableContents(file);
    } catch (error) {
      // A file that cannot be read cannot be shown to be clean.
      problems.push(`${path.relative(directory, file)}: cannot be scanned (${error.message.split('\n')[0]})`);
      continue;
    }
    for (const { name } of findTokens(contents)) {
      problems.push(`${path.relative(directory, file)}: looks like it holds a ${name}`);
    }
  }
  return problems;
};
