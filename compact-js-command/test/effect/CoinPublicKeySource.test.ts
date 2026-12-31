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

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { Command } from '@effect/cli';
import { FileSystem } from '@effect/platform';
import { describe, it } from '@effect/vitest';
import { circuitCommand, deployCommand } from '@midnightntwrk/compact-js-command/effect';
import { Effect } from 'effect';
import { afterEach, beforeEach, vi } from 'vitest';

import { ensureRemovePath } from './cleanup.js';
import { useConfigFixture } from './configFixture.js';
import * as MockConsole from './MockConsole.js';
import { testLayer } from './testLayer.js';

const CONTRACT_DIR = resolve(import.meta.dirname, '../contract/counter');
const CONFIG_FILEPATH = useConfigFixture(resolve(CONTRACT_DIR, 'contract.config.ts'), 'coin-key-source');
const BAD_KEY_CONFIG_FILEPATH = useConfigFixture(resolve(CONTRACT_DIR, 'contract.config.ts'), 'bad-coin-key');
writeFileSync(
  BAD_KEY_CONFIG_FILEPATH,
  readFileSync(BAD_KEY_CONFIG_FILEPATH, 'utf8').replace(/coinPublic: '[0-9a-f]+'/, "coinPublic: 'not-a-key'")
);
const STATE_FILEPATH = resolve(CONTRACT_DIR, 'state.bin');
const PS_FILEPATH = resolve(CONTRACT_DIR, 'coin_key_source_ps.json');
const OUTPUT_FILEPATHS = ['bin', 'ps.json', 'zswap.json'].map((name) =>
  resolve(CONTRACT_DIR, `output_coin_key_source.${name}`)
);
const ADDRESS = '0a2d0e34db258f640dc2ec410fb0e4eea9cd6f9661ba6a86f0c35a708e1b811a';
const HEX_EXPECTED = 'The coin public key must be 64 hex digits, without a 0x prefix';

const output = MockConsole.getLines({ stripAnsi: true }).pipe(Effect.map((lines) => lines.join('\n')));

const deploy = (configFilePath: string, ...options: string[]) =>
  Command.run(deployCommand, { name: 'deploy', version: '0.0.0' })([
    'node', 'deploy.ts',
    '-c', configFilePath,
    '--output', OUTPUT_FILEPATHS[0]!,
    '--output-ps', OUTPUT_FILEPATHS[1]!,
    '--output-zswap', OUTPUT_FILEPATHS[2]!,
    ...options
  ]).pipe(Effect.ensuring(Effect.forEach(OUTPUT_FILEPATHS, ensureRemovePath)));

describe('coin public key source', () => {
  beforeEach(() => {
    vi.stubEnv('KEYS_COIN_PUBLIC', undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.effect.each(['', 'a'.repeat(63), `0x${'ab'.repeat(32)}`, 'not-a-key'])(
    "names KEYS_COIN_PUBLIC when it is '%s'",
    (coinPublicKey) =>
      Effect.gen(function* () {
        vi.stubEnv('KEYS_COIN_PUBLIC', coinPublicKey);
        yield* deploy(CONFIG_FILEPATH);

        const reported = yield* output;
        expect(reported).toContain('the coin public key from KEYS_COIN_PUBLIC cannot be used');
        expect(reported).toContain(HEX_EXPECTED);
      }).pipe(Effect.provide(testLayer)),
    30_000
  );

  it.effect(
    'names the configuration file when the key comes from there',
    () =>
      Effect.gen(function* () {
        yield* deploy(BAD_KEY_CONFIG_FILEPATH);

        const reported = yield* output;
        expect(reported).toContain(
          `the coin public key from keys.coinPublic in '${BAD_KEY_CONFIG_FILEPATH}' cannot be used`
        );
        expect(reported).toContain(HEX_EXPECTED);
      }).pipe(Effect.provide(testLayer)),
    30_000
  );

  it.effect(
    'names KEYS_COIN_PUBLIC for a circuit',
    () =>
      Effect.gen(function* () {
        vi.stubEnv('KEYS_COIN_PUBLIC', 'abcd');
        const fs = yield* FileSystem.FileSystem;
        yield* fs.writeFileString(PS_FILEPATH, JSON.stringify({ count: 100 }));

        yield* Command.run(circuitCommand, { name: 'circuit', version: '0.0.0' })([
          'node', 'circuit.ts',
          '-c', CONFIG_FILEPATH,
          '--input', STATE_FILEPATH,
          '--input-ps', PS_FILEPATH,
          ADDRESS, 'increment'
        ]);

        expect(yield* output).toContain(
          'Failed to invoke circuit: the coin public key from KEYS_COIN_PUBLIC cannot be used'
        );
      }).pipe(Effect.ensuring(ensureRemovePath(PS_FILEPATH)), Effect.provide(testLayer)),
    30_000
  );

  it.effect(
    'does not complain about a bad key that --coin-public replaces',
    () =>
      Effect.gen(function* () {
        vi.stubEnv('KEYS_COIN_PUBLIC', 'not-a-key');
        yield* deploy(BAD_KEY_CONFIG_FILEPATH, '--coin-public', 'ab'.repeat(32));

        expect(yield* output).toBe('');
      }).pipe(Effect.provide(testLayer)),
    30_000
  );
});
