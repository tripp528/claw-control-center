import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { runSafe } from "./shell.js";
import { nowIso, splitLines } from "./utils.js";

const OPENCLAW_ROOT = path.join(os.homedir(), ".openclaw", "agents", "main", "sessions");
const OPENCLAW_SESSIONS_PATH = path.join(OPENCLAW_ROOT, "sessions.json");

const maybeJson = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const maybeNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const epochMsToIso = (value) =>
  maybeNumber(value) ? new Date(Number(value)).toISOString() : null;

const readPreview = (filePath, lines) => {
  if (!filePath || !fs.existsSync(filePath)) {
    return [];
  }

  return splitLines(runSafe("tail", ["-n", String(lines), filePath]));
};

export const parseOpenClawSessionRegistry = (rawText) => {
  const parsed = maybeJson(rawText);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    return Object.entries(parsed).map(([sessionKey, session]) => ({
      sessionKey,
      sessionId: session?.sessionId || null,
      status: session?.status || "unknown",
      updatedAt: session?.updatedAt || null,
      model: session?.model || null,
      spawnDepth: maybeNumber(session?.spawnDepth),
      runtimeMs: maybeNumber(session?.runtimeMs),
      inputTokens: maybeNumber(session?.inputTokens),
      outputTokens: maybeNumber(session?.outputTokens),
      sessionFile: session?.sessionFile || null,
      startedAt: session?.startedAt || null,
      endedAt: session?.endedAt || null
    }));
  }

  return splitLines(rawText)
    .map((line) => maybeJson(line))
    .filter(Boolean)
    .map((session) => ({
      sessionKey: session?.sessionKey || session?.key || session?.id || null,
      sessionId: session?.sessionId || null,
      status: session?.status || "unknown",
      updatedAt: session?.updatedAt || null,
      model: session?.model || null,
      spawnDepth: maybeNumber(session?.spawnDepth),
      runtimeMs: maybeNumber(session?.runtimeMs),
      inputTokens: maybeNumber(session?.inputTokens),
      outputTokens: maybeNumber(session?.outputTokens),
      sessionFile: session?.sessionFile || null,
      startedAt: session?.startedAt || null,
      endedAt: session?.endedAt || null
    }))
    .filter((session) => session.sessionKey || session.sessionId);
};

const loadSessionRegistry = () => {
  if (!fs.existsSync(OPENCLAW_SESSIONS_PATH)) {
    return [];
  }

  return parseOpenClawSessionRegistry(fs.readFileSync(OPENCLAW_SESSIONS_PATH, "utf8"));
};

const loadHealthJson = () => maybeJson(runSafe("openclaw", ["health", "--json"])) || null;

const loadStatusJson = () => maybeJson(runSafe("openclaw", ["status", "--json"])) || null;

const buildGatewayEntry = (health, status) => {
  const gateway = status?.gateway || null;
  const gatewayService = status?.gatewayService || null;
  const sessionStore = health?.sessions || null;
  const channels = health?.channelOrder || [];

  if (!gateway && !gatewayService && !sessionStore) {
    return null;
  }

  const preview = [];
  if (gateway?.url) {
    preview.push(`Gateway: ${gateway.url}`);
  }
  if (gateway?.reachable !== undefined) {
    preview.push(`Reachable: ${gateway.reachable ? "yes" : "no"}`);
  }
  if (gateway?.connectLatencyMs !== undefined) {
    preview.push(`Latency: ${gateway.connectLatencyMs}ms`);
  }
  if (gatewayService?.runtimeShort) {
    preview.push(`Service: ${gatewayService.runtimeShort}`);
  }
  if (sessionStore?.path) {
    preview.push(`Session store: ${sessionStore.path} (${sessionStore.count || 0} entries)`);
  }
  if (channels.length > 0) {
    preview.push(`Channels: ${channels.join(", ")}`);
  }

  return {
    id: "openclaw:gateway",
    source: "openclaw",
    kind: "openclaw",
    status: gateway?.reachable ? "running" : "warning",
    name: "OpenClaw Gateway",
    label: "OpenClaw Gateway",
    sessionName: null,
    sessionId: null,
    sessionKey: null,
    windowName: null,
    windowIndex: null,
    paneId: null,
    paneIndex: null,
    cwd: status?.agents?.agents?.[0]?.workspaceDir || null,
    tty: null,
    pid: null,
    parentPid: null,
    command: "openclaw",
    args: "openclaw health --json / openclaw status --json",
    processState: gatewayService?.runtimeShort || null,
    elapsed: null,
    createdAt: null,
    updatedAt: health?.ts ? new Date(health.ts).toISOString() : nowIso(),
    attached: false,
    dimensions: null,
    model: status?.sessions?.defaults?.model || null,
    spawnDepth: null,
    runtimeMs: health?.durationMs || null,
    inputTokens: null,
    outputTokens: null,
    preview
  };
};

export const discoverOpenClawSessions = (previewLines) => {
  const registryEntries = loadSessionRegistry();
  const health = loadHealthJson();
  const status = loadStatusJson();
  const statusEntries = new Map(
    (status?.sessions?.recent || []).map((entry) => [entry.key, entry])
  );

  const sessions = registryEntries.map((entry) => {
    const statusEntry = statusEntries.get(entry.sessionKey) || null;

    return {
    id: `openclaw:${entry.sessionId || entry.sessionKey}`,
    source: "openclaw",
    kind: "openclaw",
    status: entry.status || (statusEntry?.abortedLastRun ? "aborted" : "unknown"),
    name: entry.sessionKey || entry.sessionId || "OpenClaw Session",
    label: entry.sessionKey || entry.sessionId || "OpenClaw Session",
    sessionName: null,
    sessionId: entry.sessionId,
    sessionKey: entry.sessionKey,
    windowName: null,
    windowIndex: null,
    paneId: null,
    paneIndex: null,
    cwd: status?.agents?.agents?.[0]?.workspaceDir || null,
    tty: null,
    pid: null,
    parentPid: null,
    command: "openclaw",
    args: entry.sessionFile || entry.sessionKey || "",
    processState: null,
    elapsed: entry.runtimeMs !== null ? `${entry.runtimeMs}ms` : null,
    createdAt: epochMsToIso(entry.startedAt),
    updatedAt: epochMsToIso(entry.updatedAt),
    attached: false,
    dimensions: null,
    model: entry.model || statusEntry?.model || null,
    spawnDepth: entry.spawnDepth ?? maybeNumber(statusEntry?.spawnDepth),
    runtimeMs: entry.runtimeMs,
    inputTokens: entry.inputTokens ?? maybeNumber(statusEntry?.inputTokens),
    outputTokens: entry.outputTokens ?? maybeNumber(statusEntry?.outputTokens),
    sessionFile: entry.sessionFile,
    preview: readPreview(entry.sessionFile, previewLines)
    };
  });

  const gateway = buildGatewayEntry(health, status);
  return gateway ? [...sessions, gateway] : sessions;
};

export const getOpenClawLogs = (session, lines) => {
  if (!session) {
    return [];
  }

  if (session.id === "openclaw:gateway") {
    return session.preview || [];
  }

  return readPreview(session.sessionFile, lines);
};
