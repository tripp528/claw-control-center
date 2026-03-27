import test from "node:test";
import assert from "node:assert/strict";
import { findKickTargets } from "../src/skills/session-kick.js";

const IDLE_THRESHOLD = 5 * 60 * 1000;

const baseSession = {
  id: "tmux:%1",
  name: "test-session",
  source: "tmux",
  status: "active",
  idleMs: null,
  preview: []
};

// findKickTargets

test("findKickTargets returns empty for recently active sessions", () => {
  const snapshot = {
    sessions: [
      { ...baseSession, name: "claude-cc-orchestrator", idleMs: 60 * 1000 }
    ]
  };
  const targets = findKickTargets(snapshot, IDLE_THRESHOLD);
  assert.equal(targets.length, 0);
});

test("findKickTargets flags idle orchestrator", () => {
  const snapshot = {
    sessions: [
      { ...baseSession, name: "claude-cc-orchestrator", idleMs: 10 * 60 * 1000 }
    ]
  };
  const targets = findKickTargets(snapshot, IDLE_THRESHOLD);
  assert.equal(targets.length, 1);
  assert.equal(targets[0].role, "orchestrator");
  assert.ok(targets[0].directive.includes("enforcement cycle"));
});

test("findKickTargets flags idle enforcer", () => {
  const snapshot = {
    sessions: [
      { ...baseSession, name: "codex-cc-enforcer", idleMs: 6 * 60 * 1000 }
    ]
  };
  const targets = findKickTargets(snapshot, IDLE_THRESHOLD);
  assert.equal(targets.length, 1);
  assert.equal(targets[0].role, "enforcer");
  assert.ok(targets[0].directive.includes("enforcement-check"));
});

test("findKickTargets flags idle skills-developer", () => {
  const snapshot = {
    sessions: [
      { ...baseSession, name: "claude-cc-skills-developer", idleMs: 8 * 60 * 1000 }
    ]
  };
  const targets = findKickTargets(snapshot, IDLE_THRESHOLD);
  assert.equal(targets.length, 1);
  assert.equal(targets[0].role, "skills-developer");
  assert.ok(targets[0].directive.includes("SKILLS.md"));
});

test("findKickTargets flags idle impl-infra", () => {
  const snapshot = {
    sessions: [
      { ...baseSession, name: "codex-cc-impl-infra", idleMs: 7 * 60 * 1000 }
    ]
  };
  const targets = findKickTargets(snapshot, IDLE_THRESHOLD);
  assert.equal(targets.length, 1);
  assert.equal(targets[0].role, "impl-infra");
  assert.ok(targets[0].directive.includes("ARCHITECTURE.md"));
});

test("findKickTargets skips sessions with unknown roles", () => {
  const snapshot = {
    sessions: [
      { ...baseSession, name: "random-session", idleMs: 30 * 60 * 1000 }
    ]
  };
  const targets = findKickTargets(snapshot, IDLE_THRESHOLD);
  assert.equal(targets.length, 0);
});

test("findKickTargets skips openclaw gateway", () => {
  const snapshot = {
    sessions: [
      { ...baseSession, id: "openclaw:gateway", name: "openclaw-gateway", idleMs: 60 * 60 * 1000, source: "openclaw" }
    ]
  };
  const targets = findKickTargets(snapshot, IDLE_THRESHOLD);
  assert.equal(targets.length, 0);
});

test("findKickTargets returns multiple targets", () => {
  const snapshot = {
    sessions: [
      { ...baseSession, name: "claude-cc-orchestrator", idleMs: 10 * 60 * 1000 },
      { ...baseSession, name: "codex-cc-enforcer", idleMs: 8 * 60 * 1000 },
      { ...baseSession, name: "codex-cc-impl-infra", idleMs: 2 * 60 * 1000 }
    ]
  };
  const targets = findKickTargets(snapshot, IDLE_THRESHOLD);
  assert.equal(targets.length, 2);
  const roles = targets.map((t) => t.role).sort();
  assert.deepEqual(roles, ["enforcer", "orchestrator"]);
});

test("findKickTargets includes null idleMs sessions (never reported activity)", () => {
  const snapshot = {
    sessions: [
      { ...baseSession, name: "codex-cc-enforcer", idleMs: null }
    ]
  };
  const targets = findKickTargets(snapshot, IDLE_THRESHOLD);
  assert.equal(targets.length, 1);
});

test("findKickTargets boundary: exactly at threshold is still flagged", () => {
  const snapshot = {
    sessions: [
      { ...baseSession, name: "codex-cc-enforcer", idleMs: IDLE_THRESHOLD }
    ]
  };
  const targets = findKickTargets(snapshot, IDLE_THRESHOLD);
  assert.equal(targets.length, 1);
});

test("findKickTargets boundary: 1ms under threshold is not flagged", () => {
  const snapshot = {
    sessions: [
      { ...baseSession, name: "codex-cc-enforcer", idleMs: IDLE_THRESHOLD - 1 }
    ]
  };
  const targets = findKickTargets(snapshot, IDLE_THRESHOLD);
  assert.equal(targets.length, 0);
});
