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

import { decide } from '../../evidence/guard.mjs';
import { README_MARKER } from '../../evidence/summarize.mjs';

const OLD = 'a'.repeat(64);
const NEW = 'b'.repeat(64);
const readme = (signoff: string, sha: string) =>
  [
    README_MARKER,
    '',
    `**QA sign-off:** ${signoff}`,
    '',
    `Everything this page reports is in the evidence bundle [\`test-evidence-v9.9.9.tar.gz\`](https://example.invalid/b), sha256 \`${sha}\`, attached to the three Releases.`
  ].join('\n');

describe('decide', () => {
  it('goes ahead when main has no evidence and there is no branch', () => {
    expect(decide({ sha256: NEW, replaceSigned: false })).toEqual({
      proceed: true,
      updateBranch: true,
      replacing: false,
      previous: '',
      messages: []
    });
  });

  it('uploads nothing and opens no pull request when main already has this bundle, signed', () => {
    const result = decide({ mainReadme: readme('✅ Approved', NEW), sha256: NEW, replaceSigned: false });
    expect(result).toMatchObject({ proceed: false, updateBranch: false });
    expect(result.messages).toEqual([
      `main already has this bundle (sha256 ${NEW}) as evidence signed "✅ Approved": nothing to upload, no pull request`
    ]);
  });

  it('stops when main has signed evidence with another bundle', () => {
    expect(() =>
      decide({ mainReadme: readme('❌ Not approved — flaky', OLD), sha256: NEW, replaceSigned: false })
    ).toThrow(
      `main has evidence signed "❌ Not approved — flaky" for this version, with bundle sha256 ${OLD}, and this run made ${NEW}. Signed evidence is not replaced: to replace it on purpose, run evidence-backfill with replace-signed-evidence.`
    );
  });

  it('protects hand-made evidence on main the same way', () => {
    expect(() =>
      decide({ mainReadme: '# compact-js 3.0.2\n| QA Sign-off | ✅ Approved |', sha256: NEW, replaceSigned: false })
    ).toThrow(/^main has hand-made evidence for this version/);
  });

  it('replaces signed evidence only when asked, and says what it replaces', () => {
    expect(decide({ mainReadme: readme('✅ Approved', OLD), sha256: NEW, replaceSigned: true })).toMatchObject({
      proceed: true,
      replacing: true,
      previous: `evidence signed "✅ Approved", bundle sha256 ${OLD}`
    });
  });

  it('treats a README on main that still awaits QA as unsigned', () => {
    expect(decide({ mainReadme: readme('⏳ Awaiting QA', OLD), sha256: NEW, replaceSigned: false })).toMatchObject({
      proceed: true,
      replacing: false
    });
  });

  it('leaves an open branch, and the sign-off on it, alone when the bundle is the same', () => {
    const result = decide({ branchReadme: readme('✅ Approved', NEW), sha256: NEW, replaceSigned: false });
    expect(result).toMatchObject({ proceed: true, updateBranch: false });
    expect(result.messages).toEqual([
      `the evidence branch already holds bundle sha256 ${NEW}: the branch and its sign-off line are left as they are`
    ]);
  });

  it('takes the content sha256 as the identity when both sides name one, whatever the .tar.gz digest', () => {
    const withContent = (signoff: string, sha: string, content: string) =>
      `${readme(signoff, sha)} Its content sha256 (the sha256 of the uncompressed archive) is \`${content}\`: that one is the same.`;
    const content = 'e'.repeat(64);
    expect(
      decide({
        mainReadme: withContent('✅ Approved', OLD, content),
        sha256: NEW,
        contentSha256: content,
        replaceSigned: false
      })
    ).toMatchObject({ proceed: false });
    expect(() =>
      decide({
        mainReadme: withContent('✅ Approved', NEW, content),
        sha256: NEW,
        contentSha256: 'f'.repeat(64),
        replaceSigned: false
      })
    ).toThrow(/^main has evidence signed/);
  });

  it('updates an open branch when the bundle changed', () => {
    expect(decide({ branchReadme: readme('✅ Approved', OLD), sha256: NEW, replaceSigned: false })).toMatchObject({
      proceed: true,
      updateBranch: true
    });
  });
});
