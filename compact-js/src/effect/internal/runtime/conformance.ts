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
 * Compile-time conformance for **every** compact-runtime binding.
 *
 * @remarks
 * Two things are checked per binding, plus one negative check that carries real policy:
 *
 * 1. **Core presence** — `typeof M extends RuntimeBinding`.
 * 2. **Relationships** — `RuntimeBindingViolations<typeof M>` is `never`.
 * 3. **Capability** — whether the line satisfies {@link CallTreeRuntimeBinding}. For 0.16 this is
 *    asserted *false*. That is the gate keeping contract events and cross-contract calls off the
 *    ledger 8 era, so it is stated here as an invariant rather than left implicit: if a future
 *    edit made 0.16 appear to satisfy the capability, this file fails the build.
 *
 * `import type` only: this module is erased entirely, so listing a second runtime line here costs
 * no bundle size and cannot instantiate a second copy of the WASM.
 *
 * @internal
 */
import { type LogEvent as ContractLogEvent } from '../../ContractLog.js';
import { type CallTreeRuntimeBinding, type RuntimeBinding, type RuntimeBindingViolations } from './binding.js';
import { type PartitionInputs } from './execution.js';
import type * as V0_16 from './v0_16.js';
import type * as V1_0_23 from './v1_0_23.js';
import type * as V2_0_23 from './v2_0_23.js';

// Routed through a constrained generic because a bare `A extends B ? true : never` conditional
// resolves silently and never fails a build.
type Extends<A, B> = [A] extends [B] ? true : false;
type Assert<_T extends true> = void;

// `never` is the only inhabitant of `never`, so a binding with violations instantiates this with a
// union of message literals and fails the build quoting the relationship that broke.
type AssertNoViolations<_V extends never> = void;

// --- compact-runtime 0.16 (ledger 8 era; bound by the `/v8` entry) ------------------------------
type _V0_16Conforms = Assert<Extends<typeof V0_16, RuntimeBinding>>;
type _V0_16NoViolations = AssertNoViolations<RuntimeBindingViolations<typeof V0_16>>;
// Asserted FALSE deliberately — see the capability note above. Do not "fix" this to `true`.
type _V0_16HasNoCallTree = Assert<Extends<Extends<typeof V0_16, CallTreeRuntimeBinding>, false>>;

// --- compact-runtime-v1 0.23 (ledger 9 era; bound by `current.ts`) ------------------------------
type _V1_0_23Conforms = Assert<Extends<typeof V1_0_23, RuntimeBinding>>;
type _V1_0_23NoViolations = AssertNoViolations<RuntimeBindingViolations<typeof V1_0_23>>;
type _V1_0_23HasCallTree = Assert<Extends<typeof V1_0_23, CallTreeRuntimeBinding>>;

// --- compact-runtime-v2 0.23 (ledger 10 era; bound by the `/v10` entry) -------------------------
type _V2_0_23Conforms = Assert<Extends<typeof V2_0_23, RuntimeBinding>>;
type _V2_0_23NoViolations = AssertNoViolations<RuntimeBindingViolations<typeof V2_0_23>>;
type _V2_0_23HasCallTree = Assert<Extends<typeof V2_0_23, CallTreeRuntimeBinding>>;

// `ContractLog` decodes events era-free, against the structural minimum it reads rather than
// against a line's own `LogEvent` — which is what stops an era-pinned entry's decoder from
// following `current.ts`. This is what keeps that minimum honest: every line that *can* emit events
// must still satisfy it, so a line whose `LogEvent` gains a required field, renames `eventType`, or
// changes the `EncodedStateValue` arms fails here rather than silently decoding to degraded events
// at run time. Only the call-tree lines are checked, because a line with no events has no
// `LogEvent` to compare (0.16's is `never`, which satisfies anything).
type _V1_0_23LogEventDecodable = Assert<Extends<V1_0_23.LogEvent, ContractLogEvent>>;
type _V2_0_23LogEventDecodable = Assert<Extends<V2_0_23.LogEvent, ContractLogEvent>>;

// `ContractCallPublic` exposes each call's pre-execution `state`, `block`, `effects` and
// `comIndices` so a consumer can redo the transcript partition in another ledger era
// (midnight-sdk#400). Those members are
// *derived* from the trace entry's query context rather than declared, and a derivation that misses
// resolves to `never` — which is assignable to everything, so the member would compile clean at
// every call site and simply be unusable. Checked for every line, bound or not: this is the only
// thing that turns that silent collapse into a build failure.
type _V0_16QueryContextHasPartitionInputs = Assert<Extends<V0_16.QueryContext, PartitionInputs>>;
type _V1_0_23QueryContextHasPartitionInputs = Assert<Extends<V1_0_23.QueryContext, PartitionInputs>>;
type _V2_0_23QueryContextHasPartitionInputs = Assert<Extends<V2_0_23.QueryContext, PartitionInputs>>;

// Which lines report the proofs a circuit verified in-circuit. `CallProofDataView.innerProofs` is
// optional, so `keyof` on the era-neutral view says nothing — the capability lives on the *vendor*
// `CallProofData`, and that is what is asserted. `-v1` is asserted FALSE: it has no `inner_proof`
// instruction, so `ContractCallPrivate.innerProofs` is empty there by construction rather than by
// accident, and a line that gained the member without the executable forwarding it would fail here.
// 0.16 is absent from this pair because it has no `CallProofData` at all.
type _V1_0_23HasNoInnerProofs = Assert<
  Extends<'innerProofs' extends keyof V1_0_23.CallProofData ? true : false, false>
>;
type _V2_0_23HasInnerProofs = Assert<Extends<'innerProofs' extends keyof V2_0_23.CallProofData ? true : false, true>>;

// Asserted FALSE deliberately: the ledger seam owns `CostModel`. Both packages declare one, the
// declarations are identical and neither is branded, so listing it here too would put two
// interchangeable `CostModel`s on one entry. Do not "fix" this to `true`.
type _V0_16HasNoCostModel = Assert<Extends<'CostModel' extends keyof typeof V0_16 ? true : false, false>>;
type _V1_0_23HasNoCostModel = Assert<Extends<'CostModel' extends keyof typeof V1_0_23 ? true : false, false>>;
type _V2_0_23HasNoCostModel = Assert<Extends<'CostModel' extends keyof typeof V2_0_23 ? true : false, false>>;
