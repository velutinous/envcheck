---
name: envcheck
description: Use when adding environment variables, writing or updating a .env.example, or checking that a project's config is documented. Scans the code for every env var it reads and compares that to .env.example, flagging undocumented and stale ones.
allowed-tools:
  - Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/envcheck.mjs" --json *)
  - Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/envcheck.mjs" --generate *)
---

# envcheck

Keep a project's environment configuration honest: every variable the code reads
should be documented in `.env.example`, and nothing stale should linger.

## Steps

1. **Scan and compare.** Run the helper over the project:

   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/envcheck.mjs" --json
   ```

   It reports `used` (vars referenced in code — `process.env.X`, `os.getenv`,
   `import.meta.env`, `os.Getenv`, shell `$VAR`), `documented` (from
   `.env.example`/`.sample`/`.template`), `missing` (used but undocumented — the
   important ones), and `unused` (documented but not referenced — possibly stale).

2. **Act on the findings:**
   - **Missing:** add each to `.env.example` with a short comment on what it's for
     and a safe placeholder value. Never put a real secret in `.env.example` — use
     a blank or an obvious placeholder.
   - **Unused:** check whether it's genuinely dead (then remove it) or read somewhere
     the scan can't see (a Dockerfile, CI config, infra) before touching it.

3. **Generate from scratch** when there's no example file yet:

   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/envcheck.mjs" --generate
   ```

   prints a `.env.example` skeleton of every used variable. Review it, add comments
   and placeholder values, and save it.

4. **Show the user** the diff you propose for `.env.example`. The `--write` flag can
   append missing vars automatically, but prefer writing them yourself with good
   comments. Never commit a real `.env` and never put real secrets in the example.

## Notes

- The scan reads source files and the example file only; it never reads a real `.env`
  for values.
- Vars read only in Dockerfiles, CI YAML, or infrastructure may show as "unused" —
  confirm before removing.
