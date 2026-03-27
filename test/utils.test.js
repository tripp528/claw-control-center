import test from "node:test";
import assert from "node:assert/strict";
import { parseTsv, splitLines, textIncludesAny } from "../src/utils.js";

test("splitLines trims empty trailing newline", () => {
  assert.deepEqual(splitLines("a\nb\n"), ["a", "b"]);
});

test("parseTsv maps keys to columns", () => {
  assert.deepEqual(parseTsv("1\t2\n", ["left", "right"]), [{ left: "1", right: "2" }]);
});

test("textIncludesAny detects agent keywords", () => {
  assert.equal(textIncludesAny("node /bin/codex", ["codex", "claude"]), true);
  assert.equal(textIncludesAny("python server.py", ["codex", "claude"]), false);
});
