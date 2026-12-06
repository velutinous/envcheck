import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDotenv, renderExample } from "../lib/dotenv.js";

test("parses KEY=VALUE lines, skips comments and blanks", () => {
  const { names, values } = parseDotenv("# comment\nA=1\n\nB=hello\n");
  assert.deepEqual(names, ["A", "B"]);
  assert.equal(values.A, "1");
  assert.equal(values.B, "hello");
});

test("handles export prefix and quoted values", () => {
  const { names, values } = parseDotenv(`export TOKEN="abc"\nNAME='bob'`);
  assert.deepEqual(names, ["TOKEN", "NAME"]);
  assert.equal(values.TOKEN, "abc");
  assert.equal(values.NAME, "bob");
});

test("strips a trailing inline comment on unquoted values", () => {
  const { values } = parseDotenv("PORT=3000 # the port");
  assert.equal(values.PORT, "3000");
});

test("renderExample lists names, blank values by default", () => {
  assert.equal(renderExample(["A", "B"], { header: false }), "A=\nB=\n");
});

test("renderExample keeps provided default values", () => {
  assert.equal(renderExample(["PORT"], { header: false, values: { PORT: "3000" } }), "PORT=3000\n");
});

test("renderExample includes a header by default", () => {
  assert.match(renderExample(["A"]), /# Environment variables/);
});

test("empty input is safe", () => {
  assert.deepEqual(parseDotenv("").names, []);
  assert.equal(renderExample([], { header: false }), "");
});
