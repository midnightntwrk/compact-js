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

import { describe, expect, it } from 'vitest';

import { checkReadme, readBundle, readSignoff, versionOf } from '../../evidence/signoff.mjs';
import { README_MARKER } from '../../evidence/summarize.mjs';

const SHA = 'd'.repeat(64);
const readme = (signoff: string, sha = SHA) =>
  [
    README_MARKER,
    '',
    '# compact-js Test Execution and Report Summary - 9.9.9',
    '',
    `**QA sign-off:** ${signoff}`,
    '',
    '*QA: replace the line above with `**QA sign-off:** ✅ Approved` or `**QA sign-off:** ❌ Not approved — <reason>`.*',
    '',
    `Everything this page reports is in the evidence bundle [\`test-evidence-v9.9.9.tar.gz\`](https://example.invalid/b), sha256 \`${sha}\`, attached to the three Releases.`
  ].join('\n');
const FILE = 'qa/tests/evidence/9.9.9/README.md';
const allMatch = () => `sha256:${SHA}`;

describe('readSignoff', () => {
  it.each([
    ['⏳ Awaiting QA', 'awaiting'],
    ['✅ Approved', 'approved'],
    ['❌ Not approved — two tests skipped without a reason', 'not-approved']
  ])('reads "%s" as %s', (line, state) => {
    expect(readSignoff(readme(line)).state).toBe(state);
  });

  it.each([['✅ approved'], ['❌ Not approved'], ['❌ Not approved — '], ['Approved'], ['']])(
    'rejects "%s"',
    (line) => {
      expect(readSignoff(readme(line)).state).toBe('invalid');
    }
  );

  it('rejects a README with two sign-off lines', () => {
    expect(readSignoff(`${readme('✅ Approved')}\n**QA sign-off:** ✅ Approved`)).toMatchObject({
      state: 'invalid',
      detail: '2 sign-off lines, expected 1'
    });
  });

  it('recognises a hand-made README from before CD wrote them', () => {
    expect(readSignoff('# compact-js QA ... 3.0.2\n\n| QA Sign-off | ✅ Approved |').state).toBe('not-generated');
  });
});

describe('readBundle and versionOf', () => {
  it('read the bundle line and the folder version', () => {
    expect(readBundle(readme('✅ Approved'))).toEqual({
      name: 'test-evidence-v9.9.9.tar.gz',
      url: 'https://example.invalid/b',
      sha256: SHA
    });
    expect(versionOf(FILE)).toBe('9.9.9');
  });
});

describe('checkReadme', () => {
  it('passes an approved README whose sha256 matches all three releases', () => {
    expect(checkReadme({ readme: readme('✅ Approved'), file: FILE, assetDigest: allMatch }).ok).toBe(true);
  });

  it('passes a not-approved README: the record is kept', () => {
    expect(
      checkReadme({ readme: readme('❌ Not approved — flaky era 8 run'), file: FILE, assetDigest: allMatch }).ok
    ).toBe(true);
  });

  it('fails a README that tells the reader to check out main', () => {
    const withMain = `${readme('✅ Approved')}\n\n\`\`\`bash\ngit checkout main\nscripts/evidence/reproduce.sh 9.9.9\n\`\`\``;
    expect(checkReadme({ readme: withMain, file: FILE, assetDigest: allMatch })).toEqual({
      ok: false,
      messages: [`${FILE}: tells the reader to check out main, which moves; the command must name a commit`]
    });
  });

  it('fails while QA has not signed off', () => {
    expect(checkReadme({ readme: readme('⏳ Awaiting QA'), file: FILE, assetDigest: allMatch })).toEqual({
      ok: false,
      messages: [`${FILE}: QA has not signed off yet (⏳ Awaiting QA)`]
    });
  });

  it('fails when a release has another bundle, or none', () => {
    const digests: Record<string, string | undefined> = {
      '@midnightntwrk/compact-js@9.9.9': `sha256:${SHA}`,
      '@midnightntwrk/compact-js-node@9.9.9': `sha256:${'e'.repeat(64)}`,
      '@midnightntwrk/compact-js-command@9.9.9': undefined
    };
    const { ok, messages } = checkReadme({
      readme: readme('✅ Approved'),
      file: FILE,
      assetDigest: (tag: string) => digests[tag]
    });
    expect(ok).toBe(false);
    expect(messages).toEqual([
      `${FILE}: release @midnightntwrk/compact-js-node@9.9.9 has digest sha256:${'e'.repeat(64)} for test-evidence-v9.9.9.tar.gz, but the README says sha256:${SHA}`,
      `${FILE}: release @midnightntwrk/compact-js-command@9.9.9 has no asset for test-evidence-v9.9.9.tar.gz, but the README says sha256:${SHA}`
    ]);
  });

  it('lists a hand-made README without checking it', () => {
    expect(
      checkReadme({ readme: '# 3.0.2', file: 'qa/tests/evidence/3.0.2/README.md', assetDigest: allMatch })
    ).toEqual({
      ok: true,
      messages: [
        'qa/tests/evidence/3.0.2/README.md: hand-made evidence from before CD wrote it; its sign-off is not checked'
      ]
    });
  });
});
