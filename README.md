# envcheck

A Claude Code **skill** that keeps a project's environment config honest: it scans the code for every variable it reads and compares that to `.env.example`, flagging anything **undocumented** or **stale**.

```
$ envcheck
3 env var(s) used in code; 3 documented in .env.example.

Undocumented (used in code, missing from the example):
  - DB_URL

Possibly stale (documented but not used):
  - OLD_VAR
```

## Install

```
/plugin marketplace add velutinous/claude-plugins
/plugin install envcheck@velutinous
```

The first line adds [one marketplace](https://github.com/velutinous/claude-plugins) that holds all of my Claude Code plugins; you only need it once.

Then ask Claude to "check the env vars", or run `/envcheck:envcheck`.

## What it finds

It detects environment-variable reads across languages:

- **JS/TS:** `process.env.X`, `process.env["X"]`, `import.meta.env.X`, `Deno.env.get("X")`
- **Python:** `os.environ["X"]`, `os.environ.get("X")`, `os.getenv("X")`
- **Go:** `os.Getenv("X")`, `os.LookupEnv("X")`
- **Shell:** `$X`, `${X}` (common shell built-ins excluded)

…then compares that set to `.env.example` (or `.sample` / `.template` / `.dist`) and reports:

- **Undocumented** — used in code but missing from the example (the ones that bite new contributors).
- **Stale** — documented but no longer referenced.

## Generate or update the example

```
npx -y github:velutinous/envcheck --generate     # print a .env.example skeleton for every used var
npx -y github:velutinous/envcheck --write        # append the missing vars to .env.example
```

It reads source and the example file only — never a real `.env` for values, and it never writes a secret into the example.

## The `/envcheck:envcheck` command and CLI

```
/envcheck:envcheck               # audit and report
/envcheck:envcheck --generate
```

A plugin's command carries the plugin's name as a prefix; typing `/envcheck` finds it in the menu.

From a shell, with nothing to install:

```
npx -y github:velutinous/envcheck --root path/to/project --json
```

The CLI's exit code is 1 when any variable is undocumented, so it works as a CI check.

## What it is not

Not a secrets scanner (see `secretsentry` for that) and not a loader — it doesn't read, validate, or inject real values. It audits *documentation coverage* of your config surface. Variables read only in Dockerfiles, CI YAML, or infrastructure may show as "stale"; confirm before removing.

## Development

```
node --test
```

Zero runtime dependencies. The scanner, dotenv parser, and comparison (`lib/`) are pure and fully unit-tested (19 tests).

## License

MIT
