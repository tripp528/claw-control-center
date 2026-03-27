import { takeSnapshot } from "./fleet-snapshot.js";
import { runSafe } from "../shell.js";
import { nowIso } from "../utils.js";

const KICK_IDLE_MS = 5 * 60 * 1000;

const ROLE_DIRECTIVES = {
  orchestrator:
    "Run enforcement cycle. Check fleet state with node skills/fleet-snapshot.js, identify the highest-priority structural change needed, and execute it. Log your action to EXECUTION_LOG.md.",
  enforcer:
    "Run node skills/enforcement-check.js and execute every recommended action immediately. Kill stale sessions, check ratios, log results to EXECUTION_LOG.md.",
  "skills-developer":
    "Check SKILLS.md for the next unshipped Tier 2 skill. Build it in src/skills/ with a runner in skills/. Ship it with tests.",
  "impl-infra":
    "Read ARCHITECTURE.md and TASKS.md for the next backend task. Implement it in src/. Write tests. Commit.",
  explorer:
    "Produce your next improvement packet. Check fleet state, find the highest-leverage autonomy or org improvement, write it up with concrete actions.",
  replacer:
    "Run node skills/fleet-snapshot.js. Identify any session with context < 25% that is still needed. Prepare a replacement: same role, tighter prompt, fresh session.",
  unsticker:
    "Run node skills/staleness-check.js. For every flagged session, diagnose the stall from tmux output and either send it a directive or reset it."
};

const matchRole = (sessionName) => {
  const lower = (sessionName || "").toLowerCase();
  for (const [key, directive] of Object.entries(ROLE_DIRECTIVES)) {
    if (lower.includes(key)) return { role: key, directive };
  }
  return null;
};

const isAtIdlePrompt = (session) => {
  const preview = session.preview || [];
  if (preview.length === 0) return true;
  const last = preview[preview.length - 1] || "";
  if (/^>\s*$/.test(last)) return true;
  if (/\$\s*$/.test(last)) return true;
  if (/claude[- ]?code/i.test(last) && /\bready\b/i.test(last)) return true;
  return false;
};

export const findKickTargets = (snapshot, idleThresholdMs = KICK_IDLE_MS) => {
  const now = Date.now();
  const targets = [];

  for (const session of snapshot.sessions) {
    if (session.source === "openclaw" && session.id === "openclaw:gateway") continue;

    const idle = session.idleMs ?? null;
    if (idle !== null && idle < idleThresholdMs) continue;

    const match = matchRole(session.name);
    if (!match) continue;

    targets.push({
      sessionName: session.name,
      sessionId: session.id,
      role: match.role,
      directive: match.directive,
      idleMs: idle,
      source: session.source
    });
  }

  return targets;
};

export const kickSession = (sessionName, directive) => {
  const escaped = directive.replace(/"/g, '\\"');
  const output = runSafe("tmux", [
    "send-keys",
    "-t",
    sessionName,
    escaped,
    "Enter"
  ]);
  return { sent: true, sessionName, output };
};

export const runKick = (options = {}) => {
  const { dryRun = false, idleThresholdMs = KICK_IDLE_MS } = options;
  const snapshot = takeSnapshot();
  const targets = findKickTargets(snapshot, idleThresholdMs);

  const results = targets.map((target) => {
    if (target.source !== "tmux") {
      return { ...target, action: "skip", reason: "not a tmux session" };
    }
    if (dryRun) {
      return { ...target, action: "dry-run" };
    }
    const kick = kickSession(target.sessionName, target.directive);
    return { ...target, action: "kicked", ...kick };
  });

  return {
    generatedAt: nowIso(),
    idleThresholdMs,
    dryRun,
    targets: results
  };
};
