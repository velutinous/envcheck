#!/usr/bin/env node
// envcheck — find the environment variables a codebase uses, and check them
// against .env.example.
//
//   envcheck                 scan and compare against .env.example (exit 1 if any undocumented)
//   envcheck --generate      print a .env.example skeleton for all used vars
//   envcheck --write         create/update .env.example with the missing vars
//   envcheck --root DIR  --json
//
// It reads source and .env.example only; with --write it appends to .env.example.

import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, appendFileSync } from "node:fs";
import path from "node:path";
import { findEnvVars, langForPath } from "../lib/scan.js";
import { parseDotenv, renderExample } from "../lib/dotenv.js";
import { compareEnv } from "../lib/compare.js";

// --exit-zero: print the same report but always exit 0. The slash command
// passes it, because Claude Code throws away the output of a command that
// exits non-zero, and a report of problems is exactly what Claude should see.
const EXIT_ZERO = process.argv.includes("--exit-zero");
if (EXIT_ZERO) {
  process.argv = process.argv.filter((arg) => arg !== "--exit-zero");
  // Keep the whole report, error messages included, on stdout.
  process.stderr.write = process.stdout.write.bind(process.stdout);
}
const exit = (code) => process.exit(EXIT_ZERO ? 0 : code);

const SKIP = new Set([
  "node_modules", ".git", ".hg", ".svn", "dist", "build", "out", "coverage",
  ".next", ".nuxt", "vendor", "__pycache__", ".venv", "venv", ".cache",
]);
const EXAMPLE_NAMES = [".env.example", ".env.sample", ".env.template", ".env.dist"];

function walk(root) {
  const files = [];
  const stack = [root];
  while (stack.length) {
    const dir = stack.pop();
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (e.name.startsWith(".") && e.name !== ".env") continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!SKIP.has(e.name)) stack.push(full);
      } else if (e.isFile() && langForPath(e.name)) {
        files.push(full);
      }
    }
  }
  return files;
}

function usage() {
  process.stdout.write(
    [
      "envcheck — audit the environment variables a project uses",
      "",
      "Usage:",
      "  envcheck                scan code, compare to .env.example (exit 1 if any undocumented)",
      "  envcheck --generate     print a .env.example skeleton for every used variable",
      "  envcheck --write        append the missing variables to .env.example",
      "  envcheck --root DIR  --json",
      "  envcheck --exit-zero    report undocumented variables but always exit 0",
      "",
    ].join("\n"),
  );
}

const argv = process.argv.slice(2);
if (argv.includes("-h") || argv.includes("--help")) {
  usage();
  exit(0);
}
const rootIdx = argv.indexOf("--root");
const root = rootIdx !== -1 ? argv[rootIdx + 1] : process.cwd();
const json = argv.includes("--json");

// Collect used vars across the tree.
const used = new Set();
for (const file of walk(root)) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  for (const name of findEnvVars(text, langForPath(file))) used.add(name);
}

// Find and parse an example file.
let examplePath = null;
for (const name of EXAMPLE_NAMES) {
  const p = path.join(root, name);
  if (existsSync(p)) {
    examplePath = p;
    break;
  }
}
const documented = examplePath ? parseDotenv(readFileSync(examplePath, "utf8")).names : [];
const result = compareEnv(used, documented);

if (argv.includes("--generate")) {
  process.stdout.write(renderExample(result.used));
  exit(0);
}

if (argv.includes("--write")) {
  const target = examplePath || path.join(root, ".env.example");
  if (result.missing.length === 0 && examplePath) {
    process.stdout.write(`${path.basename(target)} already documents every used variable.\n`);
    exit(0);
  }
  if (!examplePath) {
    writeFileSync(target, renderExample(result.used));
    process.stdout.write(`Wrote ${path.basename(target)} with ${result.used.length} variable(s).\n`);
  } else {
    appendFileSync(target, "\n# Added by envcheck\n" + result.missing.map((n) => `${n}=`).join("\n") + "\n");
    process.stdout.write(`Appended ${result.missing.length} missing variable(s) to ${path.basename(target)}.\n`);
  }
  exit(0);
}

if (json) {
  process.stdout.write(JSON.stringify({ exampleFile: examplePath ? path.basename(examplePath) : null, ...result }, null, 2) + "\n");
  exit(result.missing.length ? 1 : 0);
}

// Human report.
process.stdout.write(`${result.used.length} env var(s) used in code; ${result.documented.length} documented in ${examplePath ? path.basename(examplePath) : "(no example file)"}.\n`);
if (result.missing.length) {
  process.stdout.write(`\nUndocumented (used in code, missing from the example):\n`);
  for (const n of result.missing) process.stdout.write(`  - ${n}\n`);
}
if (result.unused.length) {
  process.stdout.write(`\nPossibly stale (documented but not used):\n`);
  for (const n of result.unused) process.stdout.write(`  - ${n}\n`);
}
if (!result.missing.length && !result.unused.length) process.stdout.write(`\nAll env vars are documented. ✓\n`);
exit(result.missing.length ? 1 : 0);
