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

// The counter contract configured with a private state of `null` — the shape `deploy` writes to
// `--output-ps` as JSON `null` and `circuit` then has to read back (#30).

import { CompiledContract, type Contract, ContractExecutable } from '@midnightntwrk/compact-js/effect';

import { Contract as C_ } from '../../../../compact-js/test/contract/managed/counter/contract/index.js';

type PrivateState = null | string;

type CounterContract = C_<PrivateState>;
const CounterContract = C_;

// The witness is the only vantage point from which the value the circuit was *handed* is visible,
// so it records the answer in the private state the run writes back: `null` only if it received
// `null`, and a marker naming what it got otherwise.
const witnesses: Contract.Contract.Witnesses<CounterContract> = {
  private_increment: ({ privateState }) => [
    privateState === null ? null : `received ${typeof privateState}`,
    []
  ]
};

const createInitialPrivateState: () => PrivateState = () => null;

export default {
  contractExecutable: CompiledContract.make<CounterContract>('CounterContract', CounterContract).pipe(
    CompiledContract.withWitnesses(witnesses),
    CompiledContract.withCompiledFileAssets('../../../../compact-js/test/contract/managed/counter'),
    ContractExecutable.make
  ),
  createInitialPrivateState,
  config: {
    keys: {
      coinPublic: 'd2dc8d175c0ef7d1f7e5b7f32bd9da5fcd4c60fa1b651f1d312986269c2d3c79'
    },
    network: 'undeployed'
  }
};
