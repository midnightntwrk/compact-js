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

import { describe, expect, it } from '@effect/vitest';
import { type CompactRuntime as CompactRuntimeV9 } from '@midnightntwrk/compact-js/v9/effect';
import { type CompactRuntime as CompactRuntimeV10 } from '@midnightntwrk/compact-js/v10/effect';
import { Effect, Schema } from 'effect';

import {
  EncodedZswapLocalStateWithoutTreePositionsSchema,
  EncodedZswapLocalStateWithTreePositionsSchema
} from '../../src/effect/internal/encodedZswapLocalStateSchema.js';
import type * as EraBinding from '../../src/effect/internal/era/binding.js';

type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

/**
 * Pins {@link EraBinding.ZswapKeyDrift}'s recursion, which no era's `_NoZswapKeyDrift` can: every
 * line the CLI binds agrees with its schema, so a top-level-only check passes just as well. The
 * ledger 9 line against the positionless schema is the one pairing that drifts at both depths, and
 * dropping the nested branch narrows this to `'currentIndex'` alone.
 */
type _NestedZswapDriftIsReported = Expect<
  Equals<
    EraBinding.ZswapKeyDrift<
      CompactRuntimeV9.EncodedZswapLocalState,
      typeof EncodedZswapLocalStateWithoutTreePositionsSchema.Type
    >,
    'currentIndex' | 'mt_index'
  >
>;

const bytes = (fill: number): Uint8Array => new Uint8Array(32).fill(fill);

const OUTPUT = {
  coinInfo: { nonce: bytes(0x04), color: bytes(0x05), value: 99n },
  recipient: { is_left: true, left: { bytes: bytes(0x06) }, right: { bytes: bytes(0x07) } }
};

/**
 * Typed as the runtime's own `EncodedZswapLocalState`, so the fixture cannot drift from the shape
 * the schema is pinned to — a field the runtime adds fails here at compile time rather than being
 * silently dropped at encode.
 *
 * `inputs` and `outputs` are non-empty on purpose: the counter fixture every other test drives
 * produces no coins, so `EncodedQualifiedShieldedCoinInfoSchema`, `EncodedShieldedCoinInfoSchema`
 * and `EncodedRecipientSchema` are otherwise never exercised at run time. A user with real shielded
 * coins is the first to walk that path.
 */
const STATE_WITH_COINS_AND_POSITIONS: CompactRuntimeV9.EncodedZswapLocalState = {
  coinPublicKey: { bytes: bytes(0x01) },
  currentIndex: 7n,
  inputs: [{ nonce: bytes(0x02), color: bytes(0x03), value: 42n, mt_index: 3n }],
  outputs: [OUTPUT]
};

/** As above, from the ledger 10 line — which is what pins the positionless schema to a real runtime. */
const STATE_WITH_COINS: CompactRuntimeV10.EncodedZswapLocalState = {
  coinPublicKey: { bytes: bytes(0x01) },
  inputs: [{ nonce: bytes(0x02), color: bytes(0x03), value: 42n }],
  outputs: [OUTPUT]
};

/**
 * `--output-zswap` writes through an era's schema and `--input-zswap` reads back through the same
 * one, so the deploy → circuit → circuit continuation workflow depends on the two agreeing across a
 * JSON file. Nothing else in the suite reads back a file the CLI itself wrote.
 */
describe('EncodedZswapLocalStateWithTreePositionsSchema', () => {
  const encode = Schema.encodeUnknown(EncodedZswapLocalStateWithTreePositionsSchema);
  const decode = Schema.decodeUnknown(EncodedZswapLocalStateWithTreePositionsSchema);

  it.effect('round-trips a state carrying inputs and outputs through JSON', () =>
    Effect.gen(function* () {
      const encoded = yield* encode(STATE_WITH_COINS_AND_POSITIONS);
      const decoded = yield* decode(JSON.parse(JSON.stringify(encoded)));

      expect(decoded).toEqual(STATE_WITH_COINS_AND_POSITIONS);
    })
  );

  it.effect('encodes bigints and byte arrays to JSON-representable forms', () =>
    Effect.gen(function* () {
      const encoded = (yield* encode(STATE_WITH_COINS_AND_POSITIONS)) as {
        currentIndex: unknown;
        inputs: readonly { value: unknown; nonce: unknown; mt_index: unknown }[];
      };

      // A bigint or a Uint8Array surviving into the written file would make it unreadable by
      // `JSON.stringify`/`JSON.parse`, which is exactly how the CLI persists it.
      expect(typeof encoded.currentIndex).toBe('string');
      expect(typeof encoded.inputs[0]!.mt_index).toBe('string');
      expect(typeof encoded.inputs[0]!.value).toBe('string');
      expect(Array.isArray(encoded.inputs[0]!.nonce)).toBe(true);
    })
  );
});

describe('EncodedZswapLocalStateWithoutTreePositionsSchema', () => {
  const encode = Schema.encodeUnknown(EncodedZswapLocalStateWithoutTreePositionsSchema);
  const decode = Schema.decodeUnknown(EncodedZswapLocalStateWithoutTreePositionsSchema);

  it.effect('round-trips a state carrying inputs and outputs through JSON', () =>
    Effect.gen(function* () {
      const encoded = yield* encode(STATE_WITH_COINS);
      const decoded = yield* decode(JSON.parse(JSON.stringify(encoded)));

      expect(decoded).toEqual(STATE_WITH_COINS);
    })
  );

  it.effect('encodes bigints and byte arrays to JSON-representable forms', () =>
    Effect.gen(function* () {
      const encoded = (yield* encode(STATE_WITH_COINS)) as {
        inputs: readonly { value: unknown; nonce: unknown }[];
      };

      expect(typeof encoded.inputs[0]!.value).toBe('string');
      expect(Array.isArray(encoded.inputs[0]!.nonce)).toBe(true);
    })
  );

  it.effect('reads a state file written with tree positions, minus the positions', () =>
    Effect.gen(function* () {
      const written = yield* Schema.encodeUnknown(EncodedZswapLocalStateWithTreePositionsSchema)(
        STATE_WITH_COINS_AND_POSITIONS
      );
      const decoded = yield* decode(JSON.parse(JSON.stringify(written)));

      expect(decoded).toEqual(STATE_WITH_COINS);
    })
  );
});
