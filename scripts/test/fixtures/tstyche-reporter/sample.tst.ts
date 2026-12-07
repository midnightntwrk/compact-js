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

// Fixture for `scripts/test/tstycheJunitReporter.test.ts`: one test of every outcome, including a
// deliberate failure. Not part of any package's type tests.
import { describe, expect, test } from 'tstyche';

describe('a group', () => {
  test('passes', () => {
    expect<string>().type.toBe<string>();
  });

  test('fails on purpose', () => {
    expect<string>().type.toBe<number>();
  });
});

test.skip('is skipped', () => {
  expect<string>().type.toBe<string>();
});

test.todo('is still to do');

test('passes at the top level', () => {
  expect<number>().type.toBe<number>();
});
