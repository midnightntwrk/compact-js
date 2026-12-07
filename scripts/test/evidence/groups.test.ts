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

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { EXPECTED_GROUPS, expectedGroups } from '../../evidence/groups.mjs';
import { commandScripts, compactJsScripts } from './fixture';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A source folder with the given package.json files (a string is written as is). */
const source = (manifests: Record<string, object | string> = {}) => {
  const dir = mkdtempSync(join(tmpdir(), 'groups-test-'));
  dirs.push(dir);
  for (const [pkg, manifest] of Object.entries(manifests)) {
    mkdirSync(join(dir, pkg), { recursive: true });
    writeFileSync(join(dir, pkg, 'package.json'), typeof manifest === 'string' ? manifest : JSON.stringify(manifest));
  }
  return dir;
};
const ids = (dir: string) => expectedGroups(dir).map((g: { id: string }) => g.id);
const ERA10 = ['compact-js/era-10/vitest', 'compact-js-command/era-10/vitest'];

describe('expectedGroups', () => {
  it('expects every group from a source whose packages have the era 10 scripts', () => {
    const dir = source({
      'compact-js': { scripts: compactJsScripts() },
      'compact-js-command': { scripts: commandScripts() }
    });
    expect(ids(dir)).toEqual(EXPECTED_GROUPS.map((g: { id: string }) => g.id));
  });

  it('leaves out both era 10 groups for a source made before them, and nothing else', () => {
    const got = ids(
      source({
        'compact-js': { scripts: compactJsScripts({ era10: false }) },
        'compact-js-command': { scripts: commandScripts({ era10: false }) }
      })
    );
    for (const id of ERA10) expect(got).not.toContain(id);
    expect(got).toHaveLength(EXPECTED_GROUPS.length - 2);
  });

  it('decides per package: the library had era 10 before the CLI did', () => {
    const got = ids(
      source({
        'compact-js': { scripts: compactJsScripts() },
        'compact-js-command': { scripts: commandScripts({ era10: false }) }
      })
    );
    expect(got).toContain('compact-js/era-10/vitest');
    expect(got).not.toContain('compact-js-command/era-10/vitest');
  });

  it('keeps the groups when a package.json is missing or not readable', () => {
    for (const id of ERA10) expect(ids(source())).toContain(id);
    const broken = source({ 'compact-js': '{ not json', 'compact-js-command': '{ not json' });
    for (const id of ERA10) expect(ids(broken)).toContain(id);
  });
});
