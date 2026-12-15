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

import { existsSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

import { Command } from '@effect/cli';
import { Ledger as LedgerNine } from '@midnightntwrk/compact-js/v9/effect';
import { Ledger as LedgerTen } from '@midnightntwrk/compact-js/v10/effect';
import { circuitCommand, deployCommand } from '@midnightntwrk/compact-js-command/effect';
import { Effect } from 'effect';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { useConfigFixture } from '../effect/configFixture.js';
import * as MockConsole from '../effect/MockConsole.js';
import { testLayer } from '../effect/testLayer.js';

/**
 * **`--ledger-era 10`, end to end through the CLI**: a ledger 10 configuration over a contract
 * compiled by compactc 0.38, in a process where the bound ledger 9 command set is also loaded.
 * `LedgerEightCommands.test.ts` is the era 8 counterpart.
 */
const ERA10_COUNTER = resolve(import.meta.dirname, '../../../compact-js/test/contract/managed-v10/counter');

// Louder than era 8's `describe.skip`: this project's only suite is this file, and the fixture
// arrives from turbo's `^build-test-contracts` rather than from this package's own script, so a
// skip would report a green era 10 leg that ran nothing.
if (!existsSync(resolve(ERA10_COUNTER, 'contract/index.js'))) {
  throw new Error(`Missing ledger 10 fixture ${ERA10_COUNTER}; run \`yarn build-compact-v10\` in compact-js.`);
}

const CONFIG_FILEPATH = useConfigFixture(
  resolve(import.meta.dirname, '../contract/counter-v10/contract.config.ts'),
  'era10'
);

const COUNTER_ADDRESS = '0a2d0e34db258f640dc2ec410fb0e4eea9cd6f9661ba6a86f0c35a708e1b811a';
const OUT_DIR = resolve(import.meta.dirname, '../contract/counter-v10');
const out = (name: string) => resolve(OUT_DIR, `output_era10.${name}`);
const DEPLOY_OUTPUTS = ['bin', 'onchain.bin', 'ps.json', 'zswap.json'];
const CIRCUIT_OUTPUTS = ['circuit.bin', 'circuit.ps.json', 'circuit.zswap.json', 'result.json', 'events.json'];
const OUTPUT_FILEPATH = out('bin');
const OUTPUT_OC_FILEPATH = out('onchain.bin');
const OUTPUT_PS_FILEPATH = out('ps.json');
const OUTPUT_ZSWAP_FILEPATH = out('zswap.json');

const deployCli = Command.run(deployCommand, { name: 'deploy', version: '0.0.0' });
const circuitCli = Command.run(circuitCommand, { name: 'circuit', version: '0.0.0' });

afterAll(() => {
  for (const name of [...DEPLOY_OUTPUTS, ...CIRCUIT_OUTPUTS]) {
    rmSync(out(name), { force: true });
  }
});

const runDeploy = () =>
  Effect.gen(function* () {
    yield* deployCli([
      'node', 'deploy.ts',
      '--ledger-era', '10',
      '-c', CONFIG_FILEPATH,
      '--output', OUTPUT_FILEPATH,
      '--output-oc', OUTPUT_OC_FILEPATH,
      '--output-ps', OUTPUT_PS_FILEPATH,
      '--output-zswap', OUTPUT_ZSWAP_FILEPATH
    ]);
    return yield* MockConsole.getLines({ stripAnsi: true });
  }).pipe(Effect.provide(testLayer), Effect.runPromise);

const runIncrement = () =>
  Effect.gen(function* () {
    yield* circuitCli([
      'node', 'circuit.ts',
      '--ledger-era', '10',
      '-c', CONFIG_FILEPATH,
      '--input', OUTPUT_OC_FILEPATH,
      '--input-ps', OUTPUT_PS_FILEPATH,
      '--input-zswap', OUTPUT_ZSWAP_FILEPATH,
      '--output', out('circuit.bin'),
      '--output-ps', out('circuit.ps.json'),
      '--output-zswap', out('circuit.zswap.json'),
      '--output-result', out('result.json'),
      '--output-events', out('events.json'),
      COUNTER_ADDRESS,
      'increment'
    ]);
    return yield* MockConsole.getLines({ stripAnsi: true });
  }).pipe(Effect.provide(testLayer), Effect.runPromise);

describe('the CLI targeting ledger 10', () => {
  // One deploy serves all three cases: the circuit writes to its own paths, so the deploy outputs
  // the later cases read are the same bytes this one produced.
  let deployLines: readonly string[];

  beforeAll(async () => {
    deployLines = await runDeploy();
  }, 60_000);

  it('deploys a ledger 10 contract and writes its zswap state without tree positions', () => {
    // `deploy` reports failures through the mocked console, so silence here is the absence of one.
    expect(deployLines).toEqual([]);
    expect(existsSync(OUTPUT_FILEPATH)).toBe(true);
    expect(JSON.parse(readFileSync(OUTPUT_PS_FILEPATH, 'utf8'))).toMatchObject({ count: 0 });

    const zswap = JSON.parse(readFileSync(OUTPUT_ZSWAP_FILEPATH, 'utf8'));
    expect(Object.keys(zswap).sort()).toEqual(['coinPublicKey', 'inputs', 'outputs']);
  });

  it('writes a contract state ledger 10 can read and ledger 9 cannot', async () => {
    const bytes = readFileSync(OUTPUT_OC_FILEPATH);

    // Both facades are live in this process, and only the selected era's can read what was written.
    const asTen = await Effect.runPromise(Effect.exit(LedgerTen.contractStateFromBytes(bytes)));
    expect(asTen._tag).toBe('Success');
    const asNine = await Effect.runPromise(Effect.exit(LedgerNine.contractStateFromBytes(bytes)));
    expect(asNine._tag).toBe('Failure');
  }, 60_000);

  it('runs a circuit from the deploy outputs, reading back its zswap state and writing events', async () => {
    expect(await runIncrement()).toEqual([]);

    // `circuit` logs its return value inside the executable's own managed runtime, which carries no
    // mocked console — so the written file, not the captured lines, is what pins what it returned.
    expect(JSON.parse(readFileSync(out('result.json'), 'utf8'))).toEqual([]);
    expect(JSON.parse(readFileSync(out('circuit.ps.json'), 'utf8'))).toMatchObject({ count: 1 });
    expect(JSON.parse(readFileSync(out('circuit.zswap.json'), 'utf8'))).not.toHaveProperty('currentIndex');
    expect(Array.isArray(JSON.parse(readFileSync(out('events.json'), 'utf8')))).toBe(true);
  }, 60_000);
});
