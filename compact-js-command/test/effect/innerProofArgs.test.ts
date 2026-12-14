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

import { ContractCallPrototype as LedgerV9CallPrototype } from '@midnightntwrk/ledger-v9';
import { ContractCallPrototype as LedgerV10CallPrototype } from '@midnightntwrk/ledger-v10';
import { describe, expect, it } from 'vitest';

import { innerProofArgs } from '../../src/effect/internal/circuitCommand.js';

/**
 * The trailing argument `circuitCommand` spreads into `ContractCallPrototype`. The whole point is
 * what it does *not* pass, so the assertions are about argument count as much as content.
 */
describe('innerProofArgs', () => {
  it('passes nothing when the call verified no proofs in-circuit', () => {
    // An era whose constructor takes ten parameters must still be called with ten. This is the
    // case every ledger 8 and ledger 9 call takes.
    expect(innerProofArgs([])).toEqual([]);
    expect(innerProofArgs([]).length).toBe(0);
  });

  it('passes the proofs as a single trailing argument when there are some', () => {
    const proofs = [new Uint8Array([1, 2]), new Uint8Array([3])];

    const args = innerProofArgs(proofs);

    expect(args.length).toBe(1);
    expect(args[0]).toBe(proofs);
  });

  it('does not filter empty entries, which carry instruction position', () => {
    // An `inner_proof` whose guard was false still contributes an entry, and the ledger matches
    // entries to instructions positionally — so dropping the empty one would shift every proof
    // after it onto the wrong instruction.
    const proofs = [new Uint8Array([1]), new Uint8Array(), new Uint8Array([3])];

    expect(innerProofArgs(proofs)[0]).toHaveLength(3);
  });

  it('is the shape each era actually accepts', () => {
    // Why the branch exists at all, pinned against the real constructors rather than described:
    // ledger 10 grew an eleventh parameter and the earlier eras did not.
    expect(LedgerV10CallPrototype.length).toBe(11);
    expect(LedgerV9CallPrototype.length).toBe(10);

    expect(10 + innerProofArgs([]).length).toBe(LedgerV9CallPrototype.length);
    expect(10 + innerProofArgs([new Uint8Array([1])]).length).toBe(LedgerV10CallPrototype.length);
  });
});
