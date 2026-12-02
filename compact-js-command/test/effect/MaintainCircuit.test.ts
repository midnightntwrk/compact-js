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
import { maintainCommand } from '@midnightntwrk/compact-js-command/effect';
import {
  Intent,
  MaintenanceUpdate,
  type PreBinding,
  type PreProof,
  sampleSigningKey,
  type SignatureEnabled,
  VerifierKeyRemove
} from '@midnightntwrk/ledger-v9';
import { Effect } from 'effect';

import { ensureRemovePath } from './cleanup.js';
import { useConfigFixture } from './configFixture.js';
import * as MockConsole from './MockConsole.js';
import { testLayer } from './testLayer.js';

// Test files run in parallel, so each owns a distinct path for every artefact it writes — the
// config fixture (which is transpiled to a sibling `.js` before import) as much as the output
// intent: a shared name lets one file's cleanup delete another's artefact mid-read.
const COUNTER_CONFIG_FILEPATH = useConfigFixture(
  resolve(import.meta.dirname, '../contract/counter/contract.config.ts'),
  'maintain-circuit'
);
const COUNTER_STATE_FILEPATH = resolve(import.meta.dirname, '../contract/counter/state.bin');
const COUNTER_OUTPUT_FILEPATH = resolve(import.meta.dirname, '../contract/counter/output_maintain_circuit.bin');

// These tests were long skipped because each package loaded its own ledger WASM instance: a
// `MaintenanceUpdate` built in `compact-js` failed `Intent.addMaintenanceUpdate()` in
// `compact-js-command` with 'expected instance of MaintenanceUpdate'. Both packages now reach one
// ledger binding through the `Ledger` facade, and these tests are the behavioural regression
// guard for exactly that dual-instance failure.
// @seealso ./MaintainContract.test.ts
describe('Maintain Circuit Command', () => {
  it.effect(
    'should report success with valid setup',
    () =>
      Effect.gen(function* () {
        const cli = Command.run(maintainCommand, { name: 'maintain', version: '0.0.0' });
        const fs = yield* FileSystem.FileSystem;

        yield* cli([
          'node',
          'maintain.ts',
          'circuit',
          '-s',
          sampleSigningKey().value,
          '-c',
          COUNTER_CONFIG_FILEPATH,
          '--input',
          COUNTER_STATE_FILEPATH,
          '--output',
          COUNTER_OUTPUT_FILEPATH,
          '0a2d0e34db258f640dc2ec410fb0e4eea9cd6f9661ba6a86f0c35a708e1b811a',
          'increment'
        ]);

        const lines = yield* MockConsole.getLines({ stripAnsi: true });

        expect(lines.length).toBe(0);

        // With no `--vk-path` this is a removal. The committed state holds `increment` at `v3` (a
        // `verifier-key[v6]` key) while this era inserts at `v4`, so the CLI path runs through both
        // defects: naming the era's own `v4` names a version the contract does not hold, which the
        // ledger rejects, leaving the circuit callable (#68); sweeping `v3` alongside it still
        // names the absent `v4`, which fails the whole update (#111). One removal, at `v3`.
        const intent = Intent.deserialize<SignatureEnabled, PreProof, PreBinding>(
          'signature', 'pre-proof', 'pre-binding', yield* fs.readFile(COUNTER_OUTPUT_FILEPATH)
        );
        const updates = intent.actions.filter((action) => action instanceof MaintenanceUpdate);
        expect(updates).toHaveLength(1);
        const removals = updates[0].updates.filter((update) => update instanceof VerifierKeyRemove);
        expect(removals.map((removal) => removal.operation)).toEqual(['increment']);
        expect(removals.map((removal) => removal.version.version)).toEqual(['v3']);
      }).pipe(
        Effect.ensuring(ensureRemovePath(COUNTER_OUTPUT_FILEPATH)),
        Effect.provide(testLayer)
      ),
    30_000
  );
});
