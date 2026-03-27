import { discoverSessions } from "../discovery.js";
import { runSafe } from "../shell.js";
import { nowIso, splitLines } from "../utils.js";
import { classifyRole } from "./thresholds.js";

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
    return {
      ...session,
      cpu: res?.cpu ?? null,
      mem: res?.mem ?? null,
      idleMs: computeIdleMs(session, now),
      contextPct: computeContextPct(session),
      role: classifyRole(session.name)
    };
  });

  return {
    generatedAt: nowIso(),
    host: base.host,
    sessions
  };
};
