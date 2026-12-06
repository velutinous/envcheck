import { test } from "node:test";
import assert from "node:assert/strict";
import { compareEnv } from "../lib/compare.js";

test("finds missing (used but undocumented) and unused (documented but unused)", () => {
  const r = compareEnv(new Set(["A", "B", "C"]), ["A", "B", "D"]);
  assert.deepEqual(r.missing, ["C"]);
  assert.deepEqual(r.unused, ["D"]);
  assert.equal(r.ok, false);
});

test("ok is true when everything used is documented", () => {
  const r = compareEnv(new Set(["A", "B"]), ["A", "B", "C"]);
  assert.deepEqual(r.missing, []);
  assert.equal(r.ok, true);
});

test("results are sorted and deduplicated", () => {
  const r = compareEnv(new Set(["B", "A"]), ["A", "A", "B"]);
  assert.deepEqual(r.used, ["A", "B"]);
  assert.deepEqual(r.documented, ["A", "B"]);
});

test("no documentation means everything used is missing", () => {
  const r = compareEnv(new Set(["X", "Y"]), []);
  assert.deepEqual(r.missing, ["X", "Y"]);
});
