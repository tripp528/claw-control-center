# Claw Control Center

Local control center for tmux-based Claude/Codex work and nearby Claw/OpenClaw processes.

## Source Of Truth

Keep the docs set small. Active planning and execution docs are:

- [README.md](/home/tripp/projects/claw-control-center/README.md)
- [MISSION.md](/home/tripp/projects/claw-control-center/MISSION.md)
- [ARCHITECTURE.md](/home/tripp/projects/claw-control-center/ARCHITECTURE.md)
- [TASKS.md](/home/tripp/projects/claw-control-center/TASKS.md)
- [FOREMAN.md](/home/tripp/projects/claw-control-center/FOREMAN.md)
- [ORG_STRUCTURE.md](/home/tripp/projects/claw-control-center/ORG_STRUCTURE.md)
- [EXECUTION_LOG.md](/home/tripp/projects/claw-control-center/EXECUTION_LOG.md)

Files under `docs/` are supporting notes. They are not parallel sources of truth.

## Shipped Baseline

This repo’s shipped baseline is:

- [src/server.js](/home/tripp/projects/claw-control-center/src/server.js) as the zero-dependency Node HTTP service
- [src/discovery.js](/home/tripp/projects/claw-control-center/src/discovery.js) as the tmux/process discovery layer
- [src/ui.js](/home/tripp/projects/claw-control-center/src/ui.js) as the server-rendered mobile-first UI
- [deploy/claw-control-center.service](/home/tripp/projects/claw-control-center/deploy/claw-control-center.service) as the user-level service unit

Anything describing a second frontend, a separate app stack, or a Vite/React build path is stale/reference-only.

## Run

```bash
npm install
npm start
```

By default the server binds to `127.0.0.1:4317`.

Open `http://127.0.0.1:4317` on the host machine.

## Phone Access With Tailscale

Keep the app localhost-only and expose it through Tailscale Serve:

```bash
tailscale serve --bg 4317
```

Then open the Tailscale Serve URL from your phone while authenticated to the same tailnet.

## LAN Access Is Explicit Opt-In

If you really want direct LAN access, override the host bind and set a token:

```bash
HOST=0.0.0.0 CONTROL_CENTER_TOKEN=replace-me npm start
```

Then use the machine IP on your LAN and send `Authorization: Bearer replace-me`, or open:

```text
http://YOUR-LAN-IP:4317/?token=replace-me
```

## Keep It Running

There is a user-level `systemd` unit at [deploy/claw-control-center.service](/home/tripp/projects/claw-control-center/deploy/claw-control-center.service).

Example install:

```bash
mkdir -p ~/.config/systemd/user
cp deploy/claw-control-center.service ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now claw-control-center
```

That keeps the dashboard running locally on `127.0.0.1:4317`. Pair it with Tailscale Serve for phone access.

## API

- `GET /api/health`
- `GET /api/meta`
- `GET /api/sessions`
- `GET /api/sessions/:id`
- `GET /api/sessions/:id/logs?lines=200`
