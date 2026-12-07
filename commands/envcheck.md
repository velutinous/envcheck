---
description: Audit env vars — compare what the code uses against .env.example
argument-hint: "[--generate | --write]"
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/envcheck.mjs" *)
---

Audit the project's environment variables.

!`node "${CLAUDE_PLUGIN_ROOT}/scripts/envcheck.mjs" --exit-zero $ARGUMENTS`

Review the output. For each **undocumented** variable, propose adding it to
`.env.example` with a comment and a placeholder value (never a real secret). For
each **stale** one, confirm it isn't read in a Dockerfile, CI, or infra before
suggesting removal. Show the user the proposed `.env.example` diff.
