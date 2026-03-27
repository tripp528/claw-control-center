# Decisions

Status: supporting technical decision log. If this file drifts from [ARCHITECTURE.md](/home/tripp/projects/claw-control-center/ARCHITECTURE.md) or [ORG_STRUCTURE.md](/home/tripp/projects/claw-control-center/ORG_STRUCTURE.md), the active source-of-truth docs win.

## Runtime

- Use plain Node 22 HTTP APIs instead of Express/Fastify.
- Keep dependencies at zero for now.

## Discovery

- Treat tmux panes as the primary unit of interactive work.
- Enrich panes with `ps` data by matching TTY and PID so Codex sessions do not just show up as anonymous `node`.
- Include standalone agent-related processes that are not tied to tmux panes.

## Logs

- Interactive sessions use `tmux capture-pane`.
- Standalone services try `journalctl --user _PID=...`.
- The API returns recent lines only, not streaming websockets yet.

## Phone Access

- Bind to `0.0.0.0` by default so LAN access is straightforward.
- If `CONTROL_CENTER_TOKEN` is set, non-loopback requests must use `Authorization: Bearer <token>`.
- Localhost remains frictionless so the machine itself is easy to use.

## Deferred

- Mutating actions like attach/kill/restart
- Websocket live tailing
- Reverse proxy / TLS automation
- Stronger identity than a single shared bearer token
