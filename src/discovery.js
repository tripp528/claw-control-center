import os from "node:os";
import { config } from "./config.js";
import { discoverOpenClawSessions, getOpenClawLogs } from "./openclaw.js";
import { runSafe } from "./shell.js";
import { clamp, nowIso, parseTsv, splitLines } from "./utils.js";

const TMUX_SESSION_KEYS = [
  "sessionId",
  "sessionName",
  "createdEpoch",
  "attached",
  "windows",
  "sessionActivity"
];

const TMUX_PANE_KEYS = [
  "sessionName",
  "windowIndex",
  "windowName",
  "paneId",
  "paneIndex",
  "panePid",
  "paneTty",
  "currentCommand",
  "title",
  "cwd",
  "active",
  "dead",
  "width",
  "height"
];

const SHELL_WRAPPERS = new Set(["bash", "sh", "zsh", "rg", "grep", "curl", "sed"]);

export const maybeNumber = (value) => {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? parsed : null;
};

export const classifyProcess = ({ comm, args, title, sessionName }) => {
  const haystack = [comm, args, title, sessionName].join(" ").toLowerCase();

  if (haystack.includes("openclaw")) {
    return "openclaw";
  }
  if (haystack.includes("claude")) {
    return "claude";
  }
  if (haystack.includes("codex")) {
    return "codex";
  }
  if (haystack.includes("claw")) {
    return "claw";
  }
  return "unknown";
};

const isAgentProcess = ({ comm, args }) => {
  const command = (comm || "").toLowerCase();
  const argv = (args || "").toLowerCase();

  if (SHELL_WRAPPERS.has(command)) {
    return false;
  }
  if (command.startsWith("claude") || command.startsWith("codex") || command.startsWith("openclaw")) {
    return true;
  }
  if (command === "node" && (argv.includes("/bin/codex") || argv.includes(" openclaw") || argv.startsWith("openclaw"))) {
    return true;
  }
  if (argv.startsWith("claude ") || argv.startsWith("codex ") || argv.startsWith("openclaw")) {
    return true;
  }
  return false;
};

export const cleanTty = (tty) => {
  if (!tty || tty === "?") {
    return null;
  }
  return tty.startsWith("/dev/") ? tty.slice("/dev/".length) : tty;
};

const parseTmuxSessions = () =>
  parseTsv(
    runSafe("tmux", [
      "list-sessions",
      "-F",
      "#{session_id}\t#{session_name}\t#{session_created}\t#{session_attached}\t#{session_windows}\t#{session_activity}"
    ]),
    TMUX_SESSION_KEYS
  );

const parseTmuxPanes = () =>
  parseTsv(
    runSafe("tmux", [
      "list-panes",
      "-a",
      "-F",
      "#{session_name}\t#{window_index}\t#{window_name}\t#{pane_id}\t#{pane_index}\t#{pane_pid}\t#{pane_tty}\t#{pane_current_command}\t#{pane_title}\t#{pane_current_path}\t#{pane_active}\t#{pane_dead}\t#{pane_width}\t#{pane_height}"
    ]),
    TMUX_PANE_KEYS
  );

const parseProcesses = () =>
  splitLines(runSafe("ps", ["-eo", "pid=,ppid=,tty=,etime=,state=,comm=,args="]))
    .map((line) => {
      const match = line.match(/^\s*(\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s*(.*)$/);
      if (!match) {
        return null;
      }

      return {
        pid: maybeNumber(match[1]),
        ppid: maybeNumber(match[2]),
        tty: cleanTty(match[3]),
        etime: match[4],
        state: match[5],
        comm: match[6],
        args: match[7]
      };
    })
    .filter(Boolean)
    .filter((processInfo) => processInfo.pid && isAgentProcess(processInfo));

const buildProcessMaps = (processes) => {
  const byPid = new Map();
  const childrenByPid = new Map();
  const byTty = new Map();

  for (const processInfo of processes) {
    byPid.set(processInfo.pid, processInfo);

    if (processInfo.ppid) {
      const children = childrenByPid.get(processInfo.ppid) || [];
      children.push(processInfo);
      childrenByPid.set(processInfo.ppid, children);
    }

    if (processInfo.tty) {
      const entries = byTty.get(processInfo.tty) || [];
      entries.push(processInfo);
      byTty.set(processInfo.tty, entries);
    }
  }

  return { byPid, byTty, childrenByPid };
};

const pickRepresentativeProcess = (processes) => {
  const score = (processInfo) => {
    const args = `${processInfo.comm} ${processInfo.args}`.toLowerCase();

    if (args.includes("openclaw")) {
      return 50;
    }
    if (args.includes("claude")) {
      return 40;
    }
    if (args.includes(" codex") || args.startsWith("codex")) {
      return 30;
    }
    if (args.includes("/bin/codex")) {
      return 25;
    }
    if (args.includes("node")) {
      return 10;
    }
    return 0;
  };

  return [...processes].sort((left, right) => score(right) - score(left))[0] || null;
};

const captureTmuxPreview = (paneId, lines) =>
  splitLines(runSafe("tmux", ["capture-pane", "-p", "-t", paneId, "-S", `-${lines}`]));

const captureProcessLogs = (pid, lines) => {
  if (!pid) {
    return [];
  }

  return splitLines(
    runSafe("journalctl", [
      "--user",
      "--no-pager",
      "--output=short-iso",
      "--lines",
      String(lines),
      `_PID=${pid}`
    ])
  );
};

export const deriveStatus = ({ dead, active, attached, processInfo }) => {
  if (dead === "1") {
    return "dead";
  }
  if (processInfo?.state?.includes("Z")) {
    return "zombie";
  }
  if (active === "1") {
    return "active";
  }
  if (attached === "1") {
    return "attached";
  }
  return "idle";
};

const enrichPane = (pane, sessionMeta, processMaps) => {
  const tty = cleanTty(pane.paneTty);
  const ttyProcesses = processMaps.byTty.get(tty) || [];
  const processInfo =
    pickRepresentativeProcess(ttyProcesses) ||
    processMaps.byPid.get(maybeNumber(pane.panePid)) ||
    null;

  const kind = classifyProcess({
    comm: processInfo?.comm || pane.currentCommand,
    args: processInfo?.args || "",
    title: pane.title,
    sessionName: pane.sessionName
  });

  return {
    id: `tmux:${pane.paneId}`,
    source: "tmux",
    kind,
    status: deriveStatus({
      dead: pane.dead,
      active: pane.active,
      attached: sessionMeta?.attached,
      processInfo
    }),
    name: pane.sessionName,
    label: pane.title || `${pane.sessionName}:${pane.windowIndex}.${pane.paneIndex}`,
    sessionName: pane.sessionName,
    sessionId: sessionMeta?.sessionId || null,
    windowName: pane.windowName,
    windowIndex: maybeNumber(pane.windowIndex),
    paneId: pane.paneId,
    paneIndex: maybeNumber(pane.paneIndex),
    cwd: pane.cwd,
    tty,
    pid: processInfo?.pid || maybeNumber(pane.panePid),
    parentPid: processInfo?.ppid || null,
    command: processInfo?.comm || pane.currentCommand,
    args: processInfo?.args || "",
    processState: processInfo?.state || null,
    elapsed: processInfo?.etime || null,
    createdAt: sessionMeta?.createdEpoch
      ? new Date(Number(sessionMeta.createdEpoch) * 1000).toISOString()
      : null,
    attached: sessionMeta?.attached === "1",
    dimensions: {
      width: maybeNumber(pane.width),
      height: maybeNumber(pane.height)
    },
    preview: captureTmuxPreview(pane.paneId, config.sessionPreviewLines),
    lastActivityAt: sessionMeta?.sessionActivity
      ? new Date(Number(sessionMeta.sessionActivity) * 1000).toISOString()
      : null
  };
};

const buildStandaloneProcesses = (processes, ttySet) =>
  processes
    .filter((processInfo) => !ttySet.has(processInfo.tty || ""))
    .filter((processInfo) => isAgentProcess(processInfo))
    .map((processInfo) => ({
      id: `process:${processInfo.pid}`,
      source: "process",
      kind: classifyProcess(processInfo),
      status: processInfo.state?.includes("T") ? "stopped" : "running",
      name: processInfo.comm,
      label: processInfo.args || processInfo.comm,
      sessionName: null,
      sessionId: null,
      windowName: null,
      windowIndex: null,
      paneId: null,
      paneIndex: null,
      cwd: null,
      tty: processInfo.tty,
      pid: processInfo.pid,
      parentPid: processInfo.ppid,
      command: processInfo.comm,
      args: processInfo.args,
      processState: processInfo.state,
      elapsed: processInfo.etime,
      createdAt: null,
      attached: false,
      dimensions: null,
      preview: captureProcessLogs(processInfo.pid, Math.min(config.sessionPreviewLines, 40)),
      lastActivityAt: null
    }));

export const discoverSessions = () => {
  const sessions = parseTmuxSessions();
  const panes = parseTmuxPanes();
  const processes = parseProcesses();
  const openClawSessions = discoverOpenClawSessions(config.sessionPreviewLines);
  const processMaps = buildProcessMaps(processes);
  const sessionMap = new Map(sessions.map((session) => [session.sessionName, session]));

  const tmuxSessions = panes.map((pane) => enrichPane(pane, sessionMap.get(pane.sessionName), processMaps));
  const ttySet = new Set(tmuxSessions.map((session) => session.tty).filter(Boolean));
  const standaloneProcesses = buildStandaloneProcesses(processes, ttySet);

  return {
    generatedAt: nowIso(),
    host: os.hostname(),
    sessions: [...tmuxSessions, ...standaloneProcesses, ...openClawSessions].sort((left, right) =>
      `${left.kind}:${left.name}`.localeCompare(`${right.kind}:${right.name}`)
    )
  };
};

export const getSessionById = (id) =>
  discoverSessions().sessions.find((session) => session.id === id) || null;

export const getSessionLogs = (id, requestedLines) => {
  const lines = clamp(requestedLines || config.logLinesDefault, 1, config.logLinesMax);
  const session = getSessionById(id);

  if (!session) {
    return null;
  }

  const logs =
    session.source === "tmux"
      ? captureTmuxPreview(session.paneId, lines)
      : session.source === "openclaw"
        ? getOpenClawLogs(session, lines)
      : captureProcessLogs(session.pid, lines);

  return {
    sessionId: session.id,
    lines,
    generatedAt: nowIso(),
    logs
  };
};
