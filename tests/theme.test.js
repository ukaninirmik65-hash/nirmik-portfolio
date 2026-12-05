import test from "node:test";
import assert from "node:assert/strict";
import { normalizeTheme, resolveTheme } from "../src/utils/theme.js";

test("system theme follows OS while explicit choices take precedence", () => {
  assert.equal(resolveTheme("system", true), "dark");
  assert.equal(resolveTheme("system", false), "light");
  assert.equal(resolveTheme("dark", false), "dark");
  assert.equal(resolveTheme("light", true), "light");
  for (const value of [null, undefined, "invalid", "<script>"]) assert.equal(normalizeTheme(value), "dark");
});
