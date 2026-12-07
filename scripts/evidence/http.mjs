// HTTP for the evidence scripts.
//
// GitHub calls go through curl, as midnight-js's evidence action does: job logs hold colour
// codes, which `gh api` refuses to print. The token is handed to curl on stdin (`-H @-`), so it
// never appears in a process listing, and it is only ever sent to the GitHub API host — curl
// does not forward it when an artifact or log download redirects to blob storage.
//
// npm is read with plain HTTPS and no credentials.

import { spawnSync } from 'node:child_process';
import { setTimeout as sleepFor } from 'node:timers/promises';
import { URL } from 'node:url';

const MAX_BUFFER = 512 * 1024 * 1024;

/**
 * @param {{ token: string, apiUrl?: string, spawn?: typeof spawnSync }} options
 */
export const createGitHub = ({ token, apiUrl = 'https://api.github.com', spawn = spawnSync }) => {
  if (!token) throw new Error('a GitHub token is required (GH_TOKEN): job logs and artifacts need one');
  const api = new URL(apiUrl);

  const curl = (pathOrUrl, accept, extra) => {
    const url = new URL(pathOrUrl, api);
    if (url.host !== api.host) throw new Error(`refusing to send the GitHub token to ${url.host}`);
    const headers = [
      `Authorization: Bearer ${token}`,
      `Accept: ${accept}`,
      'X-GitHub-Api-Version: 2022-11-28',
      'User-Agent: compact-js-evidence'
    ];
    const args = [
      '--silent',
      '--show-error',
      '--location',
      '--retry',
      '3',
      '--max-time',
      '600',
      '-H',
      '@-',
      ...extra,
      url.href
    ];
    const result = spawn('curl', args, { input: `${headers.join('\n')}\n`, maxBuffer: MAX_BUFFER });
    if (result.error) throw result.error;
    return { url, result };
  };

  /** @returns {Buffer} the response body, or the file was written to `output` */
  const get = (pathOrUrl, { accept = 'application/vnd.github+json', output } = {}) => {
    const { url, result } = curl(pathOrUrl, accept, ['--fail', ...(output ? ['--output', output] : [])]);
    if (result.status !== 0) {
      throw new Error(`GET ${url.pathname} failed (curl exit ${result.status}): ${String(result.stderr).trim()}`);
    }
    return result.stdout;
  };

  /** The body as text, or undefined when the API answers 404; any other failure is an error. */
  const getOptional = (pathOrUrl, { accept = 'application/vnd.github+json' } = {}) => {
    const { url, result } = curl(pathOrUrl, accept, ['--write-out', '\n%{http_code}']);
    if (result.status !== 0) {
      throw new Error(`GET ${url.pathname} failed (curl exit ${result.status}): ${String(result.stderr).trim()}`);
    }
    const text = result.stdout.toString('utf8');
    const cut = text.lastIndexOf('\n');
    const status = text.slice(cut + 1);
    if (status === '404') return undefined;
    if (status !== '200') throw new Error(`GET ${url.pathname} answered ${status}`);
    return text.slice(0, cut);
  };

  const json = (path) => JSON.parse(get(path).toString('utf8'));

  /** One page of up to 100 items; a longer list is an error rather than silently cut short. */
  const list = (path, key) => {
    const page = json(`${path}${path.includes('?') ? '&' : '?'}per_page=100`);
    if (page.total_count > page[key].length) {
      throw new Error(`${path}: ${page.total_count} ${key}, more than one page — not supported`);
    }
    return page[key];
  };

  return { get, getOptional, json, list };
};

const sleep = (ms) => sleepFor(ms);

/**
 * Reads `name@version` from the npm registry, waiting while it is not listed yet: a version
 * reaches the registry minutes after the publish step (up to 9 minutes has been seen).
 *
 * @returns {Promise<{ listed: boolean, document?: object, attempts: number, waitedSeconds: number }>}
 */
export const waitForNpmVersion = async (
  name,
  version,
  { fetch = globalThis.fetch, waitMinutes = 30, intervalSeconds = 30, wait = sleep, now = Date.now } = {}
) => {
  const url = `https://registry.npmjs.org/${name.replace('/', '%2f')}/${version}`;
  const start = now();
  const deadline = start + waitMinutes * 60_000;
  for (let attempts = 1; ; attempts++) {
    const response = await fetch(url, { headers: { accept: 'application/json' } });
    if (response.status === 200) {
      const document = await response.json();
      return { listed: true, document, attempts, waitedSeconds: Math.round((now() - start) / 1000) };
    }
    if (response.status !== 404) throw new Error(`npm registry answered ${response.status} for ${name}@${version}`);
    if (now() + intervalSeconds * 1000 > deadline) {
      return { listed: false, attempts, waitedSeconds: Math.round((now() - start) / 1000) };
    }
    await wait(intervalSeconds * 1000);
  }
};

/** The npm attestations (provenance + publish) for `name@version`, or undefined when there are none. */
export const fetchNpmAttestations = async (name, version, { fetch = globalThis.fetch } = {}) => {
  const url = `https://registry.npmjs.org/-/npm/v1/attestations/${name.replace('/', '%2f')}@${version}`;
  const response = await fetch(url, { headers: { accept: 'application/json' } });
  if (response.status === 404) return undefined;
  if (response.status !== 200) throw new Error(`npm attestations answered ${response.status} for ${name}@${version}`);
  return response.json();
};
