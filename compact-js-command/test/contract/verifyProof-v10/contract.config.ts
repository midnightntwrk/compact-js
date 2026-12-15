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

// A ledger 10 contract whose one circuit verifies an inner proof, supplied by its witness from the
// bundle the fixture was compiled against.

import { readFileSync } from 'node:fs';

import { CompiledContract, type Contract, ContractExecutable } from '@midnightntwrk/compact-js/v10/effect';

import { Contract as C_ } from '../../../../compact-js/test/contract/managed-v10/verifyProof/contract/index.js';

type PrivateState = Record<string, never>;

type VerifyProofContract = C_<PrivateState>;
const VerifyProofContract = C_;

const bundle = JSON.parse(
  readFileSync(new URL('../../../../compact-js/test/contract/inner-proofs/simple_constraint.json', import.meta.url), 'utf8')
) as { readonly proof: string };
const innerProof = Uint8Array.from(Buffer.from(bundle.proof, 'base64'));

const witnesses: Contract.Contract.Witnesses<VerifyProofContract> = {
  innerProof: ({ privateState }) => [privateState, innerProof]
};

export default {
  contractExecutable: CompiledContract.make<VerifyProofContract>('VerifyProofContract', VerifyProofContract).pipe(
    CompiledContract.withWitnesses(witnesses),
    CompiledContract.withCompiledFileAssets('../../../../compact-js/test/contract/managed-v10/verifyProof'),
    ContractExecutable.make
  ),
  createInitialPrivateState: (): PrivateState => ({}),
  config: {
    keys: {
      coinPublic: 'd2dc8d175c0ef7d1f7e5b7f32bd9da5fcd4c60fa1b651f1d312986269c2d3c79'
    },
    network: 'undeployed'
  }
};
