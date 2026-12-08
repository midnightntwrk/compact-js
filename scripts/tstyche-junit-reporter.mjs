// A TSTyche reporter that writes a JUnit XML file, so the type tests leave a machine-readable
// record like the vitest suites do. TSTyche ships only the `dot`, `list` and `summary`
// reporters; this one is registered next to them in `compact-js/tstyche.json`, so the console
// output stays as it is.
//
// It counts what TSTyche's own summary line counts: one `<testcase>` per `test()`/`it()`,
// never per assertion. Passed, failed, skipped, todo and fixme tests map to a plain testcase,
// `<failure>`, and `<skipped>` (todo and fixme carry their status in the message). A test, file
// or project that TSTyche could not run at all is written as an `<error>`, so the file never
// reads as clean when the run was not.
//
// Output: `<root>/reports/report/test-report-types.xml`, next to the vitest reports. `<root>`
// is the directory TSTyche runs in (`compact-js/`).

import { mkdirSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import path from 'node:path';

export const OUTPUT_FILE = 'reports/report/test-report-types.xml';

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    // Characters XML 1.0 does not allow, e.g. ANSI escape codes in a diagnostic.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

const seconds = (ms) => (ms / 1000).toFixed(3);

/** `describe > describe > test`, the form vitest's junit reporter uses for `name`. */
export const testName = (test) => {
  const names = [];
  for (let node = test; node && node.brand !== undefined; node = node.parent) {
    names.unshift(node.name);
  }
  return names.join(' > ');
};

const diagnosticText = (diagnostics) =>
  (diagnostics ?? []).map((diagnostic) => [diagnostic.text].flat().join(' ')).join('\n');

/**
 * @param {{ name: string, properties: Record<string, string>, cases: {
 *   name: string, status: 'passed' | 'failed' | 'skipped' | 'todo' | 'fixme' | 'error',
 *   time: number, message?: string }[] }[]} suites
 * @param {Date} timestamp
 */
export const renderJunit = (suites, timestamp = new Date()) => {
  const count = (cases, ...statuses) => cases.filter((c) => statuses.includes(c.status)).length;
  const totals = (cases) => ({
    tests: cases.length,
    failures: count(cases, 'failed'),
    errors: count(cases, 'error'),
    skipped: count(cases, 'skipped', 'todo', 'fixme'),
    time: cases.reduce((sum, c) => sum + c.time, 0)
  });
  const attributes = (t) =>
    `tests="${t.tests}" failures="${t.failures}" errors="${t.errors}" skipped="${t.skipped}" time="${seconds(t.time)}"`;

  const all = totals(suites.flatMap((suite) => suite.cases));
  const lines = ['<?xml version="1.0" encoding="UTF-8" ?>', `<testsuites name="tstyche" ${attributes(all)}>`];
  for (const suite of suites) {
    lines.push(
      `    <testsuite name="${escapeXml(suite.name)}" timestamp="${timestamp.toISOString()}" hostname="${escapeXml(hostname())}" ${attributes(totals(suite.cases))}>`
    );
    const properties = Object.entries(suite.properties);
    if (properties.length > 0) {
      lines.push('        <properties>');
      for (const [name, value] of properties) {
        lines.push(`            <property name="${escapeXml(name)}" value="${escapeXml(value)}"/>`);
      }
      lines.push('        </properties>');
    }
    for (const c of suite.cases) {
      const open = `        <testcase classname="${escapeXml(suite.name)}" name="${escapeXml(c.name)}" time="${seconds(c.time)}"`;
      const message = escapeXml(c.message ?? '');
      switch (c.status) {
        case 'passed':
          lines.push(`${open}>`, '        </testcase>');
          break;
        case 'failed':
          lines.push(
            `${open}>`,
            `            <failure message="${message}" type="TypeTestFailure"/>`,
            '        </testcase>'
          );
          break;
        case 'error':
          lines.push(
            `${open}>`,
            `            <error message="${message}" type="TypeTestError"/>`,
            '        </testcase>'
          );
          break;
        default:
          lines.push(`${open}>`, `            <skipped message="${c.status}"/>`, '        </testcase>');
      }
    }
    lines.push('    </testsuite>');
  }
  lines.push('</testsuites>', '');
  return lines.join('\n');
};

export default class JunitReporter {
  #root;
  #multipleTargets;
  #suites = [];
  #suite;
  #compilerVersion;
  #started = 0;

  constructor(resolvedConfig) {
    this.#root = path.resolve(resolvedConfig?.rootPath ?? '.');
    this.#multipleTargets = (resolvedConfig?.target?.length ?? 0) > 1;
  }

  #currentSuite(fallbackName) {
    if (!this.#suite) {
      this.#suite = { name: fallbackName, properties: {}, cases: [] };
      this.#suites.push(this.#suite);
    }
    return this.#suite;
  }

  #record(status, payload, message) {
    const suite = this.#currentSuite('tstyche');
    suite.cases.push({
      name: testName(payload.result.test),
      status,
      time: this.#started ? Date.now() - this.#started : 0,
      message
    });
    this.#started = 0;
  }

  #recordError(event, payload) {
    const suite = this.#currentSuite('tstyche');
    suite.cases.push({ name: `(${event})`, status: 'error', time: 0, message: diagnosticText(payload.diagnostics) });
  }

  on([event, payload]) {
    switch (event) {
      case 'project:uses':
        this.#compilerVersion = payload.compilerVersion;
        break;
      case 'file:start': {
        const file = path.relative(this.#root, payload.result.file.path).split(path.sep).join('/');
        const name = this.#multipleTargets ? `${file} (TypeScript ${this.#compilerVersion})` : file;
        this.#suite = {
          name,
          properties: this.#compilerVersion ? { typescript: this.#compilerVersion } : {},
          cases: []
        };
        this.#suites.push(this.#suite);
        break;
      }
      case 'file:end':
        this.#suite = undefined;
        break;
      case 'test:start':
        this.#started = Date.now();
        break;
      case 'test:pass':
        this.#record('passed', payload);
        break;
      case 'test:fail':
        this.#record('failed', payload, 'type assertion failed');
        break;
      case 'test:error':
        this.#record('error', payload, diagnosticText(payload.diagnostics));
        break;
      case 'test:skip':
        this.#record('skipped', payload);
        break;
      case 'test:todo':
        this.#record('todo', payload);
        break;
      case 'test:fixme':
        this.#record('fixme', payload);
        break;
      case 'file:error':
      case 'collect:error':
      case 'directive:error':
      case 'project:error':
      case 'store:error':
        this.#recordError(event, payload);
        break;
      case 'run:end': {
        const output = path.join(this.#root, OUTPUT_FILE);
        mkdirSync(path.dirname(output), { recursive: true });
        writeFileSync(output, renderJunit(this.#suites));
        break;
      }
    }
  }
}
