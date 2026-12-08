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
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import { evidenceLine, withEvidenceLine } from '../../evidence/link.mjs';
import { README_MARKER } from '../../evidence/summarize.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const LINE = '**QA test evidence:** [x](https://example.invalid) — QA sign-off: ✅ Approved';
const BLOCK = `<!-- qa-test-evidence -->\n${LINE}\n<!-- /qa-test-evidence -->`;

describe('withEvidenceLine', () => {
  it('turns an empty body into the evidence block alone', () => {
    expect(withEvidenceLine('', LINE)).toBe(`${BLOCK}\n`);
  });

  it('appends after a blank line and leaves the rest of the body as it was', () => {
    expect(withEvidenceLine('### Minor Changes\n\n- a change', LINE)).toBe(
      `### Minor Changes\n\n- a change\n\n${BLOCK}\n`
    );
    expect(withEvidenceLine('- a change\n', LINE)).toBe(`- a change\n\n${BLOCK}\n`);
  });

  it('replaces the block in place on a re-run, changing nothing else', () => {
    const once = withEvidenceLine('- a change\n', 'old line');
    expect(withEvidenceLine(`${once}trailing text\n`, LINE)).toBe(`- a change\n\n${BLOCK}\ntrailing text\n`);
    expect(withEvidenceLine(withEvidenceLine('- a change\n', LINE), LINE)).toBe(withEvidenceLine('- a change\n', LINE));
  });
});

describe('evidenceLine', () => {
  it('points at the README at the merge commit, at the package section', () => {
    expect(
      evidenceLine({
        repo: 'o/r',
        sha: 'f'.repeat(40),
        version: '9.9.9',
        pkg: 'compact-js-node',
        signoff: '✅ Approved'
      })
    ).toBe(
      `**QA test evidence:** [\`compact-js-node\` 9.9.9](https://github.com/o/r/blob/${'f'.repeat(40)}/qa/tests/evidence/9.9.9/README.md#compact-js-node) — QA sign-off: ✅ Approved`
    );
  });
});

describe('link.mjs on the command line', () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });
  const run = (signoff: string, body: string | null) => {
    const root = mkdtempSync(join(tmpdir(), 'link-test-'));
    dirs.push(root);
    const file = join(root, 'qa/tests/evidence/9.9.9/README.md');
    spawnSync('mkdir', ['-p', dirname(file)]);
    writeFileSync(file, `${README_MARKER}\n\n**QA sign-off:** ${signoff}\n`);
    return spawnSync(
      process.execPath,
      [
        resolve(here, '../../evidence/link.mjs'),
        '--readme',
        file,
        '--repo',
        'o/r',
        '--sha',
        'f'.repeat(40),
        '--package',
        'compact-js'
      ],
      { input: JSON.stringify({ body }), encoding: 'utf8' }
    );
  };

  it('refuses while the README awaits QA', () => {
    const result = run('⏳ Awaiting QA', 'x');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('QA has not signed off yet; not linking');
  });

  it('writes the new body for a signed-off README, also when the release has no body', () => {
    const result = run('❌ Not approved — reason', null);
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(
      /^<!-- qa-test-evidence -->\n\*\*QA test evidence:\*\* .* — QA sign-off: ❌ Not approved — reason\n<!-- \/qa-test-evidence -->\n$/
    );
  });
});
