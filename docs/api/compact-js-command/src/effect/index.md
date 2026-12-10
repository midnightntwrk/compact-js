[**@midnightntwrk/compact-js-sources**](../../../index.md)

***

[@midnightntwrk/compact-js-sources](../../../modules.md) / compact-js-command/src/effect

# compact-js-command/src/effect

## commands

### circuitCommand

```ts
const circuitCommand: Command<"circuit", 
  | Path
  | FileSystem
  | ConfigCompiler, 
  | ConfigError
| ConfigError, object & object & object>;
```

Defined in: [compact-js-command/src/effect/index.ts:56](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/index.ts#L56)

The `circuit` command: executes a circuit and writes an `Intent` describing the call.

***

### maintainCommand

```ts
const maintainCommand: Command<"maintain", 
  | Path
  | FileSystem
  | ConfigCompiler, 
  | ConfigError
  | ConfigError, {
  subcommand: Option<object & object & object | object & object & object>;
}>;
```

Defined in: [compact-js-command/src/effect/index.ts:74](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/index.ts#L74)

The `maintain` command and its `contract` and `circuit` subcommands, which write signed maintenance updates.

## Other

### deployCommand

```ts
const deployCommand: Command<"deploy", 
  | Path
  | FileSystem
  | ConfigCompiler, 
  | ConfigError
| ConfigError, object & object & object>;
```

Defined in: [compact-js-command/src/effect/index.ts:38](https://github.com/midnightntwrk/compact-js/blob/main/compact-js-command/src/effect/index.ts#L38)
