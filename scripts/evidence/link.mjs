#!/usr/bin/env node
// Writes the release body with its QA test evidence line added or replaced, and nothing else
// changed. The line sits between two HTML comments, so re-running replaces it in place.
//
// Refuses while the README still awaits QA, or when its sign-off line is not valid.
//
// Usage: gh api repos/<repo>/releases/tags/<tag> | node scripts/evidence/link.mjs \
//          --readme <qa/tests/evidence/<version>/README.md> --repo <owner/name> --sha <merge commit> \
//          --package <compact-js|compact-js-node|compact-js-command> > body.md

import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { PACKAGES } from './groups.mjs';
import { readSignoff, versionOf } from './signoff.mjs';

const START = '<!-- qa-test-evidence -->';
const END = '<!-- /qa-test-evidence -->';
const BLOCK = /<!-- qa-test-evidence -->[\s\S]*?<!-- \/qa-test-evidence -->/;

/** `body` with the evidence block replaced, or appended after a blank line; an empty body becomes the block. */
export const withEvidenceLine = (body, line) => {
  const block = `${START}\n${line}\n${END}`;
  const current = body ?? '';
  if (BLOCK.test(current)) return current.replace(BLOCK, block);
  if (current === '') return `${block}\n`;
  return `${current}${current.endsWith('\n') ? '\n' : '\n\n'}${block}\n`;
};

export const evidenceLine = ({ repo, sha, version, pkg, signoff }) =>
  `**QA test evidence:** [\`${pkg}\` ${version}](https://github.com/${repo}/blob/${sha}/qa/tests/evidence/${version}/README.md#${pkg}) — QA sign-off: ${signoff}`;

const main = async () => {
  const { values } = parseArgs({
    options: {
      readme: { type: 'string' },
      repo: { type: 'string' },
      sha: { type: 'string' },
      package: { type: 'string' }
    }
  });
  if (
    !values.readme ||
    !values.repo ||
    !/^[0-9a-f]{40}$/.test(values.sha ?? '') ||
    !PACKAGES.includes(values.package)
  ) {
    throw new Error(
      'usage: link.mjs --readme <path> --repo <owner/name> --sha <40-hex> --package <name> < release.json'
    );
  }
  const signoff = readSignoff(readFileSync(values.readme, 'utf8'));
  if (signoff.state === 'awaiting') throw new Error(`${values.readme}: QA has not signed off yet; not linking`);
  if (signoff.state !== 'approved' && signoff.state !== 'not-approved') {
    throw new Error(
      `${values.readme}: no valid sign-off line (${signoff.state}${signoff.detail ? `: ${signoff.detail}` : ''})`
    );
  }
  const version = versionOf(values.readme);
  if (!version) throw new Error(`${values.readme} is not under qa/tests/evidence/<version>/`);
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  const release = JSON.parse(input);
  const line = evidenceLine({
    repo: values.repo,
    sha: values.sha,
    version,
    pkg: values.package,
    signoff: signoff.value
  });
  process.stdout.write(withEvidenceLine(release.body ?? '', line));
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`::error::link: ${error.message}`);
    process.exitCode = 1;
  });
}
