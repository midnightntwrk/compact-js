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

import { createGitHub, waitForNpmVersion } from '../../evidence/http.mjs';

const response = (status: number, body: unknown = {}) => ({ status, json: async () => body });

describe('waitForNpmVersion', () => {
  const clock = () => {
    let now = 0;
    return { now: () => now, wait: async (ms: number) => void (now += ms) };
  };

  it('waits while npm answers 404, then returns the version', async () => {
    const answers = [response(404), response(404), response(200, { version: '1.0.0' })];
    const { now, wait } = clock();
    const result = await waitForNpmVersion('@midnightntwrk/compact-js', '1.0.0', {
      fetch: async () => answers.shift(),
      now,
      wait
    });
    expect(result).toEqual({ listed: true, document: { version: '1.0.0' }, attempts: 3, waitedSeconds: 60 });
  });

  it('gives up after the wait and says so, rather than throwing or passing', async () => {
    const { now, wait } = clock();
    const result = await waitForNpmVersion('@midnightntwrk/compact-js', '1.0.0', {
      fetch: async () => response(404),
      waitMinutes: 30,
      now,
      wait
    });
    // The last check is made at the 30-minute mark itself.
    expect(result).toEqual({ listed: false, attempts: 61, waitedSeconds: 1800 });
  });

  it('fails on any other answer', async () => {
    await expect(waitForNpmVersion('x', '1.0.0', { fetch: async () => response(500) })).rejects.toThrow(
      'npm registry answered 500 for x@1.0.0'
    );
  });
});

describe('createGitHub', () => {
  const token = 'test-token-value';

  it('hands the token to curl on stdin, never on the command line', () => {
    const calls: { args: string[]; input: string }[] = [];
    const gh = createGitHub({
      token,
      spawn: (_command: string, args: string[], options: { input: string }) => {
        calls.push({ args, input: options.input });
        return { status: 0, stdout: Buffer.from('{"ok":true}'), stderr: Buffer.from('') };
      }
    });
    expect(gh.json('/repos/o/r')).toEqual({ ok: true });
    expect(calls[0].args.join(' ')).not.toContain(token);
    expect(calls[0].args).toContain('@-');
    expect(calls[0].input).toContain(`Authorization: Bearer ${token}`);
  });

  it('refuses to send the token anywhere but the API host', () => {
    const gh = createGitHub({ token, spawn: () => ({ status: 0, stdout: Buffer.from(''), stderr: Buffer.from('') }) });
    expect(() => gh.get('https://registry.npmjs.org/x')).toThrow(
      'refusing to send the GitHub token to registry.npmjs.org'
    );
  });

  it('requires a token', () => {
    expect(() => createGitHub({ token: '' })).toThrow(/token is required/);
  });

  it('refuses a list longer than one page instead of cutting it short', () => {
    const gh = createGitHub({
      token,
      spawn: () => ({ status: 0, stdout: Buffer.from('{"total_count":101,"jobs":[]}'), stderr: Buffer.from('') })
    });
    expect(() => gh.list('/repos/o/r/actions/runs/1/jobs', 'jobs')).toThrow(/more than one page/);
  });
});

describe('createGitHub getOptional', () => {
  const answering = (body: string, status: string) =>
    createGitHub({
      token: 't',
      spawn: () => ({ status: 0, stdout: Buffer.from(`${body}\n${status}`), stderr: Buffer.from('') })
    });

  it('returns the body on 200 and undefined on 404', () => {
    expect(answering('hello', '200').getOptional('/repos/o/r/contents/x')).toBe('hello');
    expect(answering('{"message":"Not Found"}', '404').getOptional('/repos/o/r/contents/x')).toBeUndefined();
  });

  it('fails on any other answer, rather than reading it as absent', () => {
    expect(() => answering('{"message":"Bad credentials"}', '401').getOptional('/repos/o/r/contents/x')).toThrow(
      'GET /repos/o/r/contents/x answered 401'
    );
  });
});
