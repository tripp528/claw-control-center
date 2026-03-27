import test from "node:test";
import assert from "node:assert/strict";
import { classifyFile, parseGitLog, classifyChanges, computeRatio } from "../src/skills/output-audit.js";

// classifyFile

test("classifyFile identifies JavaScript as code", () => {
  assert.equal(classifyFile("src/server.js"), "code");
});

test("classifyFile identifies TypeScript as code", () => {
  assert.equal(classifyFile("src/config.ts"), "code");
});

test("classifyFile identifies JSON as code", () => {
  assert.equal(classifyFile("package.json"), "code");
});

test("classifyFile identifies test files as test", () => {
  assert.equal(classifyFile("test/utils.test.js"), "test");
  assert.equal(classifyFile("test/foo.spec.ts"), "test");
});

test("classifyFile identifies markdown as doc", () => {
  assert.equal(classifyFile("README.md"), "doc");
  assert.equal(classifyFile("ENFORCEMENT.md"), "doc");
});

test("classifyFile returns other for unknown extensions", () => {
  assert.equal(classifyFile("Dockerfile"), "other");
  assert.equal(classifyFile("deploy/service.service"), "other");
});

// parseGitLog

test("parseGitLog parses formatted git output", () => {
  const output = "abc123|1711500000|Fix the bug\ndef456|1711500100|Add feature\n";
  const result = parseGitLog(output);
  assert.equal(result.length, 2);
  assert.equal(result[0].hash, "abc123");
  assert.equal(result[0].epoch, 1711500000);
  assert.equal(result[0].subject, "Fix the bug");
});

test("parseGitLog handles empty output", () => {
  assert.deepEqual(parseGitLog(""), []);
});

test("parseGitLog skips malformed lines", () => {
  const result = parseGitLog("good|123|ok\nbad line\n");
  assert.equal(result.length, 1);
});

// classifyChanges

test("classifyChanges counts file types", () => {
  const files = ["src/server.js", "test/foo.test.js", "README.md", "src/config.js", "Dockerfile"];
  const counts = classifyChanges(files);
  assert.equal(counts.code, 2);
  assert.equal(counts.test, 1);
  assert.equal(counts.doc, 1);
  assert.equal(counts.other, 1);
});

test("classifyChanges handles empty array", () => {
  const counts = classifyChanges([]);
  assert.equal(counts.code, 0);
  assert.equal(counts.test, 0);
  assert.equal(counts.doc, 0);
  assert.equal(counts.other, 0);
});

// computeRatio

test("computeRatio returns shipping percentage", () => {
  assert.equal(computeRatio({ code: 3, test: 1, doc: 1, other: 0 }), 80);
});

test("computeRatio returns 0 for all docs", () => {
  assert.equal(computeRatio({ code: 0, test: 0, doc: 5, other: 0 }), 0);
});

test("computeRatio returns 100 for all code", () => {
  assert.equal(computeRatio({ code: 3, test: 2, doc: 0, other: 0 }), 100);
});

test("computeRatio returns null for no changes", () => {
  assert.equal(computeRatio({ code: 0, test: 0, doc: 0, other: 0 }), null);
});

test("computeRatio ignores other category", () => {
  assert.equal(computeRatio({ code: 1, test: 0, doc: 1, other: 10 }), 50);
});
