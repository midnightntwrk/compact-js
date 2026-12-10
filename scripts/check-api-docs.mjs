#!/usr/bin/env node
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

// Fails when the committed `docs/api` no longer matches what TypeDoc would generate from the
// source. `docs/api` is generated output that is nonetheless committed, so nothing else would
// notice it going stale: a PR that changes a TSDoc block and not the reference leaves the two
// disagreeing, and the reference is the half a reader trusts.
//
// TypeDoc's output is deterministic for a given source tree, so a plain recursive compare is a
// sound test. Source links are pinned to `main` rather than a commit SHA, which is what keeps
// that true across commits.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const committed = join(repoRoot, 'docs', 'api');

const walk = (root, base = root, out = new Map()) => {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) walk(path, base, out);
    else out.set(relative(base, path), readFileSync(path, 'utf8'));
  }
  return out;
};

let generated;
const scratch = mkdtempSync(join(tmpdir(), 'compact-js-api-'));
try {
  execFileSync('yarn', ['typedoc', '--out', scratch], { cwd: repoRoot, stdio: 'pipe' });
  generated = walk(scratch);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

let present;
try {
  statSync(committed);
  present = walk(committed);
} catch {
  console.error("docs/api is missing entirely. Run `yarn docs` and commit the result.");
  process.exit(1);
}

const missing = [...generated.keys()].filter((f) => !present.has(f));
const extra = [...present.keys()].filter((f) => !generated.has(f));
const changed = [...generated.keys()].filter((f) => present.has(f) && present.get(f) !== generated.get(f));

if (missing.length === 0 && extra.length === 0 && changed.length === 0) {
  console.log(`docs/api is up to date (${generated.size} files).`);
  process.exit(0);
}

console.error('docs/api is out of date with the source. Run `yarn docs` and commit the result.\n');
for (const [label, files] of [['missing', missing], ['no longer generated', extra], ['changed', changed]]) {
  if (files.length !== 0) {
    console.error(`  ${label} (${files.length}):`);
    for (const f of files.slice(0, 20)) console.error(`    ${f}`);
    if (files.length > 20) console.error(`    … and ${files.length - 20} more`);
  }
}
process.exit(1);
