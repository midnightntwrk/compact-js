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

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import * as rootEntry from '@midnightntwrk/compact-js';
import * as effectEntry from '@midnightntwrk/compact-js/effect';
import { Ledger } from '@midnightntwrk/compact-js/effect';
import * as v8EffectEntry from '@midnightntwrk/compact-js/v8/effect';
import * as v9Entry from '@midnightntwrk/compact-js/v9';
import * as v9EffectEntry from '@midnightntwrk/compact-js/v9/effect';
import * as v10Entry from '@midnightntwrk/compact-js/v10';
import * as v10EffectEntry from '@midnightntwrk/compact-js/v10/effect';
import {
  ContractState as RuntimeV0_22ContractState,
  CostModel as RuntimeV0_22CostModel
} from '@midnightntwrk/compact-runtime-v1';
import * as LedgerV8 from '@midnightntwrk/ledger-v8';
import * as LedgerV9 from '@midnightntwrk/ledger-v9';
import { ContractState, LedgerParameters } from '@midnightntwrk/ledger-v9';
import * as LedgerV10 from '@midnightntwrk/ledger-v10';
import * as SigningKey from '@midnightntwrk/platform-js/effect/SigningKey';
import { CostModel as RuntimeV0_16CostModel } from 'compact-runtime-ledger8';
import { describe, expect, it } from 'vitest';

import * as eraFreeSurface from '../../src/effect/internal/eraFreeSurface.js';
import * as eraNeutralSurface from '../../src/effect/internal/eraNeutralSurface.js';
import * as V10 from '../../src/effect/internal/ledger/v10.js';

// Contract events are a ledger 9 feature: compact-runtime 0.16 has no `LogEvent`, no per-context
// event accumulation, and onchain-runtime-v3's `log` payload is a bare `EncodedStateValue` with no
// emitting-contract address. #388 requires such a member to be *absent* from an older era's entry,
// not present and failing at run time.
const CONTRACT_EVENT_EXPORTS = [
  'ContractEventStore',
  'ContractEventValidationError',
  'ContractLog',
  // `ContractEventValidator` is star-exported rather than namespaced, so its member is named here.
  'validateEvents'
];

const NETWORK_ID = 'undeployed';
const TRANSACTION_TTL = new Date('2030-01-01T00:00:00Z');

// Real compiled keys: 0.36 emits ZKIR v3 (`verifier-key[v7]`), `managed-v8` is the ZKIR v2 line.
const verifierKeyAt = (assets: string) =>
  new Uint8Array(readFileSync(resolve(import.meta.dirname, `../contract/${assets}/counter/keys/increment.verifier`)));

const V7_VERIFIER_KEY = verifierKeyAt('managed');
const V6_VERIFIER_KEY = verifierKeyAt('managed-v8');

// Structural in the era, so one helper reads both entries' facades.
const versionsOf = (ledger: { contractOperationVersions: () => readonly { readonly version: string }[] }) =>
  ledger.contractOperationVersions().map((v) => v.version);

describe('Ledger era seam', () => {
  it('describes the ledger 9 era', () => {
    expect(Ledger.era.ledger).toBe(9);
    expect(Ledger.era.supportsCmaSignatureKind('schnorr')).toBe(true);
    expect(Ledger.era.supportsCmaSignatureKind('ecdsa')).toBe(true);
    expect(Ledger.era.defaultCmaSignatureKind).toBe('schnorr');
    expect(Ledger.era.cmaSignatureKindsDescription).toBe('schnorr, ecdsa');
  });

  it('binds the seam to the ledger 9 package', () => {
    // Identity, not shape: the seam's classes must BE ledger-v9's, or `instanceof` checks and
    // WASM-side branding break for consumers that mix seam and direct-ledger values.
    expect(Ledger.ContractState).toBe(ContractState);
    expect(Ledger.LedgerParameters).toBe(LedgerParameters);
  });

  it('constructs era-versioned values without leaking the version literal', () => {
    expect(Ledger.makeContractOperationVersion().version).toBe('v4');
  });

  it('enumerates every operation version it can hold a key at, not just the one it inserts at', () => {
    expect(versionsOf(Ledger)).toEqual(['v3', 'v4']);
    expect(versionsOf(Ledger)).toContain(Ledger.makeContractOperationVersion().version);
  });

  it('resolves a held key to the version holding it, over every version the era enumerates', () => {
    // What a removal names, and both directions matter: naming a version the contract does *not*
    // hold fails the whole maintenance update on chain (#111), naming only the era's insert
    // version leaves a pre-0.36 contract's circuit callable (#68).
    expect(Ledger.contractOperationVersionOf(V7_VERIFIER_KEY)?.version).toBe('v4');
    expect(Ledger.contractOperationVersionOf(V6_VERIFIER_KEY)?.version).toBe('v3');
    expect(versionsOf(Ledger)).toContain(Ledger.contractOperationVersionOf(V6_VERIFIER_KEY)?.version);
  });

  it('resolves no version for bytes that are not one of its verifier keys', () => {
    expect(Ledger.contractOperationVersionOf(new Uint8Array([0, 1, 2]))).toBeUndefined();
  });
});

describe('era-pinned entries', () => {
  it('`/v9` mirrors `/v9/effect`, not the unsuffixed root', () => {
    // This asserted key-parity with the *root* entry, which could never go red: `/v9` was
    // `export * from '../index.js'`, so the two sides were literally the same module. That alias
    // is the regression the era-pinned entries exist to prevent — the root barrel resolves both
    // seams' `current.ts`, so repointing it at ledger 10 would have made `/v9` a ledger 10 entry
    // with nothing to catch it, while `/v9/effect` (already pinned) stayed on ledger 9. `/v8`
    // states the intended shape: an era entry mirrors its own `/effect` twin.
    expect(Object.keys(v9Entry).sort()).toEqual(Object.keys(v9EffectEntry).sort());
    // Object identity, so re-aliasing this entry to the root fails here even while the bound era
    // still happens to be 9 and every key-set comparison would agree.
    expect(v9Entry.Ledger).toBe(v9EffectEntry.Ledger);
    expect(v9Entry.Ledger).not.toBe(effectEntry.Ledger);
  });

  it('`/v9/effect` exposes the same API as `/effect`', () => {
    expect(Object.keys(v9EffectEntry).sort()).toEqual(Object.keys(effectEntry).sort());
  });

  it('the unsuffixed root follows the bound era, which is what it is for', () => {
    // `/v9` no longer aliases the root, so this is what pins the distinction between them. The
    // root is deliberately "whichever era this build bound" and must keep resolving through
    // `current.ts`; an era entry must not. Asserted by object identity rather than by era number,
    // because both say 9 today and will not the first time `current.ts` advances — which is the
    // moment these two are supposed to diverge.
    expect(rootEntry.ContractExecutable).toBe(effectEntry.ContractExecutable);
    expect(v9Entry.ContractExecutable).not.toBe(effectEntry.ContractExecutable);
  });

  it('`/v9/effect` binds ledger 9 itself rather than following the build\'s bound era', () => {
    // The regression this catches: while `/v9/effect` re-exported `Ledger.ts`, it resolved through
    // `internal/ledger/current.ts` — so repointing that at ledger 10 turned `/v9` into a ledger 10
    // entry with no build error and no test failure, because every `/v9`-vs-root comparison was
    // then comparing an alias with its own target. A namespace object distinct from the root
    // entry's is the observable evidence that this entry carries its own binding; the class
    // identity asserted below shows the two still agree on the era today.
    expect((v9EffectEntry as typeof effectEntry).Ledger).not.toBe(effectEntry.Ledger);
    expect((v9EffectEntry as typeof effectEntry).Ledger.era.ledger).toBe(9);
    expect((v9EffectEntry as typeof effectEntry).Ledger.era.runtime).toBe('0.23');
  });

  it('`/v9/effect` resolves the ledger 9 package', () => {
    // Anchored on the ledger-v9 package itself, not on the unsuffixed entry (which `/v9/effect`
    // re-exports, making any comparison against it a tautology) and not on the literal `9` (whose
    // obvious repair, when red, is to edit the number). This goes red the day `current.ts` is
    // repointed at another era while `/v9` still claims era 9 — the regression this entry exists
    // to catch.
    expect((v9EffectEntry as typeof effectEntry).Ledger.ContractState).toBe(ContractState);
    expect((v9EffectEntry as typeof effectEntry).Ledger.LedgerParameters).toBe(LedgerParameters);
  });

  it('offers the boundary wrapper on both seams of every era entry', () => {
    // Both era entries used to export the bare runtime *binding* as `CompactRuntime`, so the one
    // member that makes a WASM rejection a typed failure rather than a defect was missing from the
    // era-pinned paths while the unsuffixed entry had it. One function object across both seams and
    // both eras — identity, not just presence, because a second copy would drift.
    for (const entry of [effectEntry, v9EffectEntry, v8EffectEntry, v10EffectEntry]) {
      expect(entry.CompactRuntime.tryRuntime).toBe(entry.Ledger.tryConvert);
    }
  });
});

describe('the ledger 10 entry', () => {
  it('pins ledger 10 and its paired compact-runtime-v2 line', () => {
    // The line alone no longer identifies the pair — ledger 9 reaches `'0.23'` too, under
    // `compact-runtime-v1` — so the package is what this asserts the era on.
    expect(v10EffectEntry.Ledger.era.ledger).toBe(10);
    expect(v10EffectEntry.Ledger.era.runtime).toBe('0.23');
    expect(v10EffectEntry.Ledger.era.runtimePackage).toBe('@midnightntwrk/compact-runtime-v2');
    expect(v10EffectEntry.CompactRuntime.line).toBe('0.23');
    expect(v10EffectEntry.CompactRuntime.runtimePackage).toBe('@midnightntwrk/compact-runtime-v2');
  });

  it('binds the seam to the ledger 10 package', () => {
    // Identity, not shape, for the reason the ledger 9 case gives: `instanceof` and the ledger's
    // own internal casts fail across two copies of the same class.
    expect(v10EffectEntry.Ledger.ContractState).toBe(LedgerV10.ContractState);
    expect(v10EffectEntry.Ledger.ContractState).not.toBe(ContractState);
  });

  it('holds keys at every operation version the era can carry', () => {
    expect(versionsOf(v10EffectEntry.Ledger)).toEqual(['v3', 'v4', 'v5']);
  });

  it('`/v10` mirrors `/v10/effect`, not the unsuffixed root', () => {
    expect(Object.keys(v10Entry).sort()).toEqual(Object.keys(v10EffectEntry).sort());
    expect(v10Entry.Ledger).toBe(v10EffectEntry.Ledger);
    expect(v10Entry.Ledger).not.toBe(effectEntry.Ledger);
  });

  it('emits contract events, which ledger 10 can', () => {
    const keys = Object.keys(v10EffectEntry);
    for (const name of CONTRACT_EVENT_EXPORTS) {
      expect(keys).toContain(name);
    }
  });

  it('exposes every era-free module, so era-agnostic code compiles against any entry', () => {
    const keys = new Set(Object.keys(v10EffectEntry));
    for (const name of Object.keys(eraFreeSurface)) {
      expect(keys).toContain(name);
    }
  });
});

describe('the ledger 8 entry', () => {
  it('pins ledger 8 and its paired 0.16 runtime', () => {
    expect(v8EffectEntry.Ledger.era.ledger).toBe(8);
    expect(v8EffectEntry.Ledger.era.runtime).toBe('0.16');
    expect(v8EffectEntry.CompactRuntime.line).toBe('0.16');
  });

  it('holds a key at one operation version only', () => {
    // `'v3'` is v8's whole version space, so a ZKIR v3 key resolves to no version rather than it.
    expect(versionsOf(v8EffectEntry.Ledger)).toEqual(['v3']);
    expect(v8EffectEntry.Ledger.contractOperationVersionOf(V6_VERIFIER_KEY)?.version).toBe('v3');
    expect(v8EffectEntry.Ledger.contractOperationVersionOf(V7_VERIFIER_KEY)).toBeUndefined();
  });

  it('exposes every era-free module, so era-agnostic code compiles against either entry', () => {
    // #388's "identical public API wherever the era permits". These modules reach neither facade
    // at runtime — verified in the built output, not assumed — so withholding them made `/v8`
    // narrower than the era requires.
    const keys = new Set(Object.keys(v8EffectEntry));
    for (const name of Object.keys(eraFreeSurface)) {
      expect(keys).toContain(name);
    }
  });

  it('omits contract events, which ledger 8 cannot emit', () => {
    const keys = Object.keys(v8EffectEntry);
    for (const name of CONTRACT_EVENT_EXPORTS) {
      expect(keys).not.toContain(name);
    }
  });

  it('executes contracts, through its own era pair rather than the bound one', () => {
    // This entry used to omit `ContractExecutable` entirely: it was the one public module written
    // against the facades, so it resolved whichever era `current.ts` bound and would have handed
    // back ledger-9 objects from a path named v8. It is now `internal/executable.ts` applied to the
    // ledger 8 pair — so it is present, and it is a *different application* from the bound entry's.
    // Identity is the assertion that catches a regression to a re-export; a `toBeTypeOf('function')`
    // would pass on the very mistake this replaces.
    expect(v8EffectEntry.ContractExecutable.make).toBeTypeOf('function');
    expect(v8EffectEntry.ContractExecutable.make).not.toBe(effectEntry.ContractExecutable.make);
  });

  it('gives each era entry its own executable, pinned rather than following the build', () => {
    // `/v9` too: it re-exported `effect/ContractExecutable.js` and needed a build-time assertion to
    // notice when `current.ts` moved underneath it. Both entries now carry their era in the
    // application itself, so all three `make`s are distinct objects.
    const makes = [effectEntry, v9EffectEntry, v8EffectEntry].map((entry) => entry.ContractExecutable.make);
    expect(new Set(makes).size).toBe(3);
  });
});

describe('the ledger 10 binding', () => {
  // Reached directly rather than through an entry: era 10 has no facade yet, because
  // `makeConversions` needs both halves and no compact-runtime over onchain-runtime-v5 is
  // published (midnightntwrk/compact-js#60). The binding is finished and conformant regardless,
  // and these are the facts a reader would otherwise have to take the binding's word for.

  it('describes the ledger 10 era', () => {
    expect(V10.era.ledger).toBe(10);
    expect(V10.era.runtime).toBe('0.23');
    expect(V10.era.defaultCmaSignatureKind).toBe('schnorr');
    expect(V10.era.cmaSignatureKindsDescription).toBe('schnorr, ecdsa');
  });

  it('admits exactly the CMA schemes its own ledger signs and verifies', () => {
    // Re-verified against ledger 10 rather than copied from v9: each listed scheme round-trips
    // `signData` → `signatureVerifyingKey` on this era's own primitives, and an unlisted one is
    // rejected by the ledger itself, which is what the allowlist is a cache of.
    for (const kind of ['schnorr', 'ecdsa'] as const) {
      expect(V10.era.supportsCmaSignatureKind(kind)).toBe(true);
      const key = LedgerV10.sampleSigningKey(kind);
      expect(LedgerV10.signData(key, new Uint8Array([1, 2, 3])).tag).toBe(kind);
      expect(LedgerV10.signatureVerifyingKey(key).tag).toBe(kind);
    }
    expect(() => LedgerV10.sampleSigningKey('bls' as never)).toThrow();
  });

  it('binds the seam to the ledger 10 package', () => {
    expect(V10.ContractState).toBe(LedgerV10.ContractState);
    expect(V10.LedgerParameters).toBe(LedgerV10.LedgerParameters);
    expect(V10.CostModel).toBe(LedgerV10.CostModel);
  });

  it('takes an eleventh constructor argument for inner proofs, which ledger 9 does not', () => {
    // Why the CLI spreads the inner proofs in rather than passing them unconditionally: the two
    // constructors genuinely differ in arity, so an era 9 call must still be made with ten
    // arguments. Pinned here because a ledger that changed this signature would otherwise be
    // caught only by a chain rejection.
    expect(LedgerV10.ContractCallPrototype.length).toBe(11);
    expect(LedgerV9.ContractCallPrototype.length).toBe(10);
  });

  it('does not interoperate with the bound 0.22 runtime, which is why it pairs with a new line', () => {
    // The evidence behind `EraPairing`'s 10 entry, and the reason era 10 cannot simply reuse the
    // 0.22 binding: the two speak different `ContractState` headers, so `fromRuntimeContractState`
    // would fail on the first conversion rather than at some later semantic mismatch. Ledger 9
    // accepts the same bytes, so this is era 10's boundary and not a broken fixture.
    const runtimeBytes = new RuntimeV0_22ContractState().serialize();
    expect(() => LedgerV9.ContractState.deserialize(runtimeBytes)).not.toThrow();
    expect(() => LedgerV10.ContractState.deserialize(runtimeBytes)).toThrow(/contract-state\[v9\]/);
  });

  it('inserts at the v5 slot, the one a ledger 10 compactc emits into', () => {
    // compactc 0.38.0-rc.0 with `--feature-ledger-10` emits `verifier-key[v8]`, which is the `'v5'`
    // slot — so `'v4'` (ledger 9's slot, `verifier-key[v7]`) would reject every ledger 10 artifact
    // at `makeVersionedVerifierKey`.
    //
    // Asserted through the tag the ledger demands rather than against a compiled ledger 10 key,
    // because era 10 fixtures are not built yet (#62). The mapping is the half that was wrong, and
    // it is pinned here in both directions: `'v5'` wants v8, and a real v7 key is now refused.
    expect(V10.makeContractOperationVersion().version).toBe('v5');
    expect(() => new LedgerV10.ContractOperationVersionedVerifierKey('v5', new Uint8Array(8))).toThrow(
      /verifier-key\[v8\]/
    );
    expect(() => V10.makeVersionedVerifierKey(V7_VERIFIER_KEY)).toThrow(/verifier-key\[v8\]/);
  });

  it('enumerates every slot it can hold a key at, not only the one it inserts into', () => {
    // `contractOperationVersionOf` searches this list, and a removal that names a version the
    // contract does not hold fails the whole maintenance update on chain (#111) — so the list has
    // to be the era's real version space, not the subset currently reachable from a compiler.
    expect(versionsOf(V10)).toEqual(['v3', 'v4', 'v5']);
    expect(versionsOf(V10)).toContain(V10.makeContractOperationVersion().version);
    // The slot is genuinely new, not something v9 already had and the v9 binding declined to list.
    expect(() => new LedgerV9.ContractOperationVersionedVerifierKey('v5' as never, V7_VERIFIER_KEY)).toThrow(
      /unknown contract operation version/
    );
  });

  it('resolves a held key to the version holding it, across both older slots', () => {
    expect(V10.contractOperationVersionOf(V7_VERIFIER_KEY)?.version).toBe('v4');
    expect(V10.contractOperationVersionOf(V6_VERIFIER_KEY)?.version).toBe('v3');
    expect(V10.contractOperationVersionOf(new Uint8Array([0, 1, 2]))).toBeUndefined();
  });

  it('carries the tagged signing-key shape ledger 9 introduced', () => {
    // The tag is preserved rather than defaulted, so an ECDSA key is never signed as Schnorr.
    const value = 'ef'.repeat(32);
    expect(V10.makeSigningKey(SigningKey.make(value, 'ecdsa'))).toEqual({ tag: 'ecdsa', value });
  });
});

describe('transaction composition on the Ledger facade', () => {
  // One helper per era, not one generic helper over both. A generic body is checked against its
  // *constraint*, so a union constraint reintroduces the cross-era mixing the seam forbids and the
  // two calls below stop type-checking. A consumer composes against one era; so does this.
  const composeAndRoundTripV9 = () => {
    const ledger = v9EffectEntry.Ledger;
    const intent = ledger.Intent.new(TRANSACTION_TTL);
    const serialized = ledger.Transaction.fromParts(NETWORK_ID, undefined, undefined, intent).serialize();
    return { serialized, restored: ledger.Transaction.deserialize('signature', 'pre-proof', 'pre-binding', serialized) };
  };

  const composeAndRoundTripV8 = () => {
    const ledger = v8EffectEntry.Ledger;
    const intent = ledger.Intent.new(TRANSACTION_TTL);
    const serialized = ledger.Transaction.fromParts(NETWORK_ID, undefined, undefined, intent).serialize();
    return { serialized, restored: ledger.Transaction.deserialize('signature', 'pre-proof', 'pre-binding', serialized) };
  };

  it('composes and round-trips an unproven transaction from `/v9/effect` alone', () => {
    const { serialized, restored } = composeAndRoundTripV9();
    expect(restored.serialize()).toEqual(serialized);
  });

  it('composes and round-trips an unproven transaction from `/v8/effect` alone', () => {
    const { serialized, restored } = composeAndRoundTripV8();
    expect(restored.serialize()).toEqual(serialized);
  });

  it('drops an intent built on the other era *silently*, which is why both must come from one facade', () => {
    const foreign = LedgerV9.Transaction.fromParts(
      NETWORK_ID,
      undefined,
      undefined,
      LedgerV8.Intent.new(TRANSACTION_TTL) as never
    ).serialize();
    const empty = LedgerV9.Transaction.fromParts(NETWORK_ID, undefined, undefined, undefined).serialize();
    const own = composeAndRoundTripV9().serialized;

    expect(foreign).toEqual(empty);
    expect(own).not.toEqual(empty);
  });

  // Object identity, not presence: a same-shaped class from a second ledger copy passes a presence
  // check, and every cross-copy value then fails the runtime class check inside WASM.
  it.each([
    ['/v9/effect', v9EffectEntry.Ledger, LedgerV9],
    ['/v8/effect', v8EffectEntry.Ledger, LedgerV8]
  ])('binds %s to its own era\'s composition classes', (_entry, eraLedger, ledgerPackage) => {
    expect(eraLedger.Transaction).toBe(ledgerPackage.Transaction);
    expect(eraLedger.ZswapOffer).toBe(ledgerPackage.ZswapOffer);
    expect(eraLedger.ContractCall).toBe(ledgerPackage.ContractCall);
    expect(eraLedger.CostModel).toBe(ledgerPackage.CostModel);
  });

  it('takes the cost model from each era\'s ledger, not from its paired runtime', () => {
    // The positive identity above is the real guard; these rule out the specific confusion the
    // runtime seam invites, where both declarations are identical and neither is branded.
    expect(v9EffectEntry.Ledger.CostModel.initialCostModel()).toBeDefined();
    expect(v9EffectEntry.Ledger.CostModel).not.toBe(RuntimeV0_22CostModel);
    expect(v8EffectEntry.Ledger.CostModel).not.toBe(RuntimeV0_16CostModel);
  });
});

describe('era capability split', () => {
  it('keeps contract events out of the era-neutral surface', () => {
    // The surface a ledger 8 entry would compose. If an event module leaks in here, that entry
    // stops being buildable at all (its runtime line has no `LogEvent`) — the failure mode this
    // split exists to prevent.
    const keys = Object.keys(eraNeutralSurface);
    for (const name of CONTRACT_EVENT_EXPORTS) {
      expect(keys).not.toContain(name);
    }
  });

  it('exposes contract events on the ledger 9 entry', () => {
    const keys = Object.keys(v9EffectEntry);
    for (const name of CONTRACT_EVENT_EXPORTS) {
      expect(keys).toContain(name);
    }
  });

  it('composes the ledger 9 entry from the era-neutral surface plus the event surface', () => {
    // Guards the split from drifting apart: every era-neutral export must still be reachable from
    // the era entry, so splitting the barrel cannot silently drop a member from the public API.
    const entryKeys = new Set(Object.keys(v9EffectEntry));
    for (const name of Object.keys(eraNeutralSurface)) {
      expect(entryKeys).toContain(name);
    }
  });
});
