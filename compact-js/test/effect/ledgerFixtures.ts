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

/**
 * Ledger values a test needs but the facade cannot build.
 *
 * @remarks
 * A Zswap offer takes five members the era bindings do not re-export (the facade needs none of
 * them), so it is assembled from the ledger package itself. Structural in the era, because both
 * packages spell these the same — the returned handle is `unknown` and each call site names what it
 * expects, since `ZswapOffer.fromOutput` is generic in the proof marker and projecting its return
 * widens to `ZswapOffer<Proofish>`.
 */

/** The ledger members a fresh offer is built from. */
interface ZswapSource {
  readonly ZswapSecretKeys: {
    fromSeed(seed: Uint8Array): { readonly coinPublicKey: unknown; readonly encryptionPublicKey: unknown };
  };
  readonly ZswapOutput: { new: (coin: never, segment: never, cpk: never, epk: never) => unknown };
  readonly ZswapOffer: { fromOutput: (output: never, tokenType?: never, value?: never) => unknown };
  readonly decodeShieldedCoinInfo: (coin: { color: Uint8Array; nonce: Uint8Array; value: bigint }) => unknown;
  readonly encodeRawTokenType: (tokenType: never) => Uint8Array;
  readonly sampleRawTokenType: () => unknown;
}

const SEED = new Uint8Array(32).fill(7);
const NONCE = new Uint8Array(32).fill(3);
const VALUE = 100n;

/** Builds an unproven, single-output Zswap offer from `ledger`, owned by that instantiation. */
export const unprovenZswapOffer = (ledger: ZswapSource): unknown => {
  const keys = ledger.ZswapSecretKeys.fromSeed(SEED);
  const coin = ledger.decodeShieldedCoinInfo({
    color: ledger.encodeRawTokenType(ledger.sampleRawTokenType() as never),
    nonce: NONCE,
    value: VALUE
  });
  const output = ledger.ZswapOutput.new(
    coin as never,
    0 as never,
    keys.coinPublicKey as never,
    keys.encryptionPublicKey as never
  );

  return ledger.ZswapOffer.fromOutput(output as never);
};
