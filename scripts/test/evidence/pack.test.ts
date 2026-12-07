/*
 * This file is part of midnight-sdk.
 * Copyright (C) 2025 Midnight Foundation
 * SPDX-License-Identifier: Apache-2.0
 * Licensed under the Apache License, Version 2.0 (the "License");
 * You may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 * http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';

import { afterEach, describe, expect, it } from 'vitest';

import { pack } from '../../evidence/pack.mjs';
import { evaluate, renderSummary } from '../../evidence/summarize.mjs';
import { findTokens } from '../../evidence/tokens.mjs';
import { makeEvidence } from './fixture';

const here = dirname(fileURLToPath(import.meta.url));
const dirs: string[] = [];
const temp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'pack-test-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const summarized = () => {
  const dir = makeEvidence();
  dirs.push(dir);
  writeFileSync(join(dir, 'SUMMARY.md'), renderSummary(evaluate(dir)));
  return dir;
};
const fakeToken = () => `${'gh' + 'p_'}${'B'.repeat(36)}`;

describe('pack', () => {
  it('writes the bundle under the release asset name and gives its sha256', () => {
    const out = temp();
    const result = pack({ dir: summarized(), out });
    expect(result.bundle).toBe(join(out, 'test-evidence-v9.9.9.tar.gz'));
    expect(result.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('gives the same bundle whoever built it: who built it is only on the pages outside the bundle', () => {
    const script = resolve(here, '../../evidence/summarize.mjs');
    const build = (builtBy: string) => {
      const dir = makeEvidence();
      dirs.push(dir);
      const page = join(temp(), 'page.md');
      expect(spawnSync(process.execPath, [script, '--dir', dir]).status).toBe(0);
      const args = [
        '--dir',
        dir,
        '--page',
        '--bundle-url',
        'https://example.invalid/b',
        '--bundle-sha256',
        'c'.repeat(64),
        '--content-sha256',
        'd'.repeat(64)
      ];
      expect(
        spawnSync(process.execPath, [script, ...args, ...(builtBy ? ['--built-by', builtBy] : []), '--out', page])
          .status
      ).toBe(0);
      return { sha256: pack({ dir, out: temp() }).sha256, page: readFileSync(page, 'utf8') };
    };
    const cd = build('the Test evidence job of [CD run 1](https://example.invalid/runs/1)');
    const backfill = build('the evidence-backfill workflow, [run 2](https://example.invalid/runs/2)');
    const local = build('');
    expect(backfill.sha256).toBe(cd.sha256);
    expect(local.sha256).toBe(cd.sha256);
    expect(cd.page).toContain('| Evidence built by | the Test evidence job of [CD run 1]');
    expect(local.page).toContain('| Evidence built by | built on a local machine, not in CI |');
  });

  it('gives the same bytes whatever the file modes and umask of the machine', () => {
    const lax = summarized();
    const strict = summarized();
    // One tree as a machine with umask 002 leaves it, the other as umask 077 would.
    const walk = (dir: string, file: number, folder: number) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const target = join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(target, file, folder);
          chmodSync(target, folder);
        } else chmodSync(target, file);
      }
    };
    walk(lax, 0o664, 0o775);
    walk(strict, 0o600, 0o700);
    const a = pack({ dir: lax, out: temp() });
    const b = pack({ dir: strict, out: temp() });
    expect(b.sha256).toBe(a.sha256);
    expect(b.contentSha256).toBe(a.contentSha256);
    const listing = spawnSync('tar', ['-tvzf', a.bundle], { encoding: 'utf8' }).stdout.trim().split('\n');
    expect(listing.every((line: string) => /^-rw-r--r-- 0\/0 /.test(line) || /^drwxr-xr-x 0\/0 /.test(line))).toBe(
      true
    );
  });

  it('gives the content sha256 as the sha256 of the uncompressed archive', () => {
    const result = pack({ dir: summarized(), out: temp() });
    const tar = gunzipSync(readFileSync(result.bundle));
    expect(createHash('sha256').update(tar).digest('hex')).toBe(result.contentSha256);
  });

  it('lists every file in SHA256SUMS, and the list checks out after unpacking', () => {
    const out = temp();
    const { bundle } = pack({ dir: summarized(), out });
    const unpacked = temp();
    expect(spawnSync('tar', ['-xzf', bundle, '-C', unpacked]).status).toBe(0);
    const check = spawnSync('sha256sum', ['-c', 'SHA256SUMS'], { cwd: unpacked, encoding: 'utf8' });
    expect(check.status).toBe(0);
    expect(readFileSync(join(unpacked, 'SHA256SUMS'), 'utf8')).toContain('  ci/test-job.raw.log');
  });

  it('is reproducible: packing the same directory twice gives the same bytes', () => {
    const dir = summarized();
    expect(pack({ dir, out: temp() }).sha256).toBe(pack({ dir, out: temp() }).sha256);
  });

  it('refuses to pack a token, also inside a gzip archive', () => {
    const dir = summarized();
    writeFileSync(join(dir, 'packages', 'extra.tgz'), gzipSync(Buffer.from(`package/x.js const t = "${fakeToken()}"`)));
    expect(() => pack({ dir, out: temp() })).toThrow(
      'refusing to pack: packages/extra.tgz: looks like it holds a GitHub token'
    );
  });

  it('refuses a directory that was not summarized', () => {
    const dir = makeEvidence();
    dirs.push(dir);
    expect(() => pack({ dir, out: temp() })).toThrow(/run summarize\.mjs first/);
  });
});

describe('findTokens', () => {
  it('finds the documented token formats', () => {
    expect(findTokens(`a ${fakeToken()} b`)).toEqual([expect.objectContaining({ name: 'GitHub token' })]);
    expect(findTokens(`${'github' + '_pat_'}${'C'.repeat(30)}`)).toEqual([
      expect.objectContaining({ name: 'GitHub fine-grained token' })
    ]);
    expect(findTokens(`${'np' + 'm_'}${'D'.repeat(36)}`)).toEqual([expect.objectContaining({ name: 'npm token' })]);
  });

  it('does not flag ordinary text that merely starts like a token', () => {
    expect(findTokens('dependabot/npm_and_yarn/fast-uri-3.1.9 ghp_short npm_config_cache')).toEqual([]);
  });
});
