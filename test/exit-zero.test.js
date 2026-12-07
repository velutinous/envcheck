import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "scripts", "envcheck.mjs");
const run = (args, cwd) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8", cwd });

// Code reads a variable that .env.example does not document.
function undocumentedProject() {
  const dir = mkdtempSync(path.join(tmpdir(), "envcheck-exit-"));
  writeFileSync(path.join(dir, "app.js"), "const url = process.env.DATABASE_URL;\n");
  writeFileSync(path.join(dir, ".env.example"), "PORT=3000\n");
  return dir;
}

test("an undocumented variable exits 1, for scripts and CI", () => {
  const r = run([], undocumentedProject());
  assert.equal(r.status, 1);
  assert.match(r.stdout, /DATABASE_URL/);
});

test("--exit-zero reports the same variable and exits 0, for the slash command", () => {
  const r = run(["--exit-zero"], undocumentedProject());
  assert.equal(r.status, 0);
  assert.match(r.stdout, /DATABASE_URL/);
});

test("--exit-zero works together with --json", () => {
  const r = run(["--json", "--exit-zero"], undocumentedProject());
  assert.equal(r.status, 0);
  assert.deepEqual(JSON.parse(r.stdout).missing.map((m) => m.name ?? m), ["DATABASE_URL"]);
});
