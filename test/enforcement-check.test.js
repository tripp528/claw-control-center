import test from "node:test";
import assert from "node:assert/strict";
import { classifyRoles, checkRatio, checkDuplication } from "../src/skills/enforcement-check.js";

const makeSession = (name, overrides = {}) => ({
  id: `tmux:${name}`,
  name,
  kind: "claude",
  status: "active",
  cwd: "/home/tripp/projects/claw-control-center",
  idleMs: 0,
  role: undefined,
  ...overrides
});

// classifyRoles

test("classifyRoles separates managers and workers", () => {
  const sessions = [
    makeSession("claude-cc-orchestrator", { role: "manager" }),
    makeSession("codex-cc-impl-infra", { role: "worker" }),
    makeSession("codex-cc-review", { role: "worker" }),
    makeSession("misc-session", { role: "unclassified" })
  ];
  const result = classifyRoles(sessions);
  assert.equal(result.managers.length, 1);
  assert.equal(result.workers.length, 2);
  assert.equal(result.unclassified.length, 1);
});

test("classifyRoles falls back to name classification when role missing", () => {
  const sessions = [
    makeSession("claude-cc-foreman"),
    makeSession("codex-cc-impl-ui"),
    makeSession("random-thing")
  ];
  const result = classifyRoles(sessions);
  assert.equal(result.managers.length, 1);
  assert.equal(result.workers.length, 1);
  assert.equal(result.unclassified.length, 1);
});

// checkRatio

test("checkRatio passes when ratio is 1:2", () => {
  const classified = {
    managers: [makeSession("orchestrator", { role: "manager" })],
    workers: [makeSession("impl-1", { role: "worker" }), makeSession("impl-2", { role: "worker" })]
  };
  assert.deepEqual(checkRatio(classified), []);
});

test("checkRatio flags excess managers at 2:2", () => {
  const classified = {
    managers: [
      makeSession("orchestrator", { role: "manager", idleMs: 5000 }),
      makeSession("enforcer", { role: "manager", idleMs: 10000 })
    ],
    workers: [makeSession("impl-1", { role: "worker" }), makeSession("impl-2", { role: "worker" })]
  };
  const result = checkRatio(classified);
  assert.equal(result.length, 1);
  assert.equal(result[0].action, "FIRE");
  assert.equal(result[0].target, "enforcer"); // most idle
});

test("checkRatio flags multiple excess managers at 3:2", () => {
  const classified = {
    managers: [
      makeSession("orchestrator", { role: "manager", idleMs: 1000 }),
      makeSession("enforcer", { role: "manager", idleMs: 3000 }),
      makeSession("foreman", { role: "manager", idleMs: 2000 })
    ],
    workers: [makeSession("impl-1", { role: "worker" }), makeSession("impl-2", { role: "worker" })]
  };
  const result = checkRatio(classified);
  assert.equal(result.length, 2);
  assert.equal(result[0].target, "enforcer"); // most idle first
});

test("checkRatio passes with 0 managers", () => {
  const classified = {
    managers: [],
    workers: [makeSession("impl-1", { role: "worker" })]
  };
  assert.deepEqual(checkRatio(classified), []);
});

test("checkRatio flags when 1 manager 0 workers", () => {
  const classified = {
    managers: [makeSession("orchestrator", { role: "manager", idleMs: 0 })],
    workers: []
  };
  // ratio = 1/1 = 1.0 > 0.5, but maxManagers = floor(1 * 0.5) = 0, max(0, 1) = 1, excess = 1 - 1 = 0
  // So no action -- one manager with no workers is allowed (bootstrapping)
  assert.deepEqual(checkRatio(classified), []);
});

// checkDuplication

test("checkDuplication flags sessions with same kind+cwd+role", () => {
  const sessions = [
    makeSession("codex-cc-impl-infra", { kind: "codex", role: "worker" }),
    makeSession("codex-cc-impl-ui", { kind: "codex", role: "worker" }),
  ];
  const result = checkDuplication(sessions);
  assert.equal(result.length, 1);
  assert.equal(result[0].action, "MERGE");
});

test("checkDuplication allows different kinds in same cwd", () => {
  const sessions = [
    makeSession("claude-cc-impl-1", { kind: "claude", role: "worker" }),
    makeSession("codex-cc-impl-2", { kind: "codex", role: "worker" }),
  ];
  assert.deepEqual(checkDuplication(sessions), []);
});

test("checkDuplication allows same kind in different cwds", () => {
  const sessions = [
    makeSession("codex-cc-impl-1", { kind: "codex", role: "worker", cwd: "/project-a" }),
    makeSession("codex-cc-impl-2", { kind: "codex", role: "worker", cwd: "/project-b" }),
  ];
  assert.deepEqual(checkDuplication(sessions), []);
});

test("checkDuplication ignores unclassified sessions", () => {
  const sessions = [
    makeSession("misc-1", { kind: "claude", role: "unclassified" }),
    makeSession("misc-2", { kind: "claude", role: "unclassified" }),
  ];
  assert.deepEqual(checkDuplication(sessions), []);
});
