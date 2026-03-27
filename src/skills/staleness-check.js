import { nowIso } from "../utils.js";
import { THRESHOLDS } from "./thresholds.js";

export const evaluateSession = (session, thresholds = THRESHOLDS) => {
  const violations = [];

  if (session.contextPct !== null && session.contextPct !== undefined &&
      session.contextPct >= (100 - thresholds.CONTEXT_RESET_PCT)) {
    violations.push({
      action: "RESET",
      trigger: "context_exhausted",
      evidence: `Context at ${session.contextPct}% utilization (${100 - session.contextPct}% remaining)`
    });
  }

  // Skip idle/blocked checks if the session is actively working.
  // tmux session_activity only tracks human input, not agent output,
  // so idleMs is unreliable for agent sessions. Use composite activity
  // (CPU + pane state) to detect genuinely active sessions.
  if (session.active) {
    return violations.map((v) => ({ ...v, session: session.name, sessionId: session.id }));
  }

  if (session.status === "idle" && session.idleMs !== null && session.idleMs !== undefined &&
      session.idleMs > thresholds.BLOCKED_FIRE_MS) {
    violations.push({
      action: "FIRE",
      trigger: "blocked_at_prompt",
      evidence: `Status idle, no activity for ${Math.round(session.idleMs / 60000)}m (threshold: ${thresholds.BLOCKED_FIRE_MS / 60000}m)`
    });
  }

  if (session.idleMs !== null && session.idleMs !== undefined &&
      session.idleMs > thresholds.IDLE_FIRE_MS &&
      session.status !== "idle") {
    violations.push({
      action: "FIRE",
      trigger: "idle_no_artifacts",
      evidence: `Idle ${Math.round(session.idleMs / 60000)}m (threshold: ${thresholds.IDLE_FIRE_MS / 60000}m)`
    });
  }

  return violations.map((v) => ({ ...v, session: session.name, sessionId: session.id }));
};

export const checkStaleness = (snapshot, thresholds = THRESHOLDS) => ({
  generatedAt: nowIso(),
  violations: snapshot.sessions.flatMap((session) => evaluateSession(session, thresholds))
});
