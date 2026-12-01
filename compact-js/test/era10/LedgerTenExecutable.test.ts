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

import { NodeContext } from '@effect/platform-node';
import * as Configuration from '@midnight-ntwrk/platform-js/effect/Configuration';
import * as ContractAddress from '@midnight-ntwrk/platform-js/effect/ContractAddress';
import { CompiledContract, ContractExecutable, Ledger } from '@midnightntwrk/compact-js/v10/effect';
import { ZKFileConfiguration } from '@midnightntwrk/compact-js-node/effect';
import { sampleContractAddress } from 'compact-runtime-ledger10';
import { ConfigProvider, Effect, Layer } from 'effect';
import { expect, it } from 'vitest';

import { describeWithFixture, ERA10_COUNTER, type Era10CounterContract, loadEra10Counter } from './counterFixture.js';

/**
 * **A ledger 10 contract, executed through `/v10/effect`.**
 *
 * @remarks
 * Mirrors `test/era8/LedgerEightExecutable.test.ts`. The suite runs in the era 10 vitest project,
 * whose alias points `@midnight-ntwrk/compact-runtime` at the 0.22 line.
 */
const VALID_COIN_PUBLIC_KEY = 'd2dc8d175c0ef7d1f7e5b7f32bd9da5fcd4c60fa1b651f1d312986269c2d3c79';

const testLayer = Layer.mergeAll(ZKFileConfiguration.layer(ERA10_COUNTER), Configuration.layer).pipe(
  Layer.provideMerge(NodeContext.layer),
  Layer.provide(
    Layer.setConfigProvider(
      ConfigProvider.fromMap(new Map([['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY]]), { pathDelim: '_' }).pipe(
        ConfigProvider.constantCase
      )
    )
  )
);

const loadExecutable = async () => {
  const { Contract } = await loadEra10Counter();
  return CompiledContract.make<Era10CounterContract>('Era10Counter', Contract).pipe(
    CompiledContract.withWitnesses({
      private_increment: ({ privateState }) => [{ count: privateState.count + 1 }, []]
    }),
    CompiledContract.withCompiledFileAssets(ERA10_COUNTER),
    ContractExecutable.make,
    ContractExecutable.provide(testLayer)
  );
};

describeWithFixture('a ledger 10 contract through the `/v10/effect` executable', () => {
  it('is the ledger 10 era, not the era the build binds', () => {
    expect(Ledger.era.ledger).toBe(10);
    expect(Ledger.era.runtime).toBe('0.22');
  });

  it('initializes a deployable contract state', async () => {
    const executable = await loadExecutable();
    const result = await Effect.runPromise(executable.initialize({ count: 0 }));

    expect(result.public.contractState).toBeDefined();
    expect(result.private.privateState).toMatchObject({ count: 0 });
    expect(result.private.signingKey.tag).toBe(Ledger.era.defaultCmaSignatureKind);
    expect(result.private.signingKey.value).toMatch(/^[0-9a-f]+$/);
  });

  it('converts its deploy result through the ledger 10 conversions', async () => {
    const executable = await loadExecutable();
    const result = await Effect.runPromise(executable.initialize({ count: 0 }));
    const ledgerState = await Effect.runPromise(Ledger.fromRuntimeContractState(result.public.contractState));

    expect(ledgerState).toBeInstanceOf(Ledger.ContractState);
  });

  it('runs a circuit and reports the root call', async () => {
    const executable = await loadExecutable();
    const deployed = await Effect.runPromise(executable.initialize({ count: 0 }));
    const address = ContractAddress.ContractAddress(sampleContractAddress());

    const result = await Effect.runPromise(
      executable.circuit(executable.circuitId('increment'), {
        address,
        contractState: deployed.public.contractState,
        privateState: deployed.private.privateState
      })
    );

    expect(result.calls).toHaveLength(1);
    expect(result.calls[0]?.circuitId).toBe('increment');
    expect(result.calls[0]?.contractAddress).toBe(address);
    expect(result.calls[0]?.public.partitionedTranscript).toHaveLength(2);
    expect(result.privateState).toMatchObject({ count: 1 });
  });

  it('reports gas costs on ledger 10', async () => {
    const executable = await loadExecutable();
    const deployed = await Effect.runPromise(executable.initialize({ count: 0 }));

    const result = await Effect.runPromise(
      executable.circuit(executable.circuitId('increment'), {
        address: ContractAddress.ContractAddress(sampleContractAddress()),
        contractState: deployed.public.contractState,
        privateState: deployed.private.privateState
      })
    );

    // 0.22 (like 0.21) accumulates gasCosts per contract address.
    expect(result.gasCosts).toBeDefined();
  });
});
