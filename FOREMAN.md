# Foreman Notes

Updated: 2026-03-26 23:10 MDT — post-enforcement purge, awaiting fresh foreman spawn

## Current Reality

The old foreman burned its context writing org docs instead of shipping code. It was killed at 23:02 MDT by the orchestrator under RESET trigger (6% context, 55m idle).

A fresh foreman session needs to be spawned with a tight prompt focused on execution, not planning.

### What exists and works

- `src/server.js` — Node HTTP server with bearer auth (127.0.0.1:4317)
- `src/discovery.js` — tmux session discovery + process classification
- `src/ui.js` — server-rendered mobile-first dashboard
- `src/shell.js` — safe child_process wrapper
- `src/config.js` — env-var config
- `src/utils.js` — parsing utilities
- `test/utils.test.js` — tests (3/3 passing)
- `deploy/claw-control-center.service` — systemd unit

### What the foreman must do immediately

1. **Direct `codex-cc-impl-infra` to build the OpenClaw session adapter.** Data source: `~/.openclaw/agents/<id>/sessions/sessions.json`. Use `openclaw sessions list` or read the files directly. Integrate into the existing discovery layer.
2. **Direct `codex-cc-review` to fix doc drift.** ARCHITECTURE.md claims config defaults to 0.0.0.0 (wrong — it's 127.0.0.1). TASKS.md has stale items. README has LAN-first language. Clean it up.
3. **Report status to orchestrator within 15 minutes of spawning.**

### What the foreman must NOT do

- Spawn new management roles
- Write new planning docs
- Reorganize the org structure
- Plan instead of dispatch

## Surviving Fleet

```
claude-cc-orchestrator  — board-facing, sets direction (above you)
codex-cc-enforcer       — enforcement, can fire/reset you (peer, reports to orchestrator)
codex-cc-impl-infra     — your worker, give it the OpenClaw adapter
codex-cc-review         — your worker, give it doc cleanup
```

## Enforcement

You are subject to [ENFORCEMENT.md](/home/tripp/projects/claw-control-center/ENFORCEMENT.md). The enforcer (`codex-cc-enforcer`) monitors the fleet every 15 minutes and will kill you if you hit a trigger. No warnings. If you produce no artifacts in 30 minutes, you're dead.

## NON-GOALS (unchanged)

- No write/control actions from the UI
- No public internet exposure
- No multi-user auth
- No persistent database
- No more planning docs
