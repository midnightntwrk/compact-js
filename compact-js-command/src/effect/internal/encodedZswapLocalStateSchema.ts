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

import { type ContractRuntimeError } from '@midnightntwrk/compact-js/effect';
import { Effect, type ParseResult, Schema } from 'effect';

import type * as EraBinding from './era/binding.js';

export const EncodedCoinPublicKeySchema = Schema.Struct({
  bytes: Schema.Uint8Array
});

export const EncodedContractAddressSchema = Schema.Struct({
  bytes: Schema.Uint8Array
});

export const EncodedShieldedCoinInfoSchema = Schema.Struct({
  nonce: Schema.Uint8Array,
  color: Schema.Uint8Array,
  value: Schema.BigInt
});

/** A coin with its position in the coin commitment tree, as the ledger 8 and 9 lines record an input. */
export const EncodedQualifiedShieldedCoinInfoSchema = Schema.Struct({
  ...EncodedShieldedCoinInfoSchema.fields,
  mt_index: Schema.BigInt
});

export const EncodedRecipientSchema = Schema.Struct({
  is_left: Schema.Boolean,
  left: EncodedCoinPublicKeySchema,
  right: EncodedContractAddressSchema
});

const EncodedZswapOutputSchema = Schema.Struct({
  coinInfo: EncodedShieldedCoinInfoSchema,
  recipient: EncodedRecipientSchema
});

// Neither shape reuses the name `EncodedZswapLocalStateSchema`, which meant the shape *with* tree
// positions: on either one, code written against the old meaning would still compile.
// `Schema.mutable` on the two collections: `Schema.Array` decodes to `readonly T[]`, which is the
// only thing that kept these schemas' output from being the runtime's own `EncodedZswapLocalState`.

/** The encoded zswap local state of a line that records tree positions, as the ledger 8 and 9 lines do. */
export const EncodedZswapLocalStateWithTreePositionsSchema = Schema.Struct({
  coinPublicKey: EncodedCoinPublicKeySchema,
  currentIndex: Schema.BigInt,
  inputs: Schema.mutable(Schema.Array(EncodedQualifiedShieldedCoinInfoSchema)),
  outputs: Schema.mutable(Schema.Array(EncodedZswapOutputSchema))
});

/** As {@link EncodedZswapLocalStateWithTreePositionsSchema}, minus the positions the ledger 10 line drops. */
export const EncodedZswapLocalStateWithoutTreePositionsSchema = Schema.Struct({
  coinPublicKey: EncodedCoinPublicKeySchema,
  inputs: Schema.mutable(Schema.Array(EncodedShieldedCoinInfoSchema)),
  outputs: Schema.mutable(Schema.Array(EncodedZswapOutputSchema))
});

/**
 * Encodes a line's zswap local state through its era's schema. The cast is for `tryRuntime`, whose
 * refusal of an async `evaluate` is a conditional on the return type that `Z` leaves undecided.
 * Wrapped in `tryRuntime` because every caller runs *after* the intent file is written, where an
 * unwrapped throw would leave a partially-written output directory and report nothing at all.
 */
export const encodeZswapLocalStateFile = <Z, ZI>(
  runtime: EraBinding.CommandRuntime<Z>,
  zswapLocalStateSchema: Schema.Schema<Z, ZI>,
  message: string,
  zswapLocalState: unknown
): Effect.Effect<ZI, ContractRuntimeError.ContractRuntimeError | ParseResult.ParseError> =>
  runtime
    .tryRuntime(
      message,
      () => runtime.encodeZswapLocalState(zswapLocalState as never) as Z extends PromiseLike<unknown> ? never : Z
    )
    .pipe(Effect.flatMap(Schema.encodeUnknown(zswapLocalStateSchema)));
