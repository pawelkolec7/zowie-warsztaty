# zp

Custom Zowie Functions for the Zowie customer-service automation platform.
Functions are authored locally in TypeScript with the `@zowieteam/functions` SDK,
tested locally, and pushed to the platform with the `zowie` CLI.

## Everyday commands

```bash
zowie functions create <name>   # scaffold a new function
zowie functions test            # run all function tests (also: npm test; -w to watch)
zowie functions run <name>      # execute a function locally (--mock <scenario>)
zowie functions validate        # check the files against push requirements
zowie functions push -m "..."   # push local functions to the platform's Stage
zowie functions pull            # download the platform's stage functions
zowie functions status          # compare local state with the platform
```

Run `zowie docs` for the full SDK and CLI reference, and
`zowie functions --help` for the complete command list.

## Project layout

```
functions/<name>/
  index.ts     # the function: defineFunction(name, description, schema, handler)
  schema.ts    # typed contract: defineFunctionSchema({ inputs, results })
  test.ts      # tests: defineFunctionTests(({ test }) => ...)
  scenarios/   # mock scenarios for `zowie functions run --mock`
types/         # platform types, refreshed by `zowie platform pull`
```

Functions run inside the platform's sandboxed runtime, not as Node scripts:
handlers are synchronous and reach the outside world only through the injected
context services (`http`, `ai`, `interaction`, `versionValue`). `AGENTS.md`
covers the full mental model — it is written for AI coding agents but is just as
useful for people.
