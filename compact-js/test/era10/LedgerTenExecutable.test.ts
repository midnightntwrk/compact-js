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
 * **A ledger 10 contract, executed through `/v10/effect`.**
 *
 * @remarks
 * `Fixtures.test.ts` checks the era's artifacts exist and were built by the compactc it declares.
 * That alone would make this CI leg a file-existence check — it would stay green if the entry could
 * not execute a single circuit. This suite is what makes the leg mean something: a contract
 * compiled for ledger 10, deployed and called through the era-pinned entry, with its state crossing
 * into the ledger 10 conversions.
 *
 * **No resolution scope, and that is the point.** The era 8 equivalent runs in a vitest project
 * whose alias repoints `@midnight-ntwrk/compact-runtime` at the 0.16 line, because a 0.31 artifact
 * opens with that bare name whatever era it was built for. compactc 0.38 instead emits
 * `@midnightntwrk/compact-runtime-v2` for ledger 10, so the artifact asks for its own runtime by
 * name and resolves it from the project like any other dependency. `vitest.era10.config.ts`
 * therefore carries no alias — which is the answer to #60, demonstrated here rather than asserted.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { NodeContext } from '@effect/platform-node';
import { CompiledContract, ContractExecutable, Ledger } from '@midnightntwrk/compact-js/v10/effect';
import { ZKFileConfiguration } from '@midnightntwrk/compact-js-node/effect';
import * as Configuration from '@midnightntwrk/platform-js/effect/Configuration';
import * as ContractAddress from '@midnightntwrk/platform-js/effect/ContractAddress';
import { ConfigProvider, Effect, Layer } from 'effect';
import { describe, expect, it } from 'vitest';

import type * as V2_0_23 from '../../src/effect/internal/runtime/v2_0_23.js';
import { FIXTURE_ROOT, IS_SHIPPED } from './era10.js';

/**
 * The counter as the generated artifact really is, hand-written for the same reason era 8's is:
 * `managed-v10/` is gitignored, so a clean checkout has no `.d.ts` and `test-typecheck` has to pass
 * before `yarn compact-v10` has ever run. A `type` rather than an `interface`, so it picks up the
 * implicit index signature `Contract<PS>`'s members need, and asynchronous, which is what compactc
 * 0.34 and later emit.
 */
type CounterPrivateState = { count: number };

type CounterWitnesses = {
  private_increment(context: V2_0_23.WitnessContext<CounterPrivateState>): [CounterPrivateState, []];
};

type CounterCircuits = {
  increment(context: V2_0_23.CircuitContext<CounterPrivateState>): Promise<V2_0_23.CircuitResults<CounterPrivateState, []>>;
  decrement(
    context: V2_0_23.CircuitContext<CounterPrivateState>,
    amount: bigint
  ): Promise<V2_0_23.CircuitResults<CounterPrivateState, []>>;
  reset(context: V2_0_23.CircuitContext<CounterPrivateState>): Promise<V2_0_23.CircuitResults<CounterPrivateState, []>>;
};

type Era10CounterContract = {
  witnesses: CounterWitnesses;
  circuits: CounterCircuits;
  impureCircuits: CounterCircuits;
  provableCircuits: CounterCircuits;
  initialState(
    context: V2_0_23.ConstructorContext<CounterPrivateState>
  ): Promise<V2_0_23.ConstructorResult<CounterPrivateState>>;
};

type VerifyProofPrivateState = Record<string, never>;

type VerifyProofWitnesses = {
  innerProof(context: V2_0_23.WitnessContext<VerifyProofPrivateState>): [VerifyProofPrivateState, Uint8Array];
};

type VerifyProofCircuits = {
  verify(
    context: V2_0_23.CircuitContext<VerifyProofPrivateState>,
    value: bigint
  ): Promise<V2_0_23.CircuitResults<VerifyProofPrivateState, bigint>>;
};

type Era10VerifyProofContract = {
  witnesses: VerifyProofWitnesses;
  circuits: VerifyProofCircuits;
  impureCircuits: VerifyProofCircuits;
  provableCircuits: VerifyProofCircuits;
  initialState(
    context: V2_0_23.ConstructorContext<VerifyProofPrivateState>
  ): Promise<V2_0_23.ConstructorResult<VerifyProofPrivateState>>;
};

const ERA10_COUNTER = resolve(FIXTURE_ROOT, 'counter');
const ERA10_VERIFY_PROOF = resolve(FIXTURE_ROOT, 'verifyProof');
const INNER_PROOF = Uint8Array.from(
  Buffer.from(
    JSON.parse(readFileSync(resolve(import.meta.dirname, '../contract/inner-proofs/simple_constraint.json'), 'utf8'))
      .proof,
    'base64'
  )
);
const VALID_COIN_PUBLIC_KEY = 'd2dc8d175c0ef7d1f7e5b7f32bd9da5fcd4c60fa1b651f1d312986269c2d3c79';

const layerFor = (assets: string) =>
  Layer.mergeAll(ZKFileConfiguration.layer(assets), Configuration.layer).pipe(
    Layer.provideMerge(NodeContext.layer),
    Layer.provide(
      Layer.setConfigProvider(
        ConfigProvider.fromMap(new Map([['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY]]), { pathDelim: '_' }).pipe(
          ConfigProvider.constantCase
        )
      )
    )
  );

/** The generated module, imported at run time because the fixture may not exist yet. */
const loadCounter = async (): Promise<{ Contract: new (witnesses: CounterWitnesses) => Era10CounterContract }> =>
  (await import(resolve(ERA10_COUNTER, 'contract/index.js'))) as {
    Contract: new (witnesses: CounterWitnesses) => Era10CounterContract;
  };

const loadExecutable = async () => {
  const { Contract } = await loadCounter();
  return CompiledContract.make<Era10CounterContract>('Era10Counter', Contract).pipe(
    CompiledContract.withWitnesses({
      private_increment: ({ privateState }) => [{ count: privateState.count + 1 }, []]
    }),
    CompiledContract.withCompiledFileAssets(ERA10_COUNTER),
    ContractExecutable.make,
    ContractExecutable.provide(layerFor(ERA10_COUNTER))
  );
};

const loadVerifyProofExecutable = async () => {
  const { Contract } = (await import(resolve(ERA10_VERIFY_PROOF, 'contract/index.js'))) as {
    Contract: new (witnesses: VerifyProofWitnesses) => Era10VerifyProofContract;
  };
  return CompiledContract.make<Era10VerifyProofContract>('Era10VerifyProof', Contract).pipe(
    CompiledContract.withWitnesses({ innerProof: ({ privateState }) => [privateState, INNER_PROOF] }),
    CompiledContract.withCompiledFileAssets(ERA10_VERIFY_PROOF),
    ContractExecutable.make,
    ContractExecutable.provide(layerFor(ERA10_VERIFY_PROOF))
  );
};

const describeWhenShipped = IS_SHIPPED ? describe : describe.skip;

describeWhenShipped('a ledger 10 contract through the `/v10/effect` executable', () => {
  it('is the ledger 10 era, not the era the build binds', () => {
    expect(Ledger.era.ledger).toBe(10);
    expect(Ledger.era.runtime).toBe('0.23');
    // The line is shared with ledger 9's `compact-runtime-v1`, so the package is what says which
    // era this entry is. Asserting the line alone would pass against the wrong runtime.
    expect(Ledger.era.runtimePackage).toBe('@midnightntwrk/compact-runtime-v2');
  });

  it('loads a generated artifact with no resolution scope', async () => {
    // compactc 0.38 names `compact-runtime-v2` in the artifact itself, so this import resolves it
    // from the project. On era 8 the same step needs a vitest alias.
    const { Contract } = await loadCounter();

    expect(Contract).toBeTypeOf('function');
  });

  it('initializes a deployable contract state', async () => {
    const executable = await loadExecutable();

    const result = await Effect.runPromise(executable.initialize({ count: 0 }));

    expect(result.public.contractState).toBeDefined();
    expect(result.private.privateState).toMatchObject({ count: 0 });
    expect(result.private.signingKey.tag).toBe(Ledger.era.defaultCmaSignatureKind);
  });

  it('installs its verifier keys at the v5 slot ledger 10 holds them in', async () => {
    // The end-to-end evidence behind `CONTRACT_OPERATION_VERSION`: compactc 0.38 emits
    // `verifier-key[v8]` for this era, which is the `'v5'` slot. Reading it back off the deployed
    // state proves the executable filed it where the ledger expects, rather than merely that the
    // constant says so.
    const executable = await loadExecutable();

    const result = await Effect.runPromise(executable.initialize({ count: 0 }));
    const verifierKey = result.public.contractState.operation('increment')!.verifierKey;

    expect(Ledger.contractOperationVersionOf(verifierKey)?.version).toBe('v5');
  });

  it('runs a circuit and converts its state through the ledger 10 conversions', async () => {
    const executable = await loadExecutable();
    const deployed = await Effect.runPromise(executable.initialize({ count: 0 }));

    const result = await Effect.runPromise(
      executable.circuit(executable.circuitId('increment'), {
        address: ContractAddress.ContractAddress('ab'.repeat(32)),
        contractState: deployed.public.contractState,
        privateState: deployed.private.privateState
      })
    );

    expect(result.privateState).toMatchObject({ count: 1 });

    // This entry's own `Ledger`, not the bound one: an era 10 runtime value crossing into an era 10
    // ledger value. Against ledger 9's facade this throws inside WASM.
    //
    // `fromRuntimeStateValue`, not `fromRuntimeContractState`: a call reports the post-execution
    // state *value*, not a whole contract state — which is the same conversion the `circuit`
    // command applies when it writes `--output-oc`.
    const rootCall = result.calls[result.calls.length - 1];
    const stateValue = await Effect.runPromise(Ledger.fromRuntimeStateValue(rootCall.public.contractState as never));

    expect(stateValue).toBeDefined();
    expect(() => new Ledger.ChargedState(stateValue as never)).not.toThrow();
  });

  it('reports the inner proof a circuit verified on its call', async () => {
    const executable = await loadVerifyProofExecutable();
    const deployed = await Effect.runPromise(executable.initialize({}));

    const result = await Effect.runPromise(
      executable.circuit(
        executable.circuitId('verify'),
        {
          address: ContractAddress.ContractAddress('ab'.repeat(32)),
          contractState: deployed.public.contractState,
          privateState: deployed.private.privateState
        },
        123n
      )
    );

    expect(result.calls.map((call) => call.private.innerProofs)).toEqual([[INNER_PROOF]]);
  });
});
