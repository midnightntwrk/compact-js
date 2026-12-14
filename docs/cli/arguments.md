# Contract arguments

Compact constructors and circuits take arguments, and the commands forward whatever follows the
positional arguments straight to them.

Compact types map onto TypeScript equivalents, as described in the [Compact language
reference][lang-ref]. The commands reflect over the `index.d.ts` file `compactc` generated to
determine each parameter's TypeScript type, then parse your argument according to that type before
handing it to the runtime. So the spelling below is TypeScript's, not Compact's.

[lang-ref]: https://github.com/midnightntwrk/compactc/blob/main/doc/lang-ref.mdx#representations-in-typescript

## Numbers

Compact's integer types map to `bigint`, so they carry the `n` suffix:

```
... 100n ...
```

## Strings

Command-line arguments are already strings, so pass them as they are. A string containing
whitespace needs quoting, as any shell argument would:

- `... AString ...`
- `... "A longer string" ...`

Inside a tuple or object the enclosing quotes are already used, so use single quotes:

- `... "[100n, 'AString']" ...`
- `... "[100n, 'A longer string']" ...`
- `... "{a: 100n, b: 'AString'}" ...`

## Tuples and objects

Tuples and object literals — Compact structs — are written by enclosing them in quotes:

- `... "[100n, 200n, true]" ...`
- `... "{a: 100n, b: 200n, c: false}" ...`

Nesting works in any combination:

- `... "[100n, [200n, 300n], true]" ...`
- `... "{a: 100n, b: {bx: true, by: false}, c: false}" ...`
- `... "[100n, {a: 200n, b: false}, true]" ...`
- `... "{a: 100n, b: [true, false], c: false}" ...`

## Worked example

Given a Compact circuit:

```compact
export circuit decrement(amount: Uint<16>): [] { ... }
```

the call is:

```bash
<binName> circuit --input state.bin --input-ps ps.json <address> decrement 5n
```
