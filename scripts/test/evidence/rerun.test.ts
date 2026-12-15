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

// rerun.sh and reproduce.sh with a fake `docker` on PATH: what reaches the container, and what a
// reader is told when GitHub's anonymous rate limit stops the run. No container is started.

import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const rerun = resolve(here, '../../evidence/rerun.sh');
const reproduce = resolve(here, '../../evidence/reproduce.sh');
const SECRET = 'not-a-real-token-value-1234';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

// Records its arguments and whether GITHUB_TOKEN reached it (never the value), writes the given
// test log into the directory mounted as /out, and exits with the given status.
const FAKE_DOCKER = `#!/usr/bin/env bash
printf '%s\\n' "$@" > "$FAKE_DIR/args"
if [[ -n "\${GITHUB_TOKEN:-}" && "$GITHUB_TOKEN" == "$EXPECTED_TOKEN" ]]; then echo token-passed > "$FAKE_DIR/token"; else echo no-token > "$FAKE_DIR/token"; fi
out=''
for arg in "$@"; do [[ "$arg" == *:/out ]] && out=\${arg%:/out}; done
printf '%s\\n' "$FAKE_LOG" > "$out/test.log"
exit "$FAKE_STATUS"
`;

const setup = () => {
  const root = mkdtempSync(join(tmpdir(), 'rerun-test-'));
  dirs.push(root);
  mkdirSync(join(root, 'bin'));
  writeFileSync(join(root, 'bin', 'docker'), FAKE_DOCKER);
  chmodSync(join(root, 'bin', 'docker'), 0o755);
  mkdirSync(join(root, 'tree'));
  writeFileSync(join(root, 'tree', '.nvmrc'), '24.18.0\n');
  return root;
};

const run = (root: string, args: string[], env: Record<string, string> = {}, log = 'all good', status = '0') =>
  spawnSync('bash', [rerun, ...args, join(root, 'tree'), join(root, 'out')], {
    encoding: 'utf8',
    env: {
      PATH: `${join(root, 'bin')}:${process.env.PATH}`,
      HOME: root,
      FAKE_DIR: root,
      FAKE_LOG: log,
      FAKE_STATUS: status,
      EXPECTED_TOKEN: SECRET,
      ...env
    }
  });

const args = (root: string) => readFileSync(join(root, 'args'), 'utf8').split('\n');

describe('rerun.sh', () => {
  it('passes no token into the container by default, even when the shell has one', () => {
    const root = setup();
    const result = run(root, [], { GITHUB_TOKEN: SECRET });
    expect(result.status).toBe(0);
    expect(args(root)).not.toContain('GITHUB_TOKEN');
    expect(args(root).join(' ')).not.toContain(SECRET);
  });

  it('passes the named variable in as GITHUB_TOKEN, by name only, and never prints it', () => {
    const root = setup();
    const result = run(root, ['--github-token-env', 'MY_TOKEN'], { MY_TOKEN: SECRET });
    expect(result.status).toBe(0);
    expect(args(root)).toEqual(expect.arrayContaining(['-e', 'GITHUB_TOKEN', 'EVIDENCE_TOKEN_OPT_IN=1']));
    expect(args(root).join(' ')).not.toContain(SECRET);
    expect(readFileSync(join(root, 'token'), 'utf8').trim()).toBe('token-passed');
    expect(`${result.stdout}${result.stderr}`).not.toContain(SECRET);
    expect(result.stdout).toContain('rerun.sh: passing $MY_TOKEN into the container as GITHUB_TOKEN, as asked');
  });

  it.each([
    [['--github-token-env', 'not a name'], {}, "takes the name of an environment variable, not 'not a name'"],
    [['--github-token-env', 'UNSET_TOKEN'], {}, '--github-token-env UNSET_TOKEN: that variable is not set or is empty'],
    [['--token', 'x'], {}, 'unknown option --token']
  ])('refuses %j', (extra, env, message) => {
    const root = setup();
    const result = run(root, extra as string[], env as Record<string, string>);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain(message);
  });

  it('explains GitHub’s anonymous rate limit when the run stops on it', () => {
    const root = setup();
    const log =
      'Error downloading https://api.github.com/repos/LFDT-Minokawa/compact/releases/tags/compactc-v0.37.0 403 rate limit exceeded';
    const result = run(root, [], {}, log, '1');
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('rerun.sh: the test run stopped at a GitHub download.');
    expect(result.stderr).toContain('wait up to an hour');
    expect(result.stderr).toContain('--github-token-env GITHUB_TOKEN');
  });

  it('says nothing about the rate limit when the run failed for another reason', () => {
    const root = setup();
    const result = run(root, [], {}, 'a test failed', '1');
    expect(result.status).toBe(1);
    expect(result.stderr).not.toContain('rate limit');
  });
});

describe('reproduce.sh', () => {
  it('refuses a token switch without a set variable, before doing anything', () => {
    const result = spawnSync('bash', [reproduce, '6.1.0', '--github-token-env', 'UNSET_TOKEN'], {
      encoding: 'utf8',
      env: { PATH: process.env.PATH }
    });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('--github-token-env needs the name of a set, non-empty environment variable');
  });
});
