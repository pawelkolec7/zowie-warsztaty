# {{projectName}} — Zowie Functions project

This project defines custom **Zowie Functions**: small TypeScript functions that run on
the Zowie customer-service automation platform. They are authored locally with the
`@zowieteam/functions` SDK, tested locally, and pushed to the platform with the `zowie` CLI.

This file is guidance for AI coding agents. It covers the stable mental model. For exact,
version-accurate API signatures, the runtime context, and command flags, **run
`zowie docs`** (and `zowie <command> --help`) — see "Live reference" below. Do not rely
on memorized signatures.

## A Zowie Function is not a normal Node script

A function runs inside the platform's sandboxed runtime, not as a standalone Node app.
This changes how you write the handler:

- **Do not use `fetch`, `node:*` modules, `process`, timers, or arbitrary npm packages**
  inside a function. Reach the outside world only through the injected `context`
  services: `http`, `ai`, `interaction`, and `versionValue`.
- **Handlers are synchronous.** `async`/`await` is not supported in the platform
  runtime; every SDK call (`http.get`, `ai.completions.generate`, …) returns its result
  directly. A handler that returns a Promise is rejected.
- **Functions cannot share code.** Imports are restricted to the SDK set — a function
  cannot import from another function or from a shared module. Keep helpers inside the
  function's own file, before or after the `export default` statement; they survive
  push/pull round-trips.
- **Inputs and outputs are validated against a Zod schema.** The handler receives typed
  `inputs` and must return one of the schema's declared results: its `status` plus the
  fields that result's `outputs` declare.
- **Schema fields may carry UI metadata.** `.describe("...")` sets a per-field
  description shown to builders in the platform UI, and `.meta({ title: "..." })` sets
  the field's display label (defaulting to the field name). The platform reads these
  from the schema source, so keep them as plain string literals.
- **Every function declares its outcomes as `results`.** The schema's `results` is a
  non-empty array of `{ status, title?, description?, outputs }` — one entry per outcome
  the handler can produce, each with its own `outputs` fields; those four are the only
  properties a result may declare. The handler must return
  the `status` of exactly one declared result plus that result's outputs. The platform
  matches the returned `status` to decide which workflow path continues after the
  function: the SDK throws on a malformed `results` array when the schema loads, and
  `zowie functions validate` / `zowie functions push` reject the function. `status` is
  the stable value workflows wire against — rename a result's `title` freely, rename its
  `status` only while the function is not used in any workflow (a renamed status
  silently unwires configured paths).
- **Use the `z` re-exported from `@zowieteam/functions`.** Never add a separate `zod`
  dependency — it must be the SDK's copy. Only `schema.ts` may import `z`; inside
  `index.ts` narrow untyped data (e.g. HTTP response bodies) with plain type guards.
- Keep handlers deterministic and side-effect-free apart from the provided services.

## Project layout

```
functions/
  <functionName>/
    index.ts       # defineFunction(name, description, schema, handler)
    schema.ts      # defineFunctionSchema({ inputs, results })
    test.ts        # defineFunctionTests(({ test }) => ...)
    scenarios/     # JSON mock fixtures for `zowie functions run --mock`
types/
  global.d.ts      # platform-generated types (do not edit by hand)
.zowie/            # project + credential config (managed by the CLI)
```

## Authoring workflow

1. `zowie functions create <name>` — scaffold a new function.
2. Edit `schema.ts` to declare `inputs` and the `results` array — one result per
   outcome, each with its own `outputs` — then implement the handler in `index.ts`.
3. `zowie functions validate <name>` — check the file structure locally (`push` runs
   the same checks; this gives the feedback without contacting the platform).
4. `zowie functions test <name>` — run the function's tests (omit the name to run all).
5. `zowie functions run <name>` — run it locally with real or mocked inputs.
6. `zowie functions push` — upload to the platform once it works.

## Conventions when editing this project

The generated `package.json` lints and type-checks the `functions/` directory. Follow:

- TypeScript strict mode; never use `any` — find the correct type.
- Arrow functions only; no `function` declarations or class components.
- Functional iteration only (`.map`, `.filter`, `.reduce`, …); never `for`/`while`.
- Default export for the function/schema/tests modules (as the scaffolded files do).
- Use `import type` for type-only imports.
- Descriptive iterator names — never single-character ones.

## Live reference (version-accurate)

The SDK and CLI evolve. Instead of trusting details memorized here, pull them from the
installed package:

- `zowie docs` — full SDK API (`defineFunction`, `defineFunctionSchema`,
  `defineFunctionTests`, `testFunction`), the runtime context surface
  (`http` / `ai` / `interaction` / `versionValue`), and the testing mock shape.
- `zowie <command> --help` — exact flags and arguments for any command.
- `zowie --help` — the full command list.
