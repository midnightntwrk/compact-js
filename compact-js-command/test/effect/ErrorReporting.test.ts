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

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { Command } from '@effect/cli';
import { afterAll, describe, expect, it } from '@effect/vitest';
import { ContractRuntimeError } from '@midnightntwrk/compact-js/effect';
import { deployCommand } from '@midnightntwrk/compact-js-command/effect';
import { ModuleResolutionError } from '@midnightntwrk/compact-runtime-v1';
import { ConfigError, Effect } from 'effect';

import * as InternalCommand from '../../src/effect/internal/command.js';
import * as MockConsole from './MockConsole.js';
import { testLayer } from './testLayer.js';

/**
 * The reporter is the last thing standing between a failure and a silent exit, so it must not be
 * able to fail itself. `ContractExecutable.circuit` maps a rejected witness with
 * `Effect.tryPromise({ catch: identity })`, so whatever a user's witness threw reaches the cause
 * chain verbatim — including values that are not `Error`s and have no `message`.
 */
describe('reportContractExecutionError', () => {
  const report = (err: unknown) =>
    Effect.gen(function* () {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      yield* InternalCommand.reportContractExecutionError(err as any);
      return yield* MockConsole.getLines({ stripAnsi: true });
    }).pipe(Effect.provide(testLayer));

  it.effect('reports an error whose cause is a bare string rather than dying', () =>
    Effect.gen(function* () {
      const lines = yield* report(
        ContractRuntimeError.make('Failed to execute circuit', 'insufficient balance')
      );

      expect(lines.join('\n')).toContain('Failed to execute circuit');
      expect(lines.join('\n')).toContain('insufficient balance');
    })
  );

  it.effect('reports an error whose cause chain reaches a value with no message', () =>
    Effect.gen(function* () {
      const lines = yield* report(ContractRuntimeError.make('Failed to execute circuit', { code: 42 }));

      expect(lines.join('\n')).toContain('Failed to execute circuit');
      // `String({ code: 42 })` is '[object Object]': the process exits 1 having printed a cause
      // line with no diagnostic content at all. The cause's own fields are what makes the report
      // actionable.
      expect(lines.join('\n')).toContain('42');
    })
  );

  it.effect('reports an error whose cause has a null prototype rather than dying', () =>
    Effect.gen(function* () {
      // `String(Object.create(null))` throws `TypeError: Cannot convert object to primitive value`.
      // The reporter is typed `Effect<void, never>`, so that throw is a defect: it escapes both
      // `catchAll`s in `invocationHandler` and the CLI exits printing nothing — exactly the silent
      // exit this function exists to prevent. A witness rejecting with a null-prototype object
      // reaches here verbatim via `Effect.tryPromise({ catch: identity })`.
      const cause: { code?: number } = Object.create(null);
      cause.code = 5;

      const lines = yield* report(ContractRuntimeError.make('Failed to execute circuit', cause));

      expect(lines.join('\n')).toContain('Failed to execute circuit');
    })
  );

  it.effect('reports a self-referential cause chain rather than overflowing the stack', () =>
    Effect.gen(function* () {
      // Wrapping an error in its own cause is a plausible mistake in user code, and the walk over
      // `.cause` has no terminating condition other than a falsy link, so it recurses until the
      // stack gives out — again as a defect inside the reporter.
      const cause: { message: string; cause?: unknown } = { message: 'circular boom' };
      cause.cause = cause;

      const lines = yield* report(ContractRuntimeError.make('Failed to execute circuit', cause));

      expect(lines.join('\n')).toContain('Failed to execute circuit');
      expect(lines.join('\n')).toContain('circular boom');
    })
  );

  it.effect('reports what loading a cross-contract callee rejected with', () =>
    Effect.gen(function* () {
      // The runtime keeps the rejection on `failure.cause` rather than `cause`, so a walk over
      // `cause` alone stops at "loading the resolved module rejected" and drops the reason.
      const address = 'ab'.repeat(32);
      const unbound = new ModuleResolutionError(
        { calleeAddress: address, calleeCircuitId: 'getV', interfaceName: 'cccInner', callerAddress: address },
        { kind: 'ModuleLoadRejected', cause: new Error("'/modules/contract/index.js' does not export expectedVk") }
      );

      const lines = yield* report(ContractRuntimeError.make('Failed to invoke circuit', unbound));

      expect(lines.join('\n')).toContain('loading the resolved module rejected');
      expect(lines.join('\n')).toContain("'/modules/contract/index.js' does not export expectedVk");
    })
  );

  const MISSING_OR_INVALID_HINT = 'configuration may be missing, or is invalid';
  const UNSUPPORTED_HINT = 'unsupported or incompatible configuration values';
  const missing = ConfigError.MissingData(['keys', 'coinPublic'], 'missing');
  const invalid = ConfigError.InvalidData(['keys', 'signing'], 'invalid');
  const unsupported = ConfigError.Unsupported(['network'], 'unsupported');

  [
    { kind: 'missing', error: missing, path: 'keys,coinPublic', hints: [MISSING_OR_INVALID_HINT] },
    { kind: 'invalid', error: invalid, path: 'keys,signing', hints: [MISSING_OR_INVALID_HINT] },
    { kind: 'unsupported', error: unsupported, path: 'network', hints: [UNSUPPORTED_HINT] },
    // A key missing from every config source reaches the reporter as an `Or`.
    { kind: 'missing from every source', error: ConfigError.Or(missing, missing), path: 'keys,coinPublic', hints: [MISSING_OR_INVALID_HINT] },
    {
      kind: 'missing and unsupported',
      error: ConfigError.And(missing, unsupported),
      path: 'network',
      hints: [MISSING_OR_INVALID_HINT, UNSUPPORTED_HINT]
    }
  ].forEach(({ kind, error, path, hints }) =>
    it.effect(`names the failing path and gives only the matching hint for ${kind} configuration`, () =>
      Effect.gen(function* () {
        const output = (yield* report(error)).join('\n');

        expect(output).toContain('Invalid, missing, or unsupported configuration');
        expect(output).toContain(`at path '${path}'`);
        expect([MISSING_OR_INVALID_HINT, UNSUPPORTED_HINT].filter((hint) => output.includes(hint))).toStrictEqual(hints);
      })
    )
  );
});

describe('a contract.config.ts that does not type-check', () => {
  const configDir = mkdtempSync(join(tmpdir(), 'type-error-config-'));

  afterAll(() => {
    rmSync(configDir, { recursive: true, force: true });
  });

  it.effect(
    'reports the TypeScript diagnostic rather than a bare load failure',
    () =>
      Effect.gen(function* () {
        const configFilePath = join(configDir, 'contract.config.ts');
        writeFileSync(configFilePath, "const count: number = 'not a number';\nexport default { count };\n");
        const cli = Command.run(deployCommand, { name: 'deploy', version: '0.0.0' });

        yield* cli(['node', 'deploy.ts', '-c', configFilePath]);

        const output = (yield* MockConsole.getLines({ stripAnsi: true })).join('\n');
        expect(output).toContain('Failed to compile TypeScript configuration');
        expect(output).toContain("Type 'string' is not assignable to type 'number'.");
      }).pipe(Effect.provide(testLayer)),
    30_000
  );

  it.effect(
    'reports every line of a diagnostic that TypeScript gives as a message chain',
    () =>
      Effect.gen(function* () {
        const configFilePath = join(mkdtempSync(join(configDir, 'chained-')), 'contract.config.ts');
        writeFileSync(configFilePath, 'const f: (x: number) => void = (x: string) => { void x; };\nexport default { f };\n');
        const cli = Command.run(deployCommand, { name: 'deploy', version: '0.0.0' });

        yield* cli(['node', 'deploy.ts', '-c', configFilePath]);

        const lines = (yield* MockConsole.getLines({ stripAnsi: true })).join('\n').split('\n');
        const columnOf = (text: string) => {
          const line = lines.find((candidate) => candidate.endsWith(text));
          expect(line, `a line ending '${text}'`).toBeDefined();
          return line!.length - text.length;
        };
        const chain = [
          "Type '(x: string) => void' is not assignable to type '(x: number) => void'.",
          "Types of parameters 'x' and 'x' are incompatible.",
          "Type 'number' is not assignable to type 'string'."
        ].map(columnOf);
        // Each message of the chain is nested under the one it explains.
        expect(chain[1]).toBeGreaterThan(chain[0]);
        expect(chain[2]).toBeGreaterThan(chain[1]);
      }).pipe(Effect.provide(testLayer)),
    30_000
  );
});

/**
 * The CLI must never exit without saying why.
 *
 * @remarks
 * `invocationHandler` recovers with `Effect.catchAll`, which covers the *failure* channel only. A
 * defect — a throw evaluated in an `Effect.gen` body — passes it, passes the handler's terminating
 * `Effect.mapError`, and reaches `runMain({ disableErrorReporting: true })`, which exits 1 printing
 * nothing. Every silent-exit bug in this package ends there, so this suite pins the outcome the user
 * sees rather than any one of the paths that can produce it: a misspelled witness (a real, ordinary
 * mistake, and the one that motivated the fix) and a raw defect injected directly.
 */
describe('a command that fails in a way it does not handle', () => {
  const BROKEN_CONFIG_FILEPATH = resolve(import.meta.dirname, '../contract/counter/brokenWitness.config.ts');

  afterAll(() => {
    // `ConfigCompiler` transpiles the fixture to a sibling `.js` before importing it.
    rmSync(resolve(import.meta.dirname, '../contract/counter/brokenWitness.config.js'), { force: true });
  });

  it.effect(
    'reports a misspelled witness instead of exiting silently',
    () =>
      Effect.gen(function* () {
        const cli = Command.run(deployCommand, { name: 'deploy', version: '0.0.0' });

        yield* cli(['node', 'deploy.ts', '-c', BROKEN_CONFIG_FILEPATH]);

        const output = (yield* MockConsole.getLines({ stripAnsi: true })).join('\n');

        // The assertion that matters is simply that *something* was printed — silence is the bug.
        expect(output).not.toEqual('');
        // And that it points at the witness rather than at some unrelated symptom.
        expect(output).toMatch(/private_incremnt|witness/i);
      }).pipe(Effect.provide(testLayer)),
    30_000
  );

  it.effect('reports a defect that escapes the failure channel', () =>
    Effect.gen(function* () {
      const boom = new Error('an unhandled internal fault');

      yield* InternalCommand.reportUnhandledDefect(boom);

      const output = (yield* MockConsole.getLines({ stripAnsi: true })).join('\n');

      expect(output).toMatch(/an unhandled internal fault/);
      // Named as a defect, so a user can tell "your input was wrong" from "this is our bug".
      expect(output).toMatch(/internal error/i);
    }).pipe(Effect.provide(testLayer))
  );
});
