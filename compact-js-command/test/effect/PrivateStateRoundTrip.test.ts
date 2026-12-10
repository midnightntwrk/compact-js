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

import { resolve } from 'node:path';

import { Command } from '@effect/cli';
import { FileSystem } from '@effect/platform';
import { describe, it } from '@effect/vitest';
import { circuitCommand, deployCommand } from '@midnightntwrk/compact-js-command/effect';
import { Effect } from 'effect';

import { ensureRemovePath } from './cleanup.js';
import { useConfigFixture } from './configFixture.js';
import * as MockConsole from './MockConsole.js';
import { testLayer } from './testLayer.js';

// Test files run in parallel, so each owns a distinct path for every artefact it writes.
const UNDEFINED_PS_CONFIG_FILEPATH = useConfigFixture(
  resolve(import.meta.dirname, '../contract/counter/undefinedPrivateState.config.ts'),
  'psRoundTrip'
);
const DEPLOY_OUTPUT_FILEPATH = resolve(import.meta.dirname, '../contract/counter/roundtrip_deploy.bin');
const DEPLOY_OUTPUT_OC_FILEPATH = resolve(import.meta.dirname, '../contract/counter/roundtrip_deploy_onchain.bin');
const DEPLOY_OUTPUT_PS_FILEPATH = resolve(import.meta.dirname, '../contract/counter/roundtrip_deploy.ps.json');
const DEPLOY_OUTPUT_ZSWAP_FILEPATH = resolve(import.meta.dirname, '../contract/counter/roundtrip_deploy_zswap.json');
const CIRCUIT_OUTPUT_FILEPATH = resolve(import.meta.dirname, '../contract/counter/roundtrip_circuit.bin');
const CIRCUIT_OUTPUT_PS_FILEPATH = resolve(import.meta.dirname, '../contract/counter/roundtrip_circuit.ps.json');
const CIRCUIT_OUTPUT_ZSWAP_FILEPATH = resolve(import.meta.dirname, '../contract/counter/roundtrip_circuit_zswap.json');
const CIRCUIT_RESULT_FILEPATH = resolve(import.meta.dirname, '../contract/counter/roundtrip_result.json');

// `circuit` takes the contract's address as an argument and hands it to the runtime as the call's
// own address; it is never checked against `--input`, so the fixed address the other command tests
// use serves here too.
const CONTRACT_ADDRESS = '0a2d0e34db258f640dc2ec410fb0e4eea9cd6f9661ba6a86f0c35a708e1b811a';

describe('Private state round trip', () => {
  it.effect(
    "deploy's --output-ps for an undefined private state is readable as circuit's --input-ps",
    () =>
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem;

        yield* Command.run(deployCommand, { name: 'deploy', version: '0.0.0' })([
          'node', 'deploy.ts',
          '-c', UNDEFINED_PS_CONFIG_FILEPATH,
          '--output', DEPLOY_OUTPUT_FILEPATH,
          '--output-oc', DEPLOY_OUTPUT_OC_FILEPATH,
          '--output-ps', DEPLOY_OUTPUT_PS_FILEPATH,
          '--output-zswap', DEPLOY_OUTPUT_ZSWAP_FILEPATH
        ]);

        expect(yield* MockConsole.getLines({ stripAnsi: true })).toStrictEqual([]);
        // `JSON.stringify(undefined)` is `undefined`, which `writeFileString` encodes as zero bytes
        // — the empty file `circuit` then rejects as malformed JSON (#110).
        expect(yield* fs.readFileString(DEPLOY_OUTPUT_PS_FILEPATH)).toBe('null');

        yield* Command.run(circuitCommand, { name: 'circuit', version: '0.0.0' })([
          'node', 'circuit.ts',
          '-c', UNDEFINED_PS_CONFIG_FILEPATH,
          '--input', DEPLOY_OUTPUT_OC_FILEPATH,
          '--input-ps', DEPLOY_OUTPUT_PS_FILEPATH,
          '--output', CIRCUIT_OUTPUT_FILEPATH,
          '--output-ps', CIRCUIT_OUTPUT_PS_FILEPATH,
          '--output-zswap', CIRCUIT_OUTPUT_ZSWAP_FILEPATH,
          '--output-result', CIRCUIT_RESULT_FILEPATH,
          CONTRACT_ADDRESS, 'increment'
        ]);

        expect(yield* MockConsole.getLines({ stripAnsi: true })).toStrictEqual([]);
        expect(yield* fs.exists(CIRCUIT_OUTPUT_FILEPATH)).toBe(true);
        // The fixture's witness writes `undefined` back only if that is what it was handed, so this
        // also pins the read side: a `null` file resolves through `createInitialPrivateState()`.
        // It is the same `null` the next `circuit --input-ps` would read, which is what closes the
        // circuit -> circuit chain as well.
        expect(yield* fs.readFileString(CIRCUIT_OUTPUT_PS_FILEPATH)).toBe('null');
      }).pipe(
        Effect.ensuring(ensureRemovePath(DEPLOY_OUTPUT_FILEPATH)),
        Effect.ensuring(ensureRemovePath(DEPLOY_OUTPUT_OC_FILEPATH)),
        Effect.ensuring(ensureRemovePath(DEPLOY_OUTPUT_PS_FILEPATH)),
        Effect.ensuring(ensureRemovePath(DEPLOY_OUTPUT_ZSWAP_FILEPATH)),
        Effect.ensuring(ensureRemovePath(CIRCUIT_OUTPUT_FILEPATH)),
        Effect.ensuring(ensureRemovePath(CIRCUIT_OUTPUT_PS_FILEPATH)),
        Effect.ensuring(ensureRemovePath(CIRCUIT_OUTPUT_ZSWAP_FILEPATH)),
        Effect.ensuring(ensureRemovePath(CIRCUIT_RESULT_FILEPATH)),
        Effect.provide(testLayer)
      ),
    90_000
  );
});
