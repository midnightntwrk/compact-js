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

import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { NodeContext } from '@effect/platform-node';
import { beforeEach,describe, expect, it } from '@effect/vitest';
import {
  CompiledContract,
  Contract,
  ContractExecutable,
  Ledger} from '@midnightntwrk/compact-js/effect';
import * as ContractConfigurationError from '@midnightntwrk/compact-js/effect/ContractConfigurationError';
import * as ContractRuntimeError from '@midnightntwrk/compact-js/effect/ContractRuntimeError';
import { ZKFileConfiguration } from '@midnightntwrk/compact-js-node/effect';
import { ContractOperation, ContractState, sampleSigningKey } from '@midnightntwrk/compact-runtime-v1';
import {
  ContractDeploy,
  ContractState as LedgerContractState,
  Intent,
  LedgerState,
  type ReplaceAuthority,
  Transaction,
  TransactionContext,
  type UnprovenIntent,
  type VerifierKeyInsert,
  type VerifierKeyRemove,
  verifySignature,
  WellFormedStrictness
} from '@midnightntwrk/ledger-v9';
import * as Configuration from '@midnightntwrk/platform-js/effect/Configuration';
import * as ContractAddress from '@midnightntwrk/platform-js/effect/ContractAddress';
import * as SigningKey from '@midnightntwrk/platform-js/effect/SigningKey';
import { Cause, ConfigProvider, Effect, Exit, Layer, Option } from 'effect';

import { CounterContract } from '../contract';

const COUNTER_ASSETS_PATH = resolve(import.meta.dirname, '../contract/managed/counter');

const VALID_COIN_PUBLIC_KEY = 'd2dc8d175c0ef7d1f7e5b7f32bd9da5fcd4c60fa1b651f1d312986269c2d3c79';
const OTHER_COIN_PUBLIC_KEY = 'ab'.repeat(32);
const INVALID_COIN_PUBLIC_KEY = 'INVALIDd9da5fcd4c601';
// Ledger v9 signing keys are tagged objects; the configuration layer expects the bare hex string.
const VALID_SIGNING_KEY = sampleSigningKey('schnorr').value;
const VALID_ECDSA_SIGNING_KEY = sampleSigningKey('ecdsa').value;

const asLedgerContractState = (contractState: ContractState): LedgerContractState =>
  LedgerContractState.deserialize(contractState.serialize());

const asContractState = (contractState: LedgerContractState): ContractState =>
  ContractState.deserialize(contractState.serialize());

// The ground truth a removal has to match, read independently of the code under test: the ledger
// files a key in the slot its own header tag names and rejects every other pairing.
const VERSION_BY_KEY_TAG: Record<string, string> = {
  'midnight:verifier-key[v6]:': 'v3',
  'midnight:verifier-key[v7]:': 'v4'
};

const heldVersionOf = (contractState: ContractState): string | undefined => {
  const verifierKey = contractState.operation('increment')!.verifierKey;
  return Object.entries(VERSION_BY_KEY_TAG).find(
    ([tag]) => Buffer.from(verifierKey.subarray(0, tag.length)).toString('latin1') === tag
  )?.[1];
};

// Applying a maintenance update to a real ledger, with only proving and funding switched off.
// Signatures stay verified, so the CMA path is exercised rather than waived.
const NETWORK_ID = 'undeployed';
const BLOCK_TIME = new Date('2026-01-01T00:00:00Z');
const INTENT_TTL = new Date(BLOCK_TIME.getTime() + 60 * 60 * 1000);
const BLOCK_SECONDS = BigInt(Math.floor(BLOCK_TIME.getTime() / 1000));

const BLOCK_CONTEXT = {
  secondsSinceEpoch: BLOCK_SECONDS,
  secondsSinceEpochErr: 0,
  parentBlockHash: '00'.repeat(32),
  lastBlockTime: BLOCK_SECONDS
};

const unprovenStrictness = () => {
  const strictness = new WellFormedStrictness();
  strictness.enforceBalancing = false;
  strictness.verifyNativeProofs = false;
  strictness.verifyContractProofs = false;
  strictness.enforceLimits = false;
  return strictness;
};

const applyIntent = (ledgerState: LedgerState, intent: UnprovenIntent) =>
  ledgerState.apply(
    Transaction.fromParts(NETWORK_ID, undefined, undefined, intent).wellFormed(
      ledgerState,
      unprovenStrictness(),
      BLOCK_TIME
    ),
    new TransactionContext(ledgerState, BLOCK_CONTEXT)
  );

// A contract compiled before 0.36, as this era's ledger sees it — the real shape of an older
// deployment rather than a stand-in: the `managed-v8` fixtures are the ZKIR v2 line.
const holdingOlderVerifierKey = (contractState: ContractState): ContractState => {
  const operation = new ContractOperation();
  operation.verifierKey = new Uint8Array(
    readFileSync(resolve(import.meta.dirname, '../contract/managed-v8/counter/keys/increment.verifier'))
  );
  contractState.setOperation('increment', operation);
  return contractState;
};

// The typed failure of `exit`; `undefined` for a success or a defect, which a caller's `expect` then rejects.
const failureOf = (exit: Exit.Exit<unknown, unknown>): unknown =>
  Exit.isFailure(exit) ? Option.getOrUndefined(Cause.failureOption(exit.cause)) : undefined;

const testLayer = (configMap: Map<string, string>) =>
  Layer.mergeAll(ZKFileConfiguration.layer(COUNTER_ASSETS_PATH), Configuration.layer).pipe(
    Layer.provideMerge(NodeContext.layer),
    Layer.provide(
      Layer.setConfigProvider(ConfigProvider.fromMap(configMap, { pathDelim: '_' }).pipe(ConfigProvider.constantCase))
    )
  );

describe('ContractExecutable', () => {
  const initialPS = { count: 0 };
  const counterContract = CompiledContract.make<CounterContract>('Counter', CounterContract).pipe(
    CompiledContract.withWitnesses({
      private_increment: ({ privateState }) => [{ count: privateState.count + 1 }, []]
    }),
    CompiledContract.withCompiledFileAssets(COUNTER_ASSETS_PATH),
    ContractExecutable.make
  );

  describe('initialize', () => {
    it.effect('fails rather than dies when the configured witnesses are wrong', () =>
      Effect.gen(function* () {
        // The generated `Contract` constructor *throws* a `CompactError` when a witness is missing
        // or misspelled — an ordinary mistake in a hand-written `contract.config.ts`. That call sat
        // in an `Effect.sync` declared with no error channel, so the throw became a **defect**: it
        // passed this method's declared `ContractExecutionError`, passed any consumer's `catchAll`
        // over it, and in the CLI (which runs with `disableErrorReporting`) produced exit 1 with no
        // output at all. `Exit.isFailure` alone would not catch the regression — a die is also a
        // failure — so this asserts the error reached the *typed channel*.
        const misspelled = CompiledContract.make<CounterContract>('Counter', CounterContract).pipe(
          CompiledContract.withWitnesses({
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            private_incremnt: ({ privateState }: any) => [{ count: privateState.count + 1 }, []]
          } as never),
          CompiledContract.withCompiledFileAssets(COUNTER_ASSETS_PATH),
          ContractExecutable.make,
          ContractExecutable.provide(testLayer(new Map([['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY]])))
        );

        const exit = yield* Effect.exit(misspelled.initialize(initialPS));

        expect(Exit.isFailure(exit)).toBe(true);
        const failure = Exit.isFailure(exit) ? Cause.failureOption(exit.cause) : Option.none();
        expect(Option.isSome(failure)).toBe(true);
        expect(ContractRuntimeError.isRuntimeError(Option.getOrThrow(failure))).toBe(true);
        // The message must name the contract and point at the configuration, since the witnesses
        // are the one thing the caller supplied.
        expect(String(Option.getOrThrow(failure))).toMatch(/Counter/);
        expect(String(Option.getOrThrow(failure))).toMatch(/witness/i);
      })
    );

    it.effect('should initialize a new instance', () =>
      Effect.gen(function* () {
        const contract = counterContract.pipe(
          ContractExecutable.provide(testLayer(new Map([['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY]])))
        );
        const result = yield* contract.initialize(initialPS);

        expect(result.public.contractState).toBeDefined();
        expect(result.public.contractState.data).toBeDefined();
        expect(result.private.signingKey).toBeDefined();
        expect(result.private.privateState).toMatchObject(initialPS);
      })
    );

    it.effect('samples a signing key tagged with the era default when none is configured', () =>
      Effect.gen(function* () {
        const contract = counterContract.pipe(
          ContractExecutable.provide(testLayer(new Map([['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY]])))
        );
        const result = yield* contract.initialize(initialPS);
        const signingKey = result.private.signingKey;

        // The sampled key must carry the era's own default scheme and its bare hex value. Both
        // halves are era-varying at the runtime seam — onchain-runtime-v3 samples an untagged hex
        // string, v4 a `{ tag, value }` pair — so this is what pins the sampling path while the
        // seam absorbs that difference. The pre-existing test above only asserts `toBeDefined`,
        // which a dropped tag or a stringified key object would both survive.
        expect(signingKey.tag).toEqual(Ledger.era.defaultCmaSignatureKind);
        expect(signingKey.value).toMatch(/^[0-9a-f]+$/);

        // ...and it must be the key the on-chain maintenance authority was actually built from.
        const committee = asLedgerContractState(result.public.contractState).maintenanceAuthority.committee;
        expect(committee).toHaveLength(1);
        expect(committee[0].tag).toEqual(Ledger.era.defaultCmaSignatureKind);
      })
    );

    it.effect('should return the given signing key', () =>
      Effect.gen(function* () {
        const contract = counterContract.pipe(
          ContractExecutable.provide(
            testLayer(
              new Map([
                ['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY],
                ['KEYS_SIGNING', VALID_SIGNING_KEY]
              ])
            )
          )
        );
        const result = yield* contract.initialize(initialPS);

        expect(result.public.contractState).toBeDefined();
        expect(result.private.signingKey).toEqual(SigningKey.make(VALID_SIGNING_KEY));
      })
    );

    it.effect('should derive an ECDSA maintenance authority from an ECDSA signing key', () =>
      Effect.gen(function* () {
        const contract = counterContract.pipe(
          ContractExecutable.provide(
            testLayer(
              new Map([
                ['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY],
                ['KEYS_SIGNING', VALID_ECDSA_SIGNING_KEY],
                ['KEYS_SIGNING_KIND', 'ecdsa']
              ])
            )
          )
        );
        const result = yield* contract.initialize(initialPS);

        expect(result.private.signingKey).toEqual(SigningKey.make(VALID_ECDSA_SIGNING_KEY, 'ecdsa'));
        // The CMA verifying key must be derived with the caller-supplied scheme, not coerced to Schnorr.
        const committee = asLedgerContractState(result.public.contractState).maintenanceAuthority.committee;
        expect(committee).toHaveLength(1);
        expect(committee[0].tag).toEqual('ecdsa');
      })
    );

    it.effect('names the scheme and length, never the key, when the verifying key cannot be derived', () =>
      Effect.gen(function* () {
        // 35 bytes: accepted by `SigningKey.Value` (32..=35) but rejected by the ledger, which
        // reads exactly 32. That gap is the realistic way a well-formed key reaches this failure.
        const overlongSigningKey = `${VALID_SIGNING_KEY}aabbcc`;
        const contract = counterContract.pipe(
          ContractExecutable.provide(
            testLayer(
              new Map([
                ['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY],
                ['KEYS_SIGNING', overlongSigningKey]
              ])
            )
          )
        );
        const error = yield* contract.initialize(initialPS).pipe(Effect.flip);

        if (!ContractConfigurationError.isConfigurationError(error)) {
          return expect.fail(`expected a ContractConfigurationError, got ${error}`);
        }
        expect(error.message).toContain("'schnorr'");
        expect(error.message).toContain('35 bytes');
        // The signing key is secret, so no part of it may appear — neither in the message nor in
        // the ledger rejection carried as its cause. Matching the 32-byte prefix rather than the
        // whole value also catches a leak that prints only the part the ledger could read.
        expect(error.message).not.toContain(VALID_SIGNING_KEY);
        expect(String(error.cause)).not.toContain(VALID_SIGNING_KEY);
      })
    );

    it.effect('should fail with an invalid CoinPublicKey', () =>
      Effect.gen(function* () {
        const contract = counterContract.pipe(
          ContractExecutable.provide(testLayer(new Map([['KEYS_COIN_PUBLIC', INVALID_COIN_PUBLIC_KEY]])))
        );
        const error = yield* contract.initialize({ count: 0 }).pipe(Effect.flip);

        expect(error).toBeInstanceOf(ContractConfigurationError.ContractConfigurationError);
      })
    );

    it.effect.each([2, 31, 33])('names the length of a CoinPublicKey of %i bytes', (byteLength) =>
      Effect.gen(function* () {
        const contract = counterContract.pipe(
          ContractExecutable.provide(testLayer(new Map([['KEYS_COIN_PUBLIC', 'ab'.repeat(byteLength)]])))
        );
        const error = yield* contract.initialize({ count: 0 }).pipe(Effect.flip);

        expect(error).toBeInstanceOf(ContractConfigurationError.ContractConfigurationError);
        expect((error as ContractConfigurationError.ContractConfigurationError).cause).toMatchObject({
          message: `The coin public key must be 32 bytes long, but has ${byteLength}`
        });
      })
    );

    it.effect.each(['', 'a'.repeat(63), `0x${'ab'.repeat(32)}`, 'not-a-key'])(
      "asks for hex digits when the CoinPublicKey is '%s'",
      (coinPublicKey) =>
        Effect.gen(function* () {
          const contract = counterContract.pipe(
            ContractExecutable.provide(testLayer(new Map([['KEYS_COIN_PUBLIC', coinPublicKey]])))
          );
          const error = yield* contract.initialize({ count: 0 }).pipe(Effect.flip);

          expect((error as ContractConfigurationError.ContractConfigurationError).cause).toMatchObject({
            message: 'The coin public key must be 64 hex digits, without a 0x prefix'
          });
        })
    );

    it.effect('says that a Bech32m CoinPublicKey is not supported', () =>
      Effect.gen(function* () {
        const contract = counterContract.pipe(
          ContractExecutable.provide(
            testLayer(new Map([['KEYS_COIN_PUBLIC', `mn_shield-cpk_undeployed1${'q'.repeat(58)}`]]))
          )
        );
        const error = yield* contract.initialize({ count: 0 }).pipe(Effect.flip);

        expect((error as ContractConfigurationError.ContractConfigurationError).cause).toMatchObject({
          message: 'A Bech32m coin public key is not supported yet, use its hex form'
        });
      })
    );

    it.scoped('blames the ZK assets, not the contract state, when they hold no verifier key for a circuit', () =>
      Effect.gen(function* () {
        // A manifest that marks the circuit proof-free and no key file: the configuration then
        // reports no key at all, rather than failing to read one.
        const assets = yield* Effect.acquireRelease(
          Effect.sync(() => {
            const dir = mkdtempSync(join(tmpdir(), 'counter-no-keys-'));
            cpSync(COUNTER_ASSETS_PATH, dir, { recursive: true });
            rmSync(join(dir, 'keys'), { recursive: true });
            const manifestPath = join(dir, 'compiler/contract-info.json');
            const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
            manifest.circuits = manifest.circuits.map((circuit: object) => ({ ...circuit, proof: false }));
            writeFileSync(manifestPath, JSON.stringify(manifest));
            return dir;
          }),
          (dir) => Effect.sync(() => rmSync(dir, { recursive: true, force: true }))
        );
        const contract = CompiledContract.make<CounterContract>('Counter', CounterContract).pipe(
          CompiledContract.withWitnesses({
            private_increment: ({ privateState }) => [{ count: privateState.count + 1 }, []]
          }),
          CompiledContract.withCompiledFileAssets(assets),
          ContractExecutable.make,
          ContractExecutable.provide(testLayer(new Map([['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY]])))
        );

        const failure = failureOf(yield* contract.initialize({ count: 0 }).pipe(Effect.exit));

        expect(ContractConfigurationError.isConfigurationError(failure)).toBe(true);
        expect((failure as ContractConfigurationError.ContractConfigurationError).message).toBe(
          "Failed to find a verifier key for circuit 'increment'"
        );
      })
    );
  });

  describe('circuits', () => {
    let contract: ContractExecutable.ContractExecutable<
      CounterContract,
      Contract.Contract.PrivateState<CounterContract>,
      unknown
    >;
    let deployment: ContractDeploy;

    // Create and initialize a new contract instance for each test.
    beforeEach(async () => {
      contract = counterContract.pipe(
        ContractExecutable.provide(testLayer(new Map([['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY]])))
      );
      const result = await contract.initialize({ count: 0 }).pipe(Effect.runPromise);
      deployment = new ContractDeploy(asLedgerContractState(result.public.contractState));
    });

    it('should return identifiers of provable circuits', () => {
      const circuitIds = contract.getProvableCircuitIds();

      expect(circuitIds.length).toBeGreaterThan(0);
    });

    it('should brand a circuit identifier without altering it', () => {
      // The brand is erased at runtime, so the value handed to the ledger is the plain name.
      expect(contract.circuitId('increment')).toBe('increment');
      expect(contract.getProvableCircuitIds()).toContain(contract.circuitId('increment'));
    });

    it.effect('should return updated contract state', () =>
      Effect.gen(function* () {
        const result = yield* contract.circuit(Contract.ProvableCircuitId<CounterContract>('increment'), {
          address: ContractAddress.ContractAddress(deployment.address),
          contractState: asContractState(deployment.initialState),
          privateState: { count: 0 }
        });

        expect(result.calls[result.calls.length - 1].public.contractState).toBeDefined();
        expect(result.privateState).toMatchObject({ count: 1 });
        // `increment` calls one witness, so its single call carries one private transcript output.
        expect(result.calls.map((call) => call.private.privateTranscriptOutputs.length)).toEqual([1]);
        // Inner proofs are normalised to an array on every era, so a consumer can forward them
        // without testing the line. 0.22 has no `inner_proof` instruction and reports none, which
        // must read as empty rather than as `undefined` — the CLI branches on `.length`.
        expect(result.calls.map((call) => call.private.innerProofs)).toEqual([[]]);
      })
    );

    it.effect('reports a circuit the contract does not have as not found', () =>
      Effect.gen(function* () {
        const failure = failureOf(
          yield* contract
            .circuit(Contract.ProvableCircuitId<CounterContract>('nonexistent' as never), {
              address: ContractAddress.ContractAddress(deployment.address),
              contractState: asContractState(deployment.initialState),
              privateState: { count: 0 }
            })
            .pipe(Effect.exit)
        );

        expect(ContractRuntimeError.isRuntimeError(failure)).toBe(true);
        expect((failure as ContractRuntimeError.ContractRuntimeError).cause).toMatchObject({
          message: 'Circuit Counter#nonexistent could not be found.'
        });
      })
    );

    it.effect('names the length of a CoinPublicKey that is not 32 bytes', () =>
      Effect.gen(function* () {
        const shortKeyContract = counterContract.pipe(
          ContractExecutable.provide(testLayer(new Map([['KEYS_COIN_PUBLIC', 'abcd']])))
        );
        const failure = failureOf(
          yield* shortKeyContract
            .circuit(Contract.ProvableCircuitId<CounterContract>('increment'), {
              address: ContractAddress.ContractAddress(deployment.address),
              contractState: asContractState(deployment.initialState),
              privateState: { count: 0 }
            })
            .pipe(Effect.exit)
        );

        expect(ContractRuntimeError.isRuntimeError(failure)).toBe(true);
        expect((failure as ContractRuntimeError.ContractRuntimeError).cause).toMatchObject({
          message: 'The coin public key must be 32 bytes long, but has 2'
        });
      })
    );

    it.effect('runs the circuit from the zswap local state it is given', () =>
      Effect.gen(function* () {
        const deployed = yield* contract.initialize({ count: 0 });
        // Unlike a fresh state for the configured key: another key, and an index already advanced.
        const given = { ...deployed.private.zswapLocalState, currentIndex: 5n };
        // Configured with another coin key, so a fresh zswap state would carry that key instead.
        const otherKeyContract = counterContract.pipe(
          ContractExecutable.provide(testLayer(new Map([['KEYS_COIN_PUBLIC', OTHER_COIN_PUBLIC_KEY]])))
        );

        const result = yield* otherKeyContract.circuit(Contract.ProvableCircuitId<CounterContract>('increment'), {
          address: ContractAddress.ContractAddress(deployment.address),
          contractState: asContractState(deployment.initialState),
          privateState: { count: 0 },
          zswapLocalState: given
        });

        expect(result.zswapLocalState).toEqual(given);
      })
    );
  });

  describe('contract maintenance operations', () => {
    let contract: ContractExecutable.ContractExecutable<
      CounterContract,
      Contract.Contract.PrivateState<CounterContract>,
      unknown
    >;
    let deployment: ContractDeploy;

    // Create and initialize a new contract instance for each test.
    beforeEach(async () => {
      contract = counterContract.pipe(
        ContractExecutable.provide(testLayer(new Map([
          ['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY],
          ['KEYS_SIGNING', VALID_SIGNING_KEY]
        ])))
      );
      const result = await contract.initialize({ count: 0 }).pipe(Effect.runPromise);
      deployment = new ContractDeploy(asLedgerContractState(result.public.contractState));
    });

    it.effect('replaceContractMaintenanceAuthority should return new signing key', () =>
      Effect.gen(function* () {
        const result = yield* contract.replaceContractMaintenanceAuthority(
          Option.none(),
          {
            address: ContractAddress.ContractAddress(deployment.address),
            contractState: asContractState(deployment.initialState),
          }
        );

        expect(result.public.maintenanceUpdate).toBeDefined();
        expect(result.public.maintenanceUpdate.counter).toEqual(deployment.initialState.maintenanceAuthority.counter);
        expect(
          (result.public.maintenanceUpdate.updates[0] as ReplaceAuthority).authority.counter
            - deployment.initialState.maintenanceAuthority.counter
        ).toEqual(1n);
        expect(result.private.signingKey).not.toEqual(SigningKey.make(VALID_SIGNING_KEY));
      })
    );

    it.effect('removeContractOperation should work', () =>
      Effect.gen(function* () {
        const result = yield* contract.removeContractOperation(
          Contract.ProvableCircuitId<CounterContract>('increment'),
          {
            address: ContractAddress.ContractAddress(deployment.address),
            contractState: asContractState(deployment.initialState),
          }
        );

        expect(result.public.maintenanceUpdate).toBeDefined();
        expect(result.public.maintenanceUpdate.counter).toEqual(deployment.initialState.maintenanceAuthority.counter);
        const removals = result.public.maintenanceUpdate.updates as VerifierKeyRemove[];
        expect(removals.map((removal) => removal.operation)).toEqual(['increment']);
        expect(result.private.signingKey).toEqual(SigningKey.make(VALID_SIGNING_KEY));
      })
    );

    it.effect('removeContractOperation should name only the version the contract holds the key at', () =>
      Effect.gen(function* () {
        // The version chosen, over both slots this era can hold a key at. The ledger test below
        // proves why only that one may be named; this pins which one the code picks.
        for (const contractState of [
          asContractState(deployment.initialState),
          holdingOlderVerifierKey(asContractState(deployment.initialState))
        ]) {
          const result = yield* contract.removeContractOperation(
            Contract.ProvableCircuitId<CounterContract>('increment'),
            { address: ContractAddress.ContractAddress(deployment.address), contractState }
          );

          const removals = result.public.maintenanceUpdate.updates as VerifierKeyRemove[];
          expect(removals).toHaveLength(1);
          expect(removals[0].version.version).toBe(heldVersionOf(contractState));
        }
      })
    );

    it.effect('removeContractOperation should clear the key when applied to a ledger', () =>
      Effect.gen(function* () {
        // The rule itself, rather than a restatement of it. #111 shipped green because every
        // assertion checked update *shape*, and the sweep's updates were perfectly well-formed —
        // only applying one shows that naming an absent version fails the whole thing. Both slots
        // are covered: a 0.36+ contract holds `v4`, a pre-0.36 one holds `v3`.
        for (const contractState of [
          asContractState(deployment.initialState),
          holdingOlderVerifierKey(asContractState(deployment.initialState))
        ]) {
          const deploy = new ContractDeploy(asLedgerContractState(contractState));
          const [deployed] = applyIntent(LedgerState.blank(NETWORK_ID), Intent.new(INTENT_TTL).addDeploy(deploy));
          expect(deployed.index(deploy.address)?.operation('increment')).toBeDefined();

          const result = yield* contract.removeContractOperation(
            Contract.ProvableCircuitId<CounterContract>('increment'),
            { address: ContractAddress.ContractAddress(deploy.address), contractState }
          );
          const [removed, applied] = applyIntent(
            deployed,
            Intent.new(INTENT_TTL).addMaintenanceUpdate(result.public.maintenanceUpdate)
          );

          // `error` names the rejected version, so a regression reads as the ledger's own
          // complaint ("the verifier key for increment version V3 was not present") rather than
          // as an opaque status.
          expect([applied.type, applied.error ?? '']).toEqual(['success', '']);
          expect(removed.index(deploy.address)?.operation('increment')).toBeUndefined();
        }
      })
    );

    it('removeContractOperation should cover both versions ledger 9 can hold', () => {
      // Pins the fixtures the test above reads as ground truth: without this, both could drift to
      // the same version and the loop would still pass having checked one case twice.
      expect(heldVersionOf(asContractState(deployment.initialState))).toBe('v4');
      expect(heldVersionOf(holdingOlderVerifierKey(asContractState(deployment.initialState)))).toBe('v3');
      expect(Ledger.contractOperationVersions().map((version) => version.version)).toEqual(['v3', 'v4']);
    });

    it.effect('removeContractOperation should fail when the state holds no key for the circuit', () =>
      Effect.gen(function* () {
        // A state file for the wrong contract: this used to build a well-formed no-op update.
        const exit = yield* contract
          .removeContractOperation(Contract.ProvableCircuitId<CounterContract>('increment'), {
            address: ContractAddress.ContractAddress(deployment.address),
            contractState: new ContractState(),
          })
          .pipe(Effect.exit);

        const failure = failureOf(exit);
        expect(ContractConfigurationError.isConfigurationError(failure)).toBe(true);
        expect((failure as ContractConfigurationError.ContractConfigurationError).message).toMatch(
          /no operation for circuit 'increment'/
        );
      })
    );

    it.effect('fails rather than dies when no signing key is configured to authorize an update', () =>
      Effect.gen(function* () {
        const unsigned = counterContract.pipe(
          ContractExecutable.provide(testLayer(new Map([['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY]])))
        );

        const failure = failureOf(
          yield* unsigned
            .removeContractOperation(Contract.ProvableCircuitId<CounterContract>('increment'), {
              address: ContractAddress.ContractAddress(deployment.address),
              contractState: asContractState(deployment.initialState)
            })
            .pipe(Effect.exit)
        );

        expect(ContractConfigurationError.isConfigurationError(failure)).toBe(true);
        expect((failure as ContractConfigurationError.ContractConfigurationError).message).toBe(
          'Signing key required to authorize contract maintenance update'
        );
      })
    );

    it.effect('addOrReplaceContractOperation should work', () =>
      Effect.gen(function* () {
        const result = yield* contract.addOrReplaceContractOperation(
          Contract.ProvableCircuitId<CounterContract>('increment'),
          Contract.VerifierKey(deployment.initialState.operation('increment')!.verifierKey),
          {
            address: ContractAddress.ContractAddress(deployment.address),
            contractState: asContractState(deployment.initialState),
          }
        );

        expect(result.public.maintenanceUpdate).toBeDefined();
        expect(result.public.maintenanceUpdate.counter).toEqual(deployment.initialState.maintenanceAuthority.counter);
        expect((result.public.maintenanceUpdate.updates[0] as VerifierKeyInsert).operation).toEqual('increment');
        // The era's operation version must reach the constructed update, not just the constructor:
        // an insert at the wrong version installs a key the ledger will not resolve for this era.
        expect((result.public.maintenanceUpdate.updates[0] as VerifierKeyInsert).vk.version).toEqual(
          Ledger.makeContractOperationVersion().version
        );
        expect(result.private.signingKey).toEqual(SigningKey.make(VALID_SIGNING_KEY));
      })
    );

    it.effect('should sign a maintenance update with an ECDSA key that verifies against the installed authority', () =>
      Effect.gen(function* () {
        const ecdsaContract = counterContract.pipe(
          ContractExecutable.provide(
            testLayer(
              new Map([
                ['KEYS_COIN_PUBLIC', VALID_COIN_PUBLIC_KEY],
                ['KEYS_SIGNING', VALID_ECDSA_SIGNING_KEY],
                ['KEYS_SIGNING_KIND', 'ecdsa']
              ])
            )
          )
        );
        const deployResult = yield* ecdsaContract.initialize({ count: 0 });
        const ecdsaDeployment = new ContractDeploy(asLedgerContractState(deployResult.public.contractState));
        const installedAuthority = ecdsaDeployment.initialState.maintenanceAuthority.committee[0];

        const result = yield* ecdsaContract.removeContractOperation(
          Contract.ProvableCircuitId<CounterContract>('increment'),
          {
            address: ContractAddress.ContractAddress(ecdsaDeployment.address),
            contractState: asContractState(ecdsaDeployment.initialState),
          }
        );

        const [, signature] = result.public.maintenanceUpdate.signatures[0];
        expect(installedAuthority.tag).toEqual('ecdsa');
        expect(signature.tag).toEqual('ecdsa');
        expect(verifySignature(installedAuthority, result.public.maintenanceUpdate.dataToSign, signature)).toBe(true);
      })
    );

    it.effect('should fail loudly when the signing key uses an unsupported signature scheme', () =>
      Effect.gen(function* () {
        // The typed API advertises only 'schnorr' | 'ecdsa'; a scheme outside that set must be
        // rejected at the boundary rather than silently coerced to Schnorr.
        const unsupportedKey = SigningKey.make(VALID_SIGNING_KEY, 'rsa' as SigningKey.SignatureKind);
        const error = yield* contract.replaceContractMaintenanceAuthority(
          Option.some(unsupportedKey),
          {
            address: ContractAddress.ContractAddress(deployment.address),
            contractState: asContractState(deployment.initialState),
          }
        ).pipe(Effect.flip);

        expect(error).toBeInstanceOf(ContractConfigurationError.ContractConfigurationError);
        expect((error as ContractConfigurationError.ContractConfigurationError).message).toContain('rsa');
      })
    );
  });
});
