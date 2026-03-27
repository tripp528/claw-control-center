# UI Plan

Status: stale branch note. V1 uses the server-rendered/mobile UI in [src/ui.js](/home/tripp/projects/claw-control-center/src/ui.js), not the Vite/React prototype.

## Historical Goal

Build a mobile-first web control center for monitoring local AI sessions, their health, recent logs, and relationships between a foreman session and worker/subagent sessions.

## Why This File Still Exists

- It records what the React/Vite branch was trying to prove.
- It may still be useful for UI ideas.
- It is not an active work queue.
- Do not update this as if React/Vite is still the chosen frontend.

## Historical Stack Choice

- Vite + React + TypeScript
- Plain CSS with CSS variables

This branch is no longer the chosen implementation path.

## UI Sections

- Overview header with uptime, active sessions, warnings, and phone-access posture
- Session list with health, terminal, model, transport, and recent activity
- Focus panel for a selected session with log stream and metrics
- Relationship map showing foreman, workers, and linked tmux/OpenClaw sessions
- Watchlist / risk cards for networking and monitoring gaps

## Notes for Backend Integration

The frontend expects a session model with:

- stable `id`
- human label
- host name and host reachability
- role (`foreman`, `worker`, `observer`, `external`)
- source (`tmux`, `codex`, `claude`, `openclaw`, `service`)
- status (`healthy`, `warning`, `offline`)
- activity state (`active`, `idle`, `blocked`, `exited`, `error`)
- metrics (cpu, memory, latency, tokens, last heartbeat)
- recent logs
- directed relationships with type labels

## Security Posture

- Assume local-first hosting
- Treat phone access as opt-in and explicitly risky if exposed beyond LAN/Tailscale
- Avoid any design that requires proprietary SaaS or paid monitoring tools
