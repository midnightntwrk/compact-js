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

import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { Command } from '@effect/cli';
import { circuitCommand, deployCommand } from '@midnightntwrk/compact-js-command/effect';
import { type ContractCall, Intent, type PreBinding, type PreProof, type SignatureEnabled } from '@midnightntwrk/ledger-v10';
import { Effect } from 'effect';
import { afterAll, describe, expect, it } from 'vitest';

import { useConfigFixture } from '../effect/configFixture.js';
import * as MockConsole from '../effect/MockConsole.js';
import { testLayer } from '../effect/testLayer.js';

/**
 * **A ledger 10 circuit's inner proof reaches the call the CLI writes**, and one that does not match
 * the circuit's public input stops the call before anything is written.
 */
const FIXTURE = resolve(import.meta.dirname, '../../../compact-js/test/contract/managed-v10/verifyProof');

if (!existsSync(resolve(FIXTURE, 'contract/index.js'))) {
  throw new Error(`Missing ledger 10 fixture ${FIXTURE}; run \`yarn build-compact-v10\` in compact-js.`);
}

const CONFIG_FILEPATH = useConfigFixture(
  resolve(import.meta.dirname, '../contract/verifyProof-v10/contract.config.ts'),
  'innerProofs'
);
const INNER_PROOF = Buffer.from(
  JSON.parse(
    readFileSync(resolve(import.meta.dirname, '../../../compact-js/test/contract/inner-proofs/simple_constraint.json'), 'utf8')
  ).proof,
  'base64'
);

const ADDRESS = '0a2d0e34db258f640dc2ec410fb0e4eea9cd6f9661ba6a86f0c35a708e1b811a';
const WORK_DIR = mkdtempSync(join(tmpdir(), 'inner-proofs-'));
const out = (name: string) => join(WORK_DIR, name);

afterAll(() => rmSync(WORK_DIR, { recursive: true, force: true }));

const run = (command: typeof deployCommand | typeof circuitCommand, args: readonly string[]) =>
  Effect.gen(function* () {
    yield* Command.run(command as typeof circuitCommand, { name: 'cli', version: '0.0.0' })(['node', 'cli', ...args]);
    return yield* MockConsole.getLines({ stripAnsi: true });
  }).pipe(Effect.provide(testLayer), Effect.runPromise);

const occurrences = (haystack: Buffer, needle: Buffer) => {
  let count = 0;
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + 1)) count++;
  return count;
};

const CIRCUIT_OUTPUTS = ['bin', 'ps.json', 'zswap.json', 'result.json', 'events.json'] as const;
const circuitOut = (label: string, name: (typeof CIRCUIT_OUTPUTS)[number]) => out(`${label}.${name}`);

const runVerify = async (value: string, label: string) => {
  const era = ['--ledger-era', '10', '-c', CONFIG_FILEPATH];
  expect(
    await run(deployCommand, [
      ...era,
      '--output', out('deploy.bin'),
      '--output-oc', out('oc.bin'),
      '--output-ps', out('ps.json'),
      '--output-zswap', out('zswap.json')
    ])
  ).toEqual([]);
  return run(circuitCommand, [
    ...era,
    '--input', out('oc.bin'),
    '--input-ps', out('ps.json'),
    '--input-zswap', out('zswap.json'),
    '--output', circuitOut(label, 'bin'),
    '--output-ps', circuitOut(label, 'ps.json'),
    '--output-zswap', circuitOut(label, 'zswap.json'),
    '--output-result', circuitOut(label, 'result.json'),
    '--output-events', circuitOut(label, 'events.json'),
    ADDRESS,
    'verify',
    value
  ]);
};

describe('a ledger 10 circuit that verifies an inner proof', () => {
  it('writes a call that carries the proof its witness supplied', async () => {
    expect(await runVerify('123', 'accepted')).toEqual([]);
    expect(JSON.parse(readFileSync(circuitOut('accepted', 'result.json'), 'utf8'))).toBe('123');

    const bytes = readFileSync(circuitOut('accepted', 'bin'));
    const intent = Intent.deserialize<SignatureEnabled, PreProof, PreBinding>('signature', 'pre-proof', 'pre-binding', bytes);
    expect((intent.actions as ContractCall<PreProof>[]).map((call) => call.entryPoint)).toEqual(['verify']);
    // The private transcript holds a commitment to the witness, not the proof itself, so the only
    // copy of these bytes is the call's inner proof: without it they are absent.
    expect(occurrences(bytes, INNER_PROOF)).toBe(1);
  }, 120_000);

  it('writes no call when the proof does not attest the public input', async () => {
    const lines = await runVerify('124', 'rejected');

    expect(lines.join('\n')).toMatch(/the inner proof does not hold for this verifying key and this public input/);
    expect(CIRCUIT_OUTPUTS.filter((name) => existsSync(circuitOut('rejected', name)))).toEqual([]);
  }, 120_000);
});
