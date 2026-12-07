#!/usr/bin/env node
// Packs a summarized evidence directory into test-evidence-v<version>.tar.gz (the name
// midnight-js uses): the whole directory, with SHA256SUMS of every file in it. The page attached
// next to it, test-evidence-v<version>.md, is written by `summarize.mjs --page`, because it names
// the bundle's digests and who built it, which the bundle itself cannot hold.
//
// Refuses to pack when any file — archives expanded — looks like it holds a credential.
//
// What is reproducible, and what is not:
//   - The tar stream is written here, not by the system's tar, so nothing in it depends on the
//     machine: ustar headers, entries sorted by path, every file mode 0644 and every directory
//     0755 (a bundle holds no executable; a file's own mode is never used), owner and group 0
//     with no names, mtime 0. Its sha256, the "content sha256", is the identity of a bundle: the
//     same run gives the same content sha256 wherever it is built.
//   - The .tar.gz around it is compressed with Node's zlib (level 9, no name or time in the gzip
//     header). zlib does not promise the same compressed bytes across its versions, so the
//     .tar.gz is byte-identical only when built with the same Node.js build; CI pins it in
//     .nvmrc. The page shows both digests: the .tar.gz one to check a download, the content one
//     to compare builds.
//
// Usage: node scripts/evidence/pack.mjs --dir <evidence dir> --out <dir>

import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';

import { assetBase } from './summarize.mjs';
import { scanDirectory } from './tokens.mjs';

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

export const FILE_MODE = 0o644;
export const DIR_MODE = 0o755;

const octal = (value, width) => `${value.toString(8).padStart(width - 1, '0')}\0`;

/** One 512-byte ustar header. */
const header = (name, size, type) => {
  const block = Buffer.alloc(512);
  let prefix = '';
  let base = name;
  if (Buffer.byteLength(name) > 100) {
    // ustar splits a long path at a slash: up to 155 bytes of prefix, up to 100 of name.
    const cut = name.lastIndexOf('/', Math.min(name.length - 1, 155));
    if (cut <= 0 || Buffer.byteLength(name.slice(cut + 1)) > 100)
      throw new Error(`path too long for a bundle: ${name}`);
    prefix = name.slice(0, cut);
    base = name.slice(cut + 1);
  }
  block.write(base, 0, 100, 'utf8');
  block.write(octal(type === '5' ? DIR_MODE : FILE_MODE, 8), 100, 'ascii');
  block.write(octal(0, 8), 108, 'ascii'); // uid
  block.write(octal(0, 8), 116, 'ascii'); // gid
  block.write(octal(size, 12), 124, 'ascii');
  block.write(octal(0, 12), 136, 'ascii'); // mtime
  block.write('        ', 148, 'ascii'); // checksum, counted as spaces
  block.write(type, 156, 'ascii');
  block.write('ustar\0', 257, 'ascii');
  block.write('00', 263, 'ascii');
  block.write(prefix, 345, 155, 'utf8');
  let sum = 0;
  for (const byte of block) sum += byte;
  block.write(`${sum.toString(8).padStart(6, '0')}\0 `, 148, 'ascii');
  return block;
};

/**
 * A tar stream of `dir` that depends only on the names and bytes of its files.
 * @returns {Buffer}
 */
export const tarDirectory = (dir) => {
  const entries = readdirSync(dir, { recursive: true, withFileTypes: true })
    .map((entry) => {
      const relative = path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/');
      if (entry.isDirectory()) return { name: `${relative}/`, type: '5' };
      if (entry.isFile()) return { name: relative, type: '0' };
      throw new Error(`a bundle holds only files and directories, not ${relative}`);
    })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const blocks = [];
  for (const entry of entries) {
    if (entry.type === '5') {
      blocks.push(header(entry.name, 0, '5'));
      continue;
    }
    const bytes = readFileSync(path.join(dir, entry.name));
    blocks.push(header(entry.name, bytes.length, '0'), bytes);
    if (bytes.length % 512) blocks.push(Buffer.alloc(512 - (bytes.length % 512)));
  }
  blocks.push(Buffer.alloc(1024)); // end of archive
  return Buffer.concat(blocks);
};

export const pack = ({ dir, out }) => {
  const manifest = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  if (!existsSync(path.join(dir, 'SUMMARY.md'))) throw new Error(`${dir} has no SUMMARY.md: run summarize.mjs first`);

  const leaks = scanDirectory(dir);
  if (leaks.length > 0) throw new Error(`refusing to pack: ${leaks.join('; ')}`);

  const files = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .filter((file) => file !== 'SHA256SUMS')
    .sort();
  writeFileSync(
    path.join(dir, 'SHA256SUMS'),
    files.map((file) => `${sha256(readFileSync(path.join(dir, file)))}  ${file}`).join('\n') + '\n'
  );

  const tar = tarDirectory(dir);
  mkdirSync(out, { recursive: true });
  const bundle = `${assetBase(manifest)}.tar.gz`;
  const compressed = gzipSync(tar, { level: 9 });
  writeFileSync(path.join(out, bundle), compressed);

  return {
    bundle: path.join(out, bundle),
    sha256: sha256(compressed),
    contentSha256: sha256(tar),
    files: files.length + 1
  };
};

const main = () => {
  const { values } = parseArgs({ options: { dir: { type: 'string' }, out: { type: 'string' } } });
  if (!values.dir || !values.out) throw new Error('usage: pack.mjs --dir <evidence dir> --out <dir>');
  const result = pack({ dir: values.dir, out: values.out });
  console.log(
    `${result.bundle} (${result.files} files) sha256 ${result.sha256} content-sha256 ${result.contentSha256}`
  );
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`::error::pack: ${error.message}`);
    process.exitCode = 1;
  }
}
