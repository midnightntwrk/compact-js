#!/usr/bin/env node
// Reads and checks the QA sign-off of an evidence README (qa/tests/evidence/<version>/README.md).
//
// The README is written by `summarize.mjs --readme`; QA changes only its sign-off line, to one
// of the two allowed forms. `check` fails while QA has not signed off, when the line is in no
// allowed form, and when the bundle sha256 the README names is not the digest of the bundle
// attached to each of the three releases.
//
// Usage: GH_TOKEN=... node scripts/evidence/signoff.mjs check --readme <path> --repo <owner/name>

import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { NPM_SCOPE, PACKAGES } from './groups.mjs';
import { createGitHub } from './http.mjs';
import { README_MARKER, SIGNOFF_PREFIX } from './summarize.mjs';

export const AWAITING = '⏳ Awaiting QA';
export const APPROVED = '✅ Approved';
const NOT_APPROVED = /^❌ Not approved — (\S.*)$/;

/**
 * @returns {{ state: 'not-generated' | 'invalid' | 'awaiting' | 'approved' | 'not-approved', value?: string, reason?: string, detail?: string }}
 */
export const readSignoff = (readme) => {
  if (!readme.startsWith(README_MARKER)) return { state: 'not-generated' };
  const found = readme.split('\n').filter((line) => line.startsWith(SIGNOFF_PREFIX));
  if (found.length !== 1) return { state: 'invalid', detail: `${found.length} sign-off lines, expected 1` };
  const value = found[0].slice(SIGNOFF_PREFIX.length).trim();
  if (value === AWAITING) return { state: 'awaiting', value };
  if (value === APPROVED) return { state: 'approved', value };
  const reason = value.match(NOT_APPROVED)?.[1]?.trim();
  if (reason) return { state: 'not-approved', value, reason };
  return {
    state: 'invalid',
    value,
    detail: `"${value}" is not "${APPROVED}" or "❌ Not approved — <reason>"`
  };
};

/** The bundle a README names, in its "Where the results are" block: [`name`](url), sha256 `hex`. */
export const readBundle = (readme) => {
  const match = readme.match(/evidence bundle \[`([^`]+)`\]\(([^)\s]+)\), sha256 `([0-9a-f]{64})`/);
  const content = readme.match(/content sha256 \(the sha256 of the uncompressed archive\) is `([0-9a-f]{64})`/);
  return match ? { name: match[1], url: match[2], sha256: match[3], contentSha256: content?.[1] } : undefined;
};

/** The version the README's folder names: qa/tests/evidence/<version>/README.md. */
export const versionOf = (file) =>
  file
    .split(path.sep)
    .join('/')
    .match(/qa\/tests\/evidence\/([^/]+)\/README\.md$/)?.[1];

/**
 * @param {{ readme: string, file: string, assetDigest: (tag: string, name: string) => string | undefined }} input
 * @returns {{ ok: boolean, messages: string[] }}
 */
/**
 * @param {{ readme: string, file: string, assetDigest: (tag: string, name: string) => string | undefined }} input
 * @returns {{ ok: boolean, messages: string[] }}
 */
export const checkReadme = ({ readme, file, assetDigest }) => {
  const messages = [];
  const signoff = readSignoff(readme);
  if (signoff.state === 'not-generated') {
    return { ok: true, messages: [`${file}: hand-made evidence from before CD wrote it; its sign-off is not checked`] };
  }
  if (signoff.state === 'awaiting') messages.push(`${file}: QA has not signed off yet (${AWAITING})`);
  if (signoff.state === 'invalid') messages.push(`${file}: sign-off line is invalid: ${signoff.detail}`);
  // A reproduce command must name a pinned commit: `main` moves.
  if (/^git checkout main\b/m.test(readme))
    messages.push(`${file}: tells the reader to check out main, which moves; the command must name a commit`);

  const version = versionOf(file);
  const bundle = readBundle(readme);
  if (!version) messages.push(`${file}: not under qa/tests/evidence/<version>/`);
  if (!bundle) messages.push(`${file}: names no evidence bundle with its sha256`);
  if (version && bundle) {
    if (bundle.name !== `test-evidence-v${version}.tar.gz`)
      messages.push(`${file}: names bundle ${bundle.name}, not test-evidence-v${version}.tar.gz`);
    for (const pkg of PACKAGES) {
      const tag = `${NPM_SCOPE}/${pkg}@${version}`;
      const digest = assetDigest(tag, bundle.name);
      if (digest !== `sha256:${bundle.sha256}`) {
        messages.push(
          `${file}: release ${tag} has ${digest ? `digest ${digest}` : 'no asset'} for ${bundle.name}, but the README says sha256:${bundle.sha256}`
        );
      }
    }
  }
  const ok = messages.length === 0;
  if (ok) messages.push(`${file}: ${signoff.value}; the bundle sha256 matches the asset on all three releases`);
  return { ok, messages };
};

const main = () => {
  const [command, ...rest] = process.argv.slice(2);
  const { values } = parseArgs({ args: rest, options: { readme: { type: 'string' }, repo: { type: 'string' } } });
  if (command !== 'check' || !values.readme || !values.repo) {
    throw new Error('usage: signoff.mjs check --readme <path> --repo <owner/name>');
  }
  const gh = createGitHub({ token: process.env.GH_TOKEN, apiUrl: process.env.GITHUB_API_URL });
  // Only a 404 means "no such release"; any other failure is an error, never an absence.
  const assetDigest = (tag, name) => {
    const body = gh.getOptional(`/repos/${values.repo}/releases/tags/${encodeURIComponent(tag)}`);
    if (body === undefined) return undefined;
    return JSON.parse(body).assets.find((asset) => asset.name === name)?.digest ?? undefined;
  };
  const { ok, messages } = checkReadme({
    readme: readFileSync(values.readme, 'utf8'),
    file: values.readme,
    assetDigest
  });
  for (const message of messages) console.log(ok ? message : `::error::${message}`);
  return ok ? 0 : 1;
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`::error::signoff: ${error.message}`);
    process.exitCode = 1;
  }
}
