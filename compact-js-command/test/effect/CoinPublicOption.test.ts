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

import { Command, HelpDoc, ValidationError } from '@effect/cli';
import { describe, it } from '@effect/vitest';
import { deployCommand } from '@midnightntwrk/compact-js-command/effect';
import { Effect, Either } from 'effect';

import * as MockConsole from './MockConsole.js';
import { testLayer } from './testLayer.js';

// `--coin-public` is validated while the command line is parsed, before the configuration is read, so none of
// these tests need a compiled contract: the configuration path deliberately does not exist, and what is asserted
// is whether the run gets as far as trying to load it.
const MISSING_CONFIG_FILEPATH = resolve(import.meta.dirname, '../contract/counter/no-such-contract.config.ts');

const BECH32M_KEY = 'mn_shield-cpk_undeployed1qyqszqgpqyqszqgpqyqszqgpqyqszqgpqyqszqgpqyqszqgpqyqsr0kpwg';

const runDeploy = (coinPublic: string) =>
  Effect.gen(function* () {
    const cli = Command.run(deployCommand, { name: 'deploy', version: '0.0.0' });

    return yield* Effect.either(cli(['node', 'deploy.ts', '-c', MISSING_CONFIG_FILEPATH, '--coin-public', coinPublic]));
  });

const expectRejectedAtParseTime = (result: Either.Either<void, unknown>) => {
  expect(Either.isLeft(result)).toBe(true);

  const error = (result as Either.Left<unknown, void>).left;

  expect(ValidationError.isValidationError(error)).toBe(true);
  expect((error as ValidationError.ValidationError)._tag).toBe('InvalidValue');
  // The message names the option, not a conversion the executable cannot perform.
  expect(HelpDoc.toAnsiText((error as ValidationError.InvalidValue).error)).toContain('coin-public');
};

describe('--coin-public option', () => {
  it.effect('accepts a hex key, and carries on to load the configuration', () =>
    Effect.gen(function* () {
      const result = yield* runDeploy('ab'.repeat(32));

      expect(Either.isRight(result)).toBe(true);
      expect((yield* MockConsole.getLines({ stripAnsi: true })).join('\n')).toContain('Error loading configuration');
    }).pipe(Effect.provide(testLayer))
  );

  it.effect('rejects a Bech32m key while parsing, naming the option', () =>
    Effect.gen(function* () {
      expectRejectedAtParseTime(yield* runDeploy(BECH32M_KEY));
      expect(yield* MockConsole.getLines({ stripAnsi: true })).toStrictEqual([]);
    }).pipe(Effect.provide(testLayer))
  );

  it.effect('rejects a value that is not a key while parsing, naming the option', () =>
    Effect.gen(function* () {
      expectRejectedAtParseTime(yield* runDeploy('not-a-key'));
      expect(yield* MockConsole.getLines({ stripAnsi: true })).toStrictEqual([]);
    }).pipe(Effect.provide(testLayer))
  );
});
