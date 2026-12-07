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

import { countCases, parseJunit } from '../../evidence/junit.mjs';

describe('parseJunit', () => {
  it('reads each test case with its suite, name and status', () => {
    const xml = [
      '<?xml version="1.0" encoding="UTF-8" ?>',
      '<testsuites name="vitest tests" tests="4">',
      '  <testsuite name="test/a.test.ts">',
      '    <testcase classname="test/a.test.ts" name="group &gt; passes" time="0.1"></testcase>',
      '    <testcase classname="test/a.test.ts" name="fails" time="0.1"><failure message="a &lt; b">a &gt; b</failure></testcase>',
      '    <testcase classname="test/a.test.ts" name="errs"><error message="boom"/><system-out>x &amp; y</system-out></testcase>',
      '    <testcase classname="test/a.test.ts" name="later"><skipped/></testcase>',
      '    <testcase classname="test/a.test.ts" name="self-closing"/>',
      '  </testsuite>',
      '</testsuites>'
    ].join('\n');
    expect(parseJunit(xml)).toEqual([
      { suite: 'test/a.test.ts', name: 'group > passes', status: 'passed' },
      { suite: 'test/a.test.ts', name: 'fails', status: 'failed' },
      { suite: 'test/a.test.ts', name: 'errs', status: 'error' },
      { suite: 'test/a.test.ts', name: 'later', status: 'skipped' },
      { suite: 'test/a.test.ts', name: 'self-closing', status: 'passed' }
    ]);
    expect(countCases(parseJunit(xml))).toEqual({ total: 5, passed: 2, failed: 1, error: 1, skipped: 1 });
  });

  it('keeps two cases with the same name as two cases', () => {
    const xml =
      '<testsuites><testsuite><testcase classname="f" name="same"/><testcase classname="f" name="same"/></testsuite></testsuites>';
    expect(parseJunit(xml)).toHaveLength(2);
  });

  it.each([
    ['an unclosed element', '<testsuites><testsuite>', /unclosed <testsuite>/],
    ['a stray closing tag', '<testsuites></testsuite>', /unexpected <\/testsuite>/],
    ['another root element', '<html></html>', /unexpected root <html>/],
    ['no root element', '', /no <testsuites> or <testsuite> element/],
    ['a bare < in text', '<testsuites><testsuite>a < b</testsuite></testsuites>', /malformed XML/],
    ['an unknown entity', '<testsuites><testcase classname="&nope;" name="x"/></testsuites>', /unknown XML entity/]
  ])('rejects %s', (_, xml, message) => {
    expect(() => parseJunit(xml)).toThrow(message);
  });
});
