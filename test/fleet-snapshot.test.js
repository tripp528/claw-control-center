import test from "node:test";
import assert from "node:assert/strict";
import { parseEtime } from "../src/utils.js";
import { parseResourceUsage, computeIdleMs, computeContextPct } from "../src/skills/fleet-snapshot.js";
import { classifyRole } from "../src/skills/thresholds.js";

// parseEtime

test("parseEtime parses MM:SS", () => {
  assert.equal(parseEtime("45:12"), (45 * 60 + 12) * 1000);
});

test("parseEtime parses HH:MM:SS", () => {
  assert.equal(parseEtime("02:15:30"), (2 * 3600 + 15 * 60 + 30) * 1000);
});

test("parseEtime parses D-HH:MM:SS", () => {
  assert.equal(parseEtime("9-11:56:04"), (9 * 86400 + 11 * 3600 + 56 * 60 + 4) * 1000);
});

test("parseEtime returns null for empty input", () => {
  assert.equal(parseEtime(""), null);
  assert.equal(parseEtime(null), null);
  assert.equal(parseEtime(undefined), null);
});

// parseResourceUsage

test("parseResourceUsage parses ps output", () => {
  const output = "  1234  12.3   4.5\n  5678   0.0   1.2\n";
  const map = parseResourceUsage(output);
  assert.deepEqual(map.get(1234), { cpu: 12.3, mem: 4.5 });
  assert.deepEqual(map.get(5678), { cpu: 0.0, mem: 1.2 });
});

test("parseResourceUsage returns empty map for empty output", () => {
  assert.equal(parseResourceUsage("").size, 0);
});

test("parseResourceUsage skips malformed lines", () => {
  const map = parseResourceUsage("not a valid line\n  1234  1.0  2.0\n");
  assert.equal(map.size, 1);
  assert.deepEqual(map.get(1234), { cpu: 1.0, mem: 2.0 });
});

// computeIdleMs

test("computeIdleMs uses lastActivityAt for tmux sessions", () => {
  const now = Date.now();
  const fiveMinAgo = new Date(now - 5 * 60 * 1000).toISOString();
  const idle = computeIdleMs({ lastActivityAt: fiveMinAgo }, now);
  assert.ok(idle >= 4.9 * 60 * 1000 && idle <= 5.1 * 60 * 1000);
});

test("computeIdleMs uses updatedAt when no lastActivityAt", () => {
  const now = Date.now();
  const tenMinAgo = new Date(now - 10 * 60 * 1000).toISOString();
  const idle = computeIdleMs({ updatedAt: tenMinAgo }, now);
  assert.ok(idle >= 9.9 * 60 * 1000 && idle <= 10.1 * 60 * 1000);
});

test("computeIdleMs returns null when no timestamps", () => {
  assert.equal(computeIdleMs({}), null);
});

test("computeIdleMs prefers lastActivityAt over updatedAt", () => {
  const now = Date.now();
  const recent = new Date(now - 1000).toISOString();
  const old = new Date(now - 60000).toISOString();
  const idle = computeIdleMs({ lastActivityAt: recent, updatedAt: old }, now);
  assert.ok(idle < 5000);
});

// computeContextPct

test("computeContextPct calculates percentage", () => {
  assert.equal(computeContextPct({ inputTokens: 80000, outputTokens: 20000, contextTokens: 200000 }), 50);
});

test("computeContextPct returns null when contextTokens missing", () => {
  assert.equal(computeContextPct({ inputTokens: 100, outputTokens: 50 }), null);
});

test("computeContextPct returns null when no usage", () => {
  assert.equal(computeContextPct({ contextTokens: 200000 }), null);
});

// classifyRole

test("classifyRole identifies managers", () => {
  assert.equal(classifyRole("claude-cc-orchestrator"), "manager");
  assert.equal(classifyRole("claude-cc-enforcer"), "manager");
  assert.equal(classifyRole("cc-foreman"), "manager");
});

test("classifyRole identifies workers", () => {
  assert.equal(classifyRole("codex-cc-impl-infra"), "worker");
  assert.equal(classifyRole("codex-cc-review"), "worker");
  assert.equal(classifyRole("cc-worker-ui"), "worker");
});

test("classifyRole returns unclassified for unknown names", () => {
  assert.equal(classifyRole("misc-session"), "unclassified");
  assert.equal(classifyRole(""), "unclassified");
  assert.equal(classifyRole(null), "unclassified");
});
