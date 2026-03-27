import { discoverSessions } from "../discovery.js";
import { runSafe } from "../shell.js";
import { nowIso, splitLines } from "../utils.js";
import { classifyRole } from "./thresholds.js";

const ACTIVE_PANE_PATTERNS = [
  /Pollinating/i,
  /Running/i,
  /Waiting/i,
  /thinking/i,
  /\btokens\b/i,
  /⎿\s+Running/,
];

const IDLE_PANE_PATTERNS = [
  /^❯\s*$/m,
  /^\$\s*$/m,
  /^>\s*$/m,
  /accept edits/i,
  /Explain this codebase/i,
  /Write tests for/i,
];

export const parseResourceUsage = (psOutput) => {
  const map = new Map();
  for (const line of splitLines(psOutput)) {
    const match = line.match(/^\s*(\d+)\s+([\d.]+)\s+([\d.]+)\s*$/);
    if (match) {
      map.set(Number.parseInt(match[1], 10), {
        cpu: Number.parseFloat(match[2]),
        mem: Number.parseFloat(match[3])
      });
    }
  }
  return map;
};

export const fetchResourceUsage = (pids) => {
  if (!pids.length) return new Map();
  const output = runSafe("ps", ["-p", pids.join(","), "-o", "pid=,%cpu=,%mem="]);
  return parseResourceUsage(output);
};

export const computeIdleMs = (session, now = Date.now()) => {
  const ts = session.lastActivityAt || session.updatedAt;
  if (!ts) return null;
  const delta = now - new Date(ts).getTime();
  return Number.isFinite(delta) && delta >= 0 ? delta : null;
};

export const detectPaneState = (preview) => {
  if (!preview || preview.length === 0) return "unknown";
  const tail = preview.slice(-5);
  const text = tail.join("\n");
  for (const pat of ACTIVE_PANE_PATTERNS) {
    if (pat.test(text)) return "active";
  }
  for (const pat of IDLE_PANE_PATTERNS) {
    if (pat.test(text)) return "idle";
  }
  return "unknown";
};

export const isSessionActive = (session) => {
  if ((session.cpu ?? 0) > 0.5) return true;
  if (session.paneState === "active") return true;
  return false;
};

export const computeContextPct = (session) => {
  const { inputTokens, outputTokens } = session;
  const contextTokens = session.contextTokens ?? null;
  const totalUsed = (inputTokens ?? 0) + (outputTokens ?? 0);
  if (!contextTokens || contextTokens <= 0 || totalUsed <= 0) return null;
  return Math.round((totalUsed / contextTokens) * 100);
};

export const takeSnapshot = () => {
  const base = discoverSessions();
  const now = Date.now();
  const pids = base.sessions.map((s) => s.pid).filter(Boolean);
  const resourceMap = fetchResourceUsage(pids);

  const sessions = base.sessions.map((session) => {
    const res = resourceMap.get(session.pid) || null;
    const cpu = res?.cpu ?? null;
    const paneState = detectPaneState(session.preview);
    const partial = {
      ...session,
      cpu,
      mem: res?.mem ?? null,
      idleMs: computeIdleMs(session, now),
      contextPct: computeContextPct(session),
      role: classifyRole(session.name),
      paneState
    };
    partial.active = isSessionActive(partial);
    return partial;
  });

  return {
    generatedAt: nowIso(),
    host: base.host,
    sessions
  };
};
