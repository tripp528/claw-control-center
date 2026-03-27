import test from "node:test";
import assert from "node:assert/strict";
import { evaluateSession, checkStaleness } from "../src/skills/staleness-check.js";

const THRESHOLDS = {
  IDLE_FIRE_MS: 30 * 60 * 1000,
  BLOCKED_FIRE_MS: 20 * 60 * 1000,
  CONTEXT_RESET_PCT: 15,
  MANAGER_WORKER_RATIO: 0.5
};

const baseSession = {
  id: "tmux:%1",
  name: "test-session",
  status: "active",
  idleMs: null,
  contextPct: null
};

// evaluateSession

test("evaluateSession returns empty for healthy session", () => {
  assert.deepEqual(evaluateSession({ ...baseSession, idleMs: 0, contextPct: 50 }, THRESHOLDS), []);
});

test("evaluateSession flags idle > 30min as FIRE", () => {
  const result = evaluateSession({ ...baseSession, idleMs: 31 * 60 * 1000 }, THRESHOLDS);
  assert.equal(result.length, 1);
  assert.equal(result[0].action, "FIRE");
  assert.equal(result[0].trigger, "idle_no_artifacts");
});

test("evaluateSession flags blocked idle session > 20min as FIRE", () => {
  const result = evaluateSession({ ...baseSession, status: "idle", idleMs: 21 * 60 * 1000 }, THRESHOLDS);
  assert.equal(result.length, 1);
  assert.equal(result[0].action, "FIRE");
  assert.equal(result[0].trigger, "blocked_at_prompt");
});

test("evaluateSession flags context >= 85% as RESET", () => {
  const result = evaluateSession({ ...baseSession, contextPct: 90 }, THRESHOLDS);
  assert.equal(result.length, 1);
  assert.equal(result[0].action, "RESET");
  assert.equal(result[0].trigger, "context_exhausted");
});

test("evaluateSession returns multiple violations", () => {
  const result = evaluateSession({
    ...baseSession,
    idleMs: 31 * 60 * 1000,
    contextPct: 90
  }, THRESHOLDS);
  assert.equal(result.length, 2);
  const actions = result.map((v) => v.action).sort();
  assert.deepEqual(actions, ["FIRE", "RESET"]);
});

test("evaluateSession skips idle check when idleMs is null", () => {
  const result = evaluateSession({ ...baseSession, idleMs: null }, THRESHOLDS);
  assert.equal(result.length, 0);
});

test("evaluateSession skips context check when contextPct is null", () => {
  const result = evaluateSession({ ...baseSession, contextPct: null }, THRESHOLDS);
  assert.equal(result.length, 0);
});

test("evaluateSession boundary: exactly 30min idle does not fire", () => {
  const result = evaluateSession({ ...baseSession, idleMs: 30 * 60 * 1000 }, THRESHOLDS);
  assert.equal(result.length, 0);
});

test("evaluateSession boundary: exactly 85% context triggers reset", () => {
  const result = evaluateSession({ ...baseSession, contextPct: 85 }, THRESHOLDS);
  assert.equal(result.length, 1);
  assert.equal(result[0].action, "RESET");
});

// checkStaleness

test("checkStaleness aggregates violations across sessions", () => {
  const snapshot = {
    sessions: [
      { ...baseSession, id: "a", name: "clean", idleMs: 0, contextPct: 50 },
      { ...baseSession, id: "b", name: "stale", idleMs: 45 * 60 * 1000 },
      { ...baseSession, id: "c", name: "exhausted", contextPct: 92 }
    ]
  };
  const result = checkStaleness(snapshot, THRESHOLDS);
  assert.equal(result.violations.length, 2);
});

test("checkStaleness returns empty violations for healthy fleet", () => {
  const snapshot = {
    sessions: [
      { ...baseSession, id: "a", name: "ok1", idleMs: 0, contextPct: 20 },
      { ...baseSession, id: "b", name: "ok2", idleMs: 5 * 60 * 1000, contextPct: 40 }
    ]
  };
  const result = checkStaleness(snapshot, THRESHOLDS);
  assert.equal(result.violations.length, 0);
});

test("evaluateSession skips idle check when session is active", () => {
  const result = evaluateSession({
    ...baseSession,
    idleMs: 60 * 60 * 1000,
    active: true
  }, THRESHOLDS);
  assert.equal(result.length, 0);
});

test("evaluateSession still flags context exhaustion even when active", () => {
  const result = evaluateSession({
    ...baseSession,
    contextPct: 90,
    active: true
  }, THRESHOLDS);
  assert.equal(result.length, 1);
  assert.equal(result[0].action, "RESET");
  assert.equal(result[0].trigger, "context_exhausted");
});

test("evaluateSession flags idle when session is not active", () => {
  const result = evaluateSession({
    ...baseSession,
    idleMs: 31 * 60 * 1000,
    active: false
  }, THRESHOLDS);
  assert.equal(result.length, 1);
  assert.equal(result[0].action, "FIRE");
});
