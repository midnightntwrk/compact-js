// Reads the JUnit XML that vitest and `scripts/tstyche-junit-reporter.mjs` write.
//
// A small, strict reader rather than a dependency: the files come from two known writers, and
// anything it does not understand — an unclosed element, a stray closing tag, a document with
// no <testsuites>/<testsuite> root — is an error, never a partial result.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const decode = (text) =>
  text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-z]+);/g, (match, entity) => {
    if (entity.startsWith('#x')) return String.fromCodePoint(parseInt(entity.slice(2), 16));
    if (entity.startsWith('#')) return String.fromCodePoint(parseInt(entity.slice(1), 10));
    if (entity in ENTITIES) return ENTITIES[entity];
    throw new Error(`unknown XML entity ${match}`);
  });

const parseAttributes = (source) => {
  const attributes = {};
  for (const [, name, value] of source.matchAll(/([^\s=]+)\s*=\s*"([^"]*)"/g)) {
    attributes[name] = decode(value);
  }
  return attributes;
};

const TAG =
  /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[^\s=>/]+\s*=\s*"[^"]*")*)\s*(\/?)>/g;

/**
 * Parses a JUnit document into its test cases.
 *
 * @param {string} xml
 * @returns {{ suite: string, name: string, status: 'passed' | 'failed' | 'error' | 'skipped' }[]}
 */
export const parseJunit = (xml) => {
  const stack = [];
  const cases = [];
  let current;
  let sawRoot = false;
  let index = 0;
  for (const match of xml.matchAll(TAG)) {
    const between = xml.slice(index, match.index);
    index = match.index + match[0].length;
    // `>` is legal in character data; a bare `<` is not.
    if (between.includes('<')) {
      throw new Error(`malformed XML near offset ${match.index}`);
    }
    const [, closing, name, attributeSource, selfClosing] = match;
    if (name === undefined) continue; // comment, CDATA, declaration
    if (closing) {
      const open = stack.pop();
      if (open?.name !== name) throw new Error(`unexpected </${name}>`);
      if (name === 'testcase') {
        cases.push(current);
        current = undefined;
      }
      continue;
    }
    const attributes = parseAttributes(attributeSource ?? '');
    if (stack.length === 0) {
      if (name !== 'testsuites' && name !== 'testsuite') throw new Error(`unexpected root <${name}>`);
      sawRoot = true;
    }
    if (name === 'testcase') {
      if (current) throw new Error('nested <testcase>');
      current = { suite: attributes.classname ?? '', name: attributes.name ?? '', status: 'passed' };
      if (selfClosing) {
        cases.push(current);
        current = undefined;
      }
    } else if (current && (name === 'failure' || name === 'error' || name === 'skipped')) {
      // An error outranks a failure, and either outranks a skip.
      const rank = { passed: 0, skipped: 1, failed: 2, error: 3 };
      const status = name === 'failure' ? 'failed' : name;
      if (rank[status] > rank[current.status]) current.status = status;
    }
    if (!selfClosing) stack.push({ name });
  }
  if (xml.slice(index).includes('<')) throw new Error('malformed XML at the end of the document');
  if (stack.length > 0) throw new Error(`unclosed <${stack.at(-1).name}>`);
  if (!sawRoot) throw new Error('no <testsuites> or <testsuite> element');
  return cases;
};

/** @param {{ status: string }[]} cases */
export const countCases = (cases) => {
  const counts = { total: cases.length, passed: 0, failed: 0, error: 0, skipped: 0 };
  for (const c of cases) counts[c.status]++;
  return counts;
};
