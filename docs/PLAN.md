# Plan

Status: reference-only support note. The canonical technical path lives in [ARCHITECTURE.md](/home/tripp/projects/claw-control-center/ARCHITECTURE.md).

## Goal

Build and harden the current Node service/runtime layer for a self-hosted control center that can:

- discover live tmux Claude/Codex sessions plus related Claw/OpenClaw processes
- capture recent status and logs cheaply
- expose a local API that a phone can hit over localhost, Tailscale, or explicit LAN mode
- stay free and boring to run

## Chosen Shape

- Single Node process, no framework dependency, no database
- Discovery by shelling out to local tools already present on the machine:
  - `tmux list-sessions`
  - `tmux list-panes`
  - `tmux capture-pane`
  - `ps`
  - `journalctl --user` for service-style logs where possible
- Same process serves JSON API plus the server-rendered/mobile UI in `src/ui.js`

## Why This Shape

- Lowest operational overhead in an empty repo
- No paid services, no cloud assumptions, no agent-specific SDK lock-in
- Easy to inspect, easy to run under tmux/systemd later
- Works with the machine state that already exists instead of waiting for deeper integrations

## Constraints

- Phone access over the public internet is a security problem unless a token and proper network boundary exist
- Tmux pane history is the most reliable log source for interactive agent sessions
- Process-only sessions are inherently less rich unless they write to journald or log files
- This file should not be expanded into a second architecture doc
