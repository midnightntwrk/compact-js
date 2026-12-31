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

import { Command, HelpDoc, ValidationError } from '@effect/cli';
import { FileSystem } from '@effect/platform';
import { describe, it } from '@effect/vitest';
import { circuitCommand, deployCommand } from '@midnightntwrk/compact-js-command/effect';
import { Effect } from 'effect';
import { afterEach, vi } from 'vitest';

import { ensureRemovePath } from './cleanup.js';
import { useConfigFixture } from './configFixture.js';
import * as MockConsole from './MockConsole.js';
import { testLayer } from './testLayer.js';

const CONTRACT_DIR = resolve(import.meta.dirname, '../contract/counter');
const COUNTER_CONFIG_FILEPATH = useConfigFixture(resolve(CONTRACT_DIR, 'contract.config.ts'), 'coin-key-length');
const SHORT_KEY_CONFIG_FILEPATH = useConfigFixture(resolve(CONTRACT_DIR, 'contract.config.ts'), 'short-coin-key');
writeFileSync(
  SHORT_KEY_CONFIG_FILEPATH,
  readFileSync(SHORT_KEY_CONFIG_FILEPATH, 'utf8').replace(/coinPublic: '[0-9a-f]+'/, "coinPublic: 'abcd'")
);
const COUNTER_STATE_FILEPATH = resolve(CONTRACT_DIR, 'state.bin');
const COUNTER_PS_FILEPATH = resolve(CONTRACT_DIR, 'coin_key_length_ps.json');
const COUNTER_ADDRESS = '0a2d0e34db258f640dc2ec410fb0e4eea9cd6f9661ba6a86f0c35a708e1b811a';

// The option is checked before the configuration is read, so reaching this path means the key was accepted.
const MISSING_CONFIG_FILEPATH = resolve(CONTRACT_DIR, 'no-such-contract.config.ts');

const deploy = (configFilePath: string, ...options: string[]) =>
  Command.run(deployCommand, { name: 'deploy', version: '0.0.0' })([
    'node', 'deploy.ts',
    '-c', configFilePath,
    ...options
  ]);

const deployWithFlag = (coinPublic: string) => deploy(MISSING_CONFIG_FILEPATH, '--coin-public', coinPublic);

describe('coin public key length', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.effect.each([2, 31, 33])('rejects a --coin-public of %i bytes while parsing', (byteLength) =>
    Effect.gen(function* () {
      const error = yield* deployWithFlag('ab'.repeat(byteLength)).pipe(Effect.flip);

      expect(ValidationError.isValidationError(error)).toBe(true);
      expect(HelpDoc.toAnsiText((error as ValidationError.InvalidValue).error)).toContain(
        `coin-public must be 32 bytes long, but has ${byteLength}`
      );
      expect(yield* MockConsole.getLines({ stripAnsi: true })).toStrictEqual([]);
    }).pipe(Effect.provide(testLayer))
  );

  it.effect.each(['ab', 'AB'])('accepts a --coin-public of 32 bytes of %s', (byte) =>
    Effect.gen(function* () {
      yield* deployWithFlag(byte.repeat(32));

      expect((yield* MockConsole.getLines({ stripAnsi: true })).join('\n')).toContain('Error loading configuration');
    }).pipe(Effect.provide(testLayer))
  );

  it.effect(
    'names the key when KEYS_COIN_PUBLIC is the wrong length for a deploy',
    () =>
      Effect.gen(function* () {
        vi.stubEnv('KEYS_COIN_PUBLIC', 'abcd');

        yield* deploy(COUNTER_CONFIG_FILEPATH);

        expect((yield* MockConsole.getLines({ stripAnsi: true })).join('\n')).toContain(
          'The coin public key must be 32 bytes long, but has 2'
        );
      }).pipe(Effect.provide(testLayer)),
    30_000
  );

  it.effect(
    'names the key when keys.coinPublic is the wrong length in the configuration file',
    () =>
      Effect.gen(function* () {
        yield* deploy(SHORT_KEY_CONFIG_FILEPATH);

        expect((yield* MockConsole.getLines({ stripAnsi: true })).join('\n')).toContain(
          'The coin public key must be 32 bytes long, but has 2'
        );
      }).pipe(Effect.provide(testLayer)),
    30_000
  );

  it.effect(
    'names the key when KEYS_COIN_PUBLIC is the wrong length for a circuit',
    () =>
      Effect.gen(function* () {
        vi.stubEnv('KEYS_COIN_PUBLIC', 'abcd');
        const fs = yield* FileSystem.FileSystem;
        yield* fs.writeFileString(COUNTER_PS_FILEPATH, JSON.stringify({ count: 100 }));

        yield* Command.run(circuitCommand, { name: 'circuit', version: '0.0.0' })([
          'node', 'circuit.ts',
          '-c', COUNTER_CONFIG_FILEPATH,
          '--input', COUNTER_STATE_FILEPATH,
          '--input-ps', COUNTER_PS_FILEPATH,
          COUNTER_ADDRESS, 'increment'
        ]);

        expect((yield* MockConsole.getLines({ stripAnsi: true })).join('\n')).toContain(
          'The coin public key must be 32 bytes long, but has 2'
        );
      }).pipe(Effect.ensuring(ensureRemovePath(COUNTER_PS_FILEPATH)), Effect.provide(testLayer)),
    30_000
  );
});
