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

import { type Command, HelpDoc, Options, ValidationError } from '@effect/cli';
import { Path } from '@effect/platform';
import * as CoinPublicKey from '@midnightntwrk/platform-js/effect/CoinPublicKey';
import * as SigningKey from '@midnightntwrk/platform-js/effect/SigningKey';
import { ConfigProvider, Effect, Option, Schema } from 'effect';

import * as InternalEras from './era/eras.js';

/**
 * Resolves an optional filesystem path against the platform `Path` service while preserving
 * absence: `Option.none` stays `Option.none`, and `Option.some(p)` becomes `Option.some(<resolved
 * p>)`. Shared by the optional path/directory options below.
 *
 * @internal
 */
const resolveOptionalPath = (
  opt: Option.Option<string>
): Effect.Effect<Option.Option<string>, never, Path.Path> =>
  Option.match(opt, {
    onSome: (filePath) => Path.Path.pipe(Effect.map((path) => Option.some(path.resolve(filePath)))),
    onNone: () => Effect.succeed(Option.none())
  });

/** @internal */
export const config = Options.file('config', { exists: 'either' }).pipe(
  Options.withAlias('c'),
  Options.withDefault('contract.config.ts'),
  Options.mapEffect((filePath) => Path.Path.pipe(Effect.map((path) => path.resolve(filePath))))
);

/**
 * Selects the ledger era an invocation targets — genuinely selects it, rather than checking it.
 *
 * @remarks
 * The parsed value reaches `invocationHandler`, which resolves it through
 * `internal/era/registry.ts` to that era's application of the four handler factories. Every ledger
 * and compact-runtime call the chosen handler makes — intent construction, state decoding, the
 * conversions, the cross-contract state provider — belongs to the era named here, because the
 * handlers take their era as an argument the way `compact-js`'s `internal/executable.ts` does
 * (midnight-sdk#387/#388).
 *
 * Selecting an era is only half of an invocation's era, and the CLI does not own the other half.
 * The executable comes from the user's `contract.config.ts`, whose own import (`/v8/effect` or
 * `/v9/effect`) fixes *its* era; `invocationHandler` compares the two and fails by name when they
 * disagree, rather than letting the mismatch surface as a WASM rejection later on.
 *
 * An era outside {@link InternalEras.SELECTABLE_LEDGER_ERAS} is still rejected at parse time: this
 * build has no facade for it, and quietly running some other era's execution is the mislabelling
 * the era work exists to prevent.
 *
 * @internal
 */
export const ledgerEra = Options.integer('ledger-era').pipe(
  Options.withDescription(
    `The ledger era to target (${InternalEras.SELECTABLE_LEDGER_ERAS.join(', ')}). Defaults to ` +
      `${InternalEras.DEFAULT_LEDGER_ERA}, the era this build binds. The contract configuration's ` +
      'executable must be built for the same era.'
  ),
  Options.mapEffect((era) =>
    InternalEras.isSelectableLedgerEra(era)
      ? Effect.succeed(era)
      : Effect.fail(
          ValidationError.invalidValue(
            HelpDoc.p(
              `ledger era ${era} is not supported by this command; this build selects between ` +
                `${InternalEras.SELECTABLE_LEDGER_ERAS.join(', ')}`
            )
          )
        )
  ),
  Options.withDefault(InternalEras.DEFAULT_LEDGER_ERA)
);

const COIN_PUBLIC_KEY_BYTE_LENGTH = 32;

/** Leaves a value that is not hex to the schema, whose error is about the encoding. */
const requireCoinPublicKeyLength = (value: string): Effect.Effect<string, ValidationError.ValidationError> => {
  const byteLength = value.length / 2;
  return CoinPublicKey.Hex.is(value) && byteLength !== COIN_PUBLIC_KEY_BYTE_LENGTH
    ? Effect.fail(
        ValidationError.invalidValue(
          HelpDoc.p(`coin-public must be ${COIN_PUBLIC_KEY_BYTE_LENGTH} bytes long, but has ${byteLength}`)
        )
      )
    : Effect.succeed(value);
};

/** @internal */
export const coinPublicKey = Options.text('coin-public').pipe(
  Options.mapEffect(requireCoinPublicKeyLength),
  Options.withAlias('p'),
  Options.withDescription('A user public key capable of receiving Zswap coins, hex or Bech32m encoded.'),
  Options.withSchema(
    Schema.Union(
      Schema.String.pipe(Schema.fromBrand(CoinPublicKey.Hex)),
      Schema.String.pipe(Schema.fromBrand(CoinPublicKey.Bech32m))
    ).annotations({ title: 'coin-public' })
  ),
  Options.optional
);

/** @internal */
export const signingKey = Options.text('signing').pipe(
  Options.withAlias('s'),
  Options.withDescription(
    'A secret signing key, hex encoded, for the signature scheme given by --signing-kind. Used to create, and ' +
      'later to sign for, the contract maintenance authority.'
  ),
  Options.withSchema(Schema.String.pipe(Schema.fromBrand(SigningKey.Value)).annotations({ title: 'signing' })),
  Options.optional
);

/**
 * The signature scheme of the {@link signingKey}.
 *
 * @remarks
 * Optional rather than defaulted on purpose: absence must reach the provider as a *missing* value
 * so that `KEYS_SIGNING_KIND` and the contract configuration — both honoured by platform-js all
 * along — are still consulted. A default here would silently outrank them.
 *
 * @internal
 */
export const signingKind = Options.choice('signing-kind', SigningKey.SignatureKinds).pipe(
  Options.withDescription(
    `The signature scheme of the --signing key (${SigningKey.SignatureKinds.join(', ')}). Defaults to ` +
      `'${SigningKey.DefaultSignatureKind}'. A scheme the selected ledger era does not admit for a maintenance ` +
      'authority is rejected by name.'
  ),
  Options.optional
);

/**
 * The signature scheme of the *new* authority key `maintain contract` installs — a second key, and
 * not necessarily the same scheme as the {@link signingKind} that signs the update.
 *
 * @remarks
 * Absence resolves against the selected era's `defaultCmaSignatureKind` at the call rather than
 * being defaulted here, so the key is never tagged with a scheme the era cannot verify.
 *
 * @internal
 */
export const newSigningKind = Options.choice('new-signing-kind', SigningKey.SignatureKinds).pipe(
  Options.withDescription(
    `The signature scheme of the new authority key (${SigningKey.SignatureKinds.join(', ')}). Defaults to the ` +
      "selected ledger era's own default, which is 'schnorr' for every era this build selects."
  ),
  Options.optional
);

/** @internal */
export const outputFilePath = Options.file('output', { exists: 'either' }).pipe(
  Options.withAlias('o'),
  Options.withDescription("A file path of where the generated 'Intent' data should be written."),
  Options.withDefault('output.bin'),
  Options.mapEffect((filePath) => Path.Path.pipe(Effect.map((path) => path.resolve(filePath))))
);

/** @internal */
export const outputPublicFilePath = Options.file('output-oc', { exists: 'either' }).pipe(
  Options.withDescription("A file path of where the generated 'on-chain' (on-chain) data should be written."),
  Options.mapEffect((filePath) => Path.Path.pipe(Effect.map((path) => path.resolve(filePath)))),
  Options.optional
);

/** @internal */
export const outputPrivateStateFilePath = Options.file('output-ps', { exists: 'either' }).pipe(
  Options.withDescription("A file path of where the generated 'PrivateState' data should be written."),
  Options.withDefault('output.ps.json'),
  Options.mapEffect((filePath) => Path.Path.pipe(Effect.map((path) => path.resolve(filePath))))
);

/** @internal */
export const outputZswapLocalStateFilePath = Options.file('output-zswap', { exists: 'either' }).pipe(
  Options.withDescription("A file path of where the generated 'ZswapLocalState' data should be written."),
  Options.withDefault('zswap.json'),
  Options.mapEffect((filePath) => Path.Path.pipe(Effect.map((path) => path.resolve(filePath))))
);

/** @internal */
export const outputZswapCallsFilePath = Options.file('output-zswap-calls', { exists: 'either' }).pipe(
  Options.withDescription(
    "A file path where the 'ZswapLocalState' of every call should be written as JSON, callees first and " +
    'the root last. A callee\'s shielded coins appear only here, because --output-zswap holds the root\'s. ' +
    'A contract called more than once appears once per call, each time with all of its coins so far.'
  ),
  Options.mapEffect((filePath) => Path.Path.pipe(Effect.map((path) => path.resolve(filePath)))),
  Options.optional
);

/** @internal */
export const outputResultFilePath = Options.file('output-result', { exists: 'either' }).pipe(
  Options.withDescription('A file path of where the invoked circuit result data should be written.'),
  Options.withDefault('result.json'),
  Options.mapEffect((filePath) => Path.Path.pipe(Effect.map((path) => path.resolve(filePath))))
);

/** @internal */
export const outputEventsFilePath = Options.file('output-events', { exists: 'either' }).pipe(
  Options.withDescription(
    'A file path where contract log events emitted during circuit execution should be written as JSON.'
  ),
  Options.mapEffect((filePath) => Path.Path.pipe(Effect.map((path) => path.resolve(filePath)))),
  Options.optional
);

/** @internal */
export const inputFilePath = Options.file('input', { exists: 'either' }).pipe(
  Options.withAlias('i'),
  Options.withDescription('A file path of where the current onchain (or ledger), state data can be read.'),
  Options.mapEffect((filePath) => Path.Path.pipe(Effect.map((path) => path.resolve(filePath))))
);

/** @internal */
export const inputPrivateStateFilePath = Options.file('input-ps', { exists: 'either' }).pipe(
  Options.withDescription('A file path of where the current private state data can be read.'),
  Options.mapEffect((filePath) => Path.Path.pipe(Effect.map((path) => path.resolve(filePath))))
);

/** @internal */
export const inputZswapLocalStateFilePath = Options.file('input-zswap', { exists: 'either' }).pipe(
  Options.withDescription('A file path of where the current Zswap local state data can be read.'),
  Options.optional,
  Options.mapEffect(resolveOptionalPath)
);

/** @internal */
export const inputLedgerParamsFilePath = Options.file('input-ledger-params', { exists: 'either' }).pipe(
  Options.withDescription('A file path of where optional ledger parameters data can be read.'),
  Options.optional,
  Options.mapEffect(resolveOptionalPath)
);

/** @internal */
export const outputContractStatesDirPath = Options.directory('output-contract-states-dir', { exists: 'either' }).pipe(
  Options.withDescription(
    'A directory into which the updated ledger state of each cross-contract callee is written, each file ' +
    'named by its contract address. The root contract\'s updated state is written via --output-oc instead. ' +
    'Lets state be threaded across cross-contract calls without applying the transaction (feed this directory ' +
    'back as --contract-states-dir). The directory is created if absent.'
  ),
  Options.optional,
  Options.mapEffect(resolveOptionalPath)
);

/** @internal */
export const inputContractStatesDirPath = Options.directory('contract-states-dir', { exists: 'yes' }).pipe(
  Options.withDescription(
    'A directory of ledger-serialized contract-state files, each named by its contract address, used to ' +
    'resolve the state of cross-contract call targets. Give this with --contract-modules-dir to let the ' +
    'invoked circuit call into other contracts; the resulting intent will include a call for each.'
  ),
  Options.optional,
  Options.mapEffect(resolveOptionalPath)
);

/** @internal */
export const inputContractModulesDirPath = Options.directory('contract-modules-dir', { exists: 'yes' }).pipe(
  Options.withDescription(
    'A directory of compiled contract directories, each named by its contract address, used to resolve the ' +
    'code of cross-contract call targets. Give this with --contract-states-dir. Node resolves each module\'s ' +
    'imports from its real location, so keep the directory inside the project, or fill it with symlinks to ' +
    'compiled directories there.'
  ),
  Options.optional,
  Options.mapEffect(resolveOptionalPath)
);

export type ConfigOptionInput = Command.Command.ParseConfig<{
  config: typeof config;
}>;

/**
 * All the options that contribute to the underlying `ConfigurationProvider`.
 *
 * @see {@link asConfigProvider}
 * @internal
 */
export type AllConfigurableOptionInputs = Command.Command.ParseConfig<{
  coinPublicKey: typeof coinPublicKey;
  signingKey: typeof signingKey;
  signingKind: typeof signingKind;
}>;

export const asConfigProvider: (
  configurableOptions: Partial<AllConfigurableOptionInputs>
) => ConfigProvider.ConfigProvider = (configurableOptions) =>
  ConfigProvider.fromJson({
    keys: {
      coinPublic: Option.getOrUndefined(configurableOptions.coinPublicKey ?? Option.none()),
      signing: Option.getOrUndefined(configurableOptions.signingKey ?? Option.none()),
      signingKind: Option.getOrUndefined(configurableOptions.signingKind ?? Option.none())
    }
  });
