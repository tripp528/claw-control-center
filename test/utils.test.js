import test from "node:test";
import assert from "node:assert/strict";
import { parseOpenClawSessionRegistry } from "../src/openclaw.js";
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

test("parseOpenClawSessionRegistry extracts the control-center fields", () => {
  const raw = JSON.stringify({
    "agent:main:main": {
      sessionId: "abc",
      status: "running",
      updatedAt: 123,
      model: "gpt-5.4",
      spawnDepth: 2,
      runtimeMs: 456,
      inputTokens: 12,
      outputTokens: 34,
      sessionFile: "/tmp/abc.jsonl"
    }
  });

  assert.deepEqual(parseOpenClawSessionRegistry(raw), [
    {
      sessionKey: "agent:main:main",
      sessionId: "abc",
      status: "running",
      updatedAt: 123,
      model: "gpt-5.4",
      spawnDepth: 2,
      runtimeMs: 456,
      inputTokens: 12,
      outputTokens: 34,
      sessionFile: "/tmp/abc.jsonl",
      startedAt: null,
      endedAt: null
    }
  ]);
});
