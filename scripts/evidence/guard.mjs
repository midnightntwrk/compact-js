#!/usr/bin/env node
// Decides, before anything is published, what a run of the evidence action may change, so that
// evidence QA has already signed is never replaced by accident:
//
//   main has qa/tests/evidence/<version>/README.md, and it is signed (or hand-made):
//     - the new bundle is the same          -> upload nothing, open no pull request
//     - it differs                          -> stop, unless replace-signed is set (backfill only);
//                                              the pull request then says it replaces signed evidence
//   an open evidence branch already holds a README with the same bundle:
//   (the same content sha256 when both name one, otherwise the same sha256 of the .tar.gz)
//     -> leave the branch, and QA's sign-off line on it, alone
//
// Usage: GH_TOKEN=... node scripts/evidence/guard.mjs --repo <owner/name> --version <x.y.z> \
//          --sha256 <hex> [--content-sha256 <hex>] [--replace-signed true]
// Writes proceed, update-branch, replacing and previous to $GITHUB_OUTPUT when it is set.

import { appendFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { createGitHub } from './http.mjs';
import { readBundle, readSignoff } from './signoff.mjs';

/**
 * The bundle's identity is its content sha256 (the uncompressed archive, see pack.mjs) when both
 * sides name one; the compressed file's sha256 can differ with the compressor's version.
 *
 * @param {{ mainReadme?: string, branchReadme?: string, sha256: string, contentSha256?: string, replaceSigned: boolean }} input
 * @returns {{ proceed: boolean, updateBranch: boolean, replacing: boolean, previous: string, messages: string[] }}
 */
export const decide = ({ mainReadme, branchReadme, sha256, contentSha256, replaceSigned }) => {
  const messages = [];
  const same = (bundle) =>
    bundle !== undefined &&
    (bundle.contentSha256 && contentSha256 ? bundle.contentSha256 === contentSha256 : bundle.sha256 === sha256);
  let replacing = false;
  let previous = '';
  if (mainReadme !== undefined) {
    const signoff = readSignoff(mainReadme);
    // Only a README still awaiting QA is unsigned; anything else on main is a record to protect.
    if (signoff.state !== 'awaiting') {
      const mainBundle = readBundle(mainReadme);
      const mainSha = mainBundle?.sha256;
      const what =
        signoff.state === 'not-generated'
          ? 'hand-made evidence'
          : `evidence signed "${signoff.value ?? signoff.detail}"`;
      if (same(mainBundle)) {
        messages.push(`main already has this bundle (sha256 ${sha256}) as ${what}: nothing to upload, no pull request`);
        return { proceed: false, updateBranch: false, replacing: false, previous: '', messages };
      }
      if (!replaceSigned) {
        throw new Error(
          `main has ${what} for this version, with bundle sha256 ${mainSha ?? '(none named)'}, and this run made ${sha256}. ` +
            'Signed evidence is not replaced: to replace it on purpose, run evidence-backfill with replace-signed-evidence.'
        );
      }
      replacing = true;
      previous = `${what}, bundle sha256 ${mainSha ?? '(none named)'}`;
      messages.push(`replacing ${previous} with bundle sha256 ${sha256}, as asked`);
    }
  }
  let updateBranch = true;
  if (branchReadme !== undefined && same(readBundle(branchReadme))) {
    updateBranch = false;
    messages.push(
      `the evidence branch already holds bundle sha256 ${sha256}: the branch and its sign-off line are left as they are`
    );
  }
  return { proceed: true, updateBranch, replacing, previous, messages };
};

const main = () => {
  const { values } = parseArgs({
    options: {
      repo: { type: 'string' },
      version: { type: 'string' },
      sha256: { type: 'string' },
      'content-sha256': { type: 'string' },
      'replace-signed': { type: 'string', default: 'false' }
    }
  });
  if (!values.repo || !/^\d+\.\d+\.\d+$/.test(values.version ?? '') || !/^[0-9a-f]{64}$/.test(values.sha256 ?? '')) {
    throw new Error('usage: guard.mjs --repo <owner/name> --version <x.y.z> --sha256 <hex> [--replace-signed true]');
  }
  const gh = createGitHub({ token: process.env.GH_TOKEN, apiUrl: process.env.GITHUB_API_URL });
  const file = `qa/tests/evidence/${values.version}/README.md`;
  const read = (ref) =>
    gh.getOptional(`/repos/${values.repo}/contents/${file}?ref=${encodeURIComponent(ref)}`, {
      accept: 'application/vnd.github.raw+json'
    });
  const result = decide({
    mainReadme: read('main'),
    branchReadme: read(`qa/evidence-${values.version}`),
    sha256: values.sha256,
    contentSha256: values['content-sha256'],
    replaceSigned: values['replace-signed'] === 'true'
  });
  for (const message of result.messages) console.log(message);
  if (process.env.GITHUB_STEP_SUMMARY && result.messages.length > 0) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${result.messages.map((m) => `- ${m}`).join('\n')}\n`);
  }
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `proceed=${result.proceed}\nupdate-branch=${result.updateBranch}\nreplacing=${result.replacing}\nprevious=${result.previous}\n`
    );
  }
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`::error::guard: ${error.message}`);
    process.exitCode = 1;
  }
}
