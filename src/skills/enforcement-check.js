import { nowIso } from "../utils.js";
import { THRESHOLDS, classifyRole, MANAGER_PATTERNS, WORKER_PATTERNS } from "./thresholds.js";
import { takeSnapshot } from "./fleet-snapshot.js";
import { checkStaleness } from "./staleness-check.js";

export const classifyRoles = (sessions) => {
  const managers = [];
  const workers = [];
  const unclassified = [];

  for (const session of sessions) {
    const role = session.role || classifyRole(session.name);
    if (role === "manager") managers.push(session);
    else if (role === "worker") workers.push(session);
    else unclassified.push(session);
  }

  return { managers, workers, unclassified };
};

export const checkRatio = (classified, maxRatio = THRESHOLDS.MANAGER_WORKER_RATIO) => {
  const { managers, workers } = classified;
  if (managers.length === 0) return [];

  const ratio = managers.length / Math.max(workers.length, 1);
  if (ratio <= maxRatio) return [];

  const maxManagers = Math.floor(Math.max(workers.length, 1) * maxRatio);
  const excess = managers.length - Math.max(maxManagers, 1);
  if (excess <= 0) return [];

  const sorted = [...managers].sort((a, b) => (b.idleMs ?? 0) - (a.idleMs ?? 0));

  return sorted.slice(0, excess).map((m) => ({
    action: "FIRE",
    trigger: "manager_ratio_exceeded",
    target: m.name,
    sessionId: m.id,
    evidence: `Ratio ${managers.length}:${workers.length} exceeds 1:2. ${m.name} is most idle manager (idle ${m.idleMs !== null ? Math.round(m.idleMs / 60000) + "m" : "unknown"}).`
  }));
};

export const checkDuplication = (sessions) => {
  const groups = new Map();
  for (const session of sessions) {
    const role = session.role || classifyRole(session.name);
    if (role === "unclassified") continue;
    const key = `${session.kind}:${session.cwd || "unknown"}:${role}`;
    const group = groups.get(key) || [];
    group.push(session);
    groups.set(key, group);
  }

  const actions = [];
  for (const [key, group] of groups) {
    if (group.length <= 1) continue;
    const sorted = [...group].sort((a, b) => (b.idleMs ?? 0) - (a.idleMs ?? 0));
    for (const dup of sorted.slice(1)) {
      actions.push({
        action: "MERGE",
        trigger: "role_duplication",
        target: dup.name,
        sessionId: dup.id,
        evidence: `Duplicate ${key.split(":")[2]} role in ${key.split(":")[1]} (${group.length} sessions).`
      });
    }
  }
  return actions;
};

export const checkEnforcement = () => {
  const snapshot = takeSnapshot();
  const staleness = checkStaleness(snapshot);
  const classified = classifyRoles(snapshot.sessions);
  const ratioActions = checkRatio(classified);
  const duplicationActions = checkDuplication(snapshot.sessions);

  const actions = [...staleness.violations, ...ratioActions, ...duplicationActions];

  return {
    generatedAt: nowIso(),
    summary: {
      sessions: snapshot.sessions.length,
      managers: classified.managers.length,
      workers: classified.workers.length,
      unclassified: classified.unclassified.length,
      ratio: `${classified.managers.length}:${classified.workers.length}`
    },
    actions
  };
};
