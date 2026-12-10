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

import { NodeContext } from '@effect/platform-node';
import { CompiledContract, ZKConfiguration, ZKConfigurationReadError } from '@midnightntwrk/compact-js/effect';
import { ZKFileConfiguration } from '@midnightntwrk/compact-js-node/effect';
import { Effect, Exit, Layer, Option } from 'effect';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const VERIFIER_BYTES = new Uint8Array([1, 2, 3, 4]);
const MANIFEST = JSON.stringify({
  circuits: [
    { name: 'proven', pure: false, proof: true },
    { name: 'unproven', pure: true, proof: false }
  ]
});

let baseDir: string;
let assetCount = 0;

beforeAll(() => {
  baseDir = mkdtempSync(join(tmpdir(), 'zk-file-configuration-'));
});

afterAll(() => {
  rmSync(baseDir, { recursive: true, force: true });
});

/** Lays out a compiled-assets folder; `manifest: undefined` leaves `contract-info.json` out. */
const writeAssets = (manifest: string | undefined, { withVerifier = true } = {}): string => {
  const dir = join(baseDir, `assets-${assetCount++}`);
  mkdirSync(join(dir, 'compiler'), { recursive: true });
  mkdirSync(join(dir, 'keys'), { recursive: true });
  if (manifest !== undefined) writeFileSync(join(dir, 'compiler', 'contract-info.json'), manifest);
  if (withVerifier) writeFileSync(join(dir, 'keys', 'proven.verifier'), VERIFIER_BYTES);
  return dir;
};

// The reader reads only the tag and the compiled assets path, never the contract constructor.
const compiledContractAt = (dir: string) =>
  CompiledContract.make('Stub', class {} as never).pipe(CompiledContract.withCompiledFileAssets(dir as never));

// `getVerifierKeys` is what contract execution calls, so the tests go through it.
const readVerifierKeys = (dir: string, circuits: readonly string[]) =>
  Effect.runPromiseExit(
    Effect.gen(function* () {
      const zk = yield* ZKConfiguration.ZKConfiguration;
      const reader = yield* zk.createReader(compiledContractAt(dir) as never);
      return yield* reader.getVerifierKeys(circuits as never);
    }).pipe(Effect.provide(ZKFileConfiguration.layer().pipe(Layer.provideMerge(NodeContext.layer))))
  );

/** Asserts a typed `ZKConfigurationReadError` for `circuit`, never a defect. */
const expectReadError = (exit: Exit.Exit<unknown, unknown>, circuit: string) => {
  expect(Exit.isFailure(exit) && exit.cause._tag).toBe('Fail');
  const error = Exit.isFailure(exit) && exit.cause._tag === 'Fail' ? exit.cause.error : undefined;
  expect(ZKConfigurationReadError.isReadError(error)).toBe(true);
  expect(error).toMatchObject({ provableCircuitId: circuit, assetType: 'verifier-key' });
};

describe('ZKFileConfiguration', () => {
  it('pairs each circuit with its verifier key, or none when it was compiled without a proof', async () => {
    const exit = await readVerifierKeys(writeAssets(MANIFEST), ['proven', 'unproven']);

    const keys = Exit.isSuccess(exit) ? exit.value.map(([id, key]) => [id, Option.map(key, (k) => Array.from(k))]) : exit;
    expect(keys).toStrictEqual([
      ['proven', Option.some(Array.from(VERIFIER_BYTES))],
      ['unproven', Option.none()]
    ]);
  });

  it.each([
    ['the circuit is not in the manifest', () => writeAssets(MANIFEST), 'absent'],
    ['a proven circuit has no verifier key file', () => writeAssets(MANIFEST, { withVerifier: false }), 'proven'],
    ['contract-info.json is missing', () => writeAssets(undefined), 'proven'],
    ['contract-info.json is not JSON', () => writeAssets('{not json'), 'proven'],
    ['contract-info.json has no circuits', () => writeAssets('{}'), 'proven'],
    ['a circuit entry in contract-info.json is malformed', () => writeAssets('{"circuits":[null]}'), 'proven']
  ])('fails with a typed read error when %s', async (_, assets, circuit) => {
    expectReadError(await readVerifierKeys(assets(), [circuit]), circuit);
  });
});
