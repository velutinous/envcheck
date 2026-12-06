import { test } from "node:test";
import assert from "node:assert/strict";
import { findEnvVars, langForPath } from "../lib/scan.js";

const set = (text, lang) => [...findEnvVars(text, lang)].sort();

test("langForPath maps extensions", () => {
  assert.equal(langForPath("a.ts"), "js");
  assert.equal(langForPath("a.py"), "py");
  assert.equal(langForPath("a.go"), "go");
  assert.equal(langForPath("a.sh"), "shell");
  assert.equal(langForPath("a.md"), null);
});

test("JS: process.env dot and bracket, import.meta.env, Deno", () => {
  const text = `
    const a = process.env.API_KEY;
    const b = process.env["DB_URL"];
    const c = import.meta.env.VITE_TITLE;
    const d = Deno.env.get("PORT");
  `;
  assert.deepEqual(set(text, "js"), ["API_KEY", "DB_URL", "PORT", "VITE_TITLE"]);
});

test("Python: os.environ[], .get(), os.getenv()", () => {
  const text = `token = os.environ["TOKEN"]\nhost = os.environ.get("HOST")\np = os.getenv("PORT")`;
  assert.deepEqual(set(text, "py"), ["HOST", "PORT", "TOKEN"]);
});

test("Go: os.Getenv and os.LookupEnv", () => {
  const text = `v := os.Getenv("DATABASE_URL")\nx, ok := os.LookupEnv("DEBUG")`;
  assert.deepEqual(set(text, "go"), ["DATABASE_URL", "DEBUG"]);
});

test("Shell: $VAR and ${VAR}, excluding builtins", () => {
  const text = `echo $MY_TOKEN\necho \${DB_HOST}\necho $HOME\necho $PATH`;
  const vars = set(text, "shell");
  assert.ok(vars.includes("MY_TOKEN"));
  assert.ok(vars.includes("DB_HOST"));
  assert.ok(!vars.includes("HOME"));
  assert.ok(!vars.includes("PATH"));
});

test("deduplicates repeated references", () => {
  const text = `process.env.X; process.env.X; process.env["X"]`;
  assert.deepEqual(set(text, "js"), ["X"]);
});

test("ignores non-env dotted access", () => {
  assert.deepEqual(set("const a = config.env.thing;", "js"), []);
});

test("empty / unknown input yields empty set", () => {
  assert.equal(findEnvVars("", "js").size, 0);
  assert.equal(findEnvVars("process.env.X", "unknown").size, 0);
});
