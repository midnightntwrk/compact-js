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

import { describe, expect, it } from 'vitest';

import { ciRecords, pick, pickJob, RUN_FIELDS } from '../../evidence/collect.mjs';

describe('pickJob', () => {
  const job = (name: string, attempt: number, status = 'completed') => ({ name, run_attempt: attempt, status });

  it('takes the latest completed attempt of the named job', () => {
    const jobs = [job('Publish', 1), job('Tests', 1), job('Tests', 2), job('Tests', 3, 'in_progress')];
    expect(pickJob(jobs, 'Tests')).toEqual(job('Tests', 2));
  });

  it('returns undefined when the job never completed', () => {
    expect(pickJob([job('Tests', 1, 'queued')], 'Tests')).toBeUndefined();
  });
});

describe('pick', () => {
  it('keeps only the stable fields, so two collections of one run write the same file', () => {
    const run = { id: 1, head_sha: 'a', updated_at: '2026-12-04T10:00:00Z', repository: { stargazers_count: 3 } };
    expect(pick(run, RUN_FIELDS)).toEqual({ id: 1, head_sha: 'a' });
  });
});

describe('ciRecords', () => {
  const run = (attempt: number, startedAt: string) => ({
    id: 7,
    name: 'CD',
    path: '.github/workflows/cd.yaml',
    event: 'push',
    head_sha: 'a'.repeat(40),
    run_number: 3,
    created_at: '2026-12-03T09:25:31Z',
    html_url: 'https://example.invalid/runs/7',
    run_attempt: attempt,
    run_started_at: startedAt,
    status: 'in_progress',
    conclusion: null
  });
  const job = (name: string, attempt: number, extra = {}) => ({
    id: attempt * 100 + name.length,
    name,
    run_attempt: attempt,
    status: 'completed',
    conclusion: 'success',
    steps: [],
    ...extra
  });
  const tests = job('Build, Lint and Test / Build, Lint and Test', 1);
  const publish = job('Publish', 1);
  const artifact = (id: number, name: string) => ({
    id,
    name,
    size_in_bytes: 1,
    digest: 'sha256:x',
    created_at: 't',
    expires_at: 'u',
    expired: false
  });

  it('gives the same records after only the evidence job was re-run', () => {
    const first = ciRecords({
      run: run(1, '2026-12-03T09:25:31Z'),
      jobs: [tests, publish, job('Test evidence', 1, { conclusion: 'failure' })],
      artifacts: [
        artifact(1, 'Packages compact-js'),
        artifact(2, 'Coverage Report compact-js'),
        artifact(3, 'Test results compact-js')
      ]
    });
    const again = ciRecords({
      run: run(2, '2026-12-03T11:00:00Z'),
      jobs: [tests, publish, job('Test evidence', 1, { conclusion: 'failure' }), job('Test evidence', 2)],
      artifacts: [
        artifact(3, 'Test results compact-js'),
        artifact(1, 'Packages compact-js'),
        artifact(2, 'Coverage Report compact-js'),
        artifact(4, 'Test evidence 9.9.9')
      ]
    });
    expect(JSON.stringify(again)).toBe(JSON.stringify(first));
    expect(first.runJson).not.toHaveProperty('run_attempt');
    expect(first.jobsJson.map((j: { name: string; run_attempt: number }) => [j.name, j.run_attempt])).toEqual([
      ['Build, Lint and Test / Build, Lint and Test', 1],
      ['Publish', 1]
    ]);
  });
});
