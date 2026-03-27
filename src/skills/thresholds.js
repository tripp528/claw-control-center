export const THRESHOLDS = {
  IDLE_FIRE_MS: 30 * 60 * 1000,
  BLOCKED_FIRE_MS: 20 * 60 * 1000,
  CONTEXT_RESET_PCT: 15,
  MANAGER_WORKER_RATIO: 0.5
};

export const MANAGER_PATTERNS = ["orchestrator", "enforcer", "foreman", "manager"];
export const WORKER_PATTERNS = ["impl", "review", "worker", "dev", "build", "explorer", "replacer", "unsticker", "skills"];

export const classifyRole = (name) => {
  const lower = (name || "").toLowerCase();
  if (MANAGER_PATTERNS.some((p) => lower.includes(p))) return "manager";
  if (WORKER_PATTERNS.some((p) => lower.includes(p))) return "worker";
  return "unclassified";
};
