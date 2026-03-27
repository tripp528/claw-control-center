# Architecture

## Current State

Repository state on 2026-03-26:

- a Node 22 application scaffold is present via [package.json](/home/tripp/projects/claw-control-center/package.json)
- a zero-dependency HTTP server exists at [src/server.js](/home/tripp/projects/claw-control-center/src/server.js)
- session discovery exists at [src/discovery.js](/home/tripp/projects/claw-control-center/src/discovery.js)
- the mobile-first server-rendered UI lives at [src/ui.js](/home/tripp/projects/claw-control-center/src/ui.js)
- deployment and planning artifacts also exist, including [deploy/claw-control-center.service](/home/tripp/projects/claw-control-center/deploy/claw-control-center.service) and files under [docs/PLAN.md](/home/tripp/projects/claw-control-center/docs/PLAN.md)

This file is the canonical technical path. If another doc disagrees about stack direction, this file wins.

## Recommended Shape

Build on the current Node service and server-rendered/mobile UI. Do not create a second active implementation path.

Recommended near-term stack:

- Backend/runtime: plain Node 22 HTTP server
- Discovery: local shell-out adapters for tmux, `ps`, and other inspectable host tools
- Transport: REST snapshot endpoints first
- UI: the server-rendered/mobile UI in [src/ui.js](/home/tripp/projects/claw-control-center/src/ui.js)
- Deployment: single host on Tripp's machine first
- Private remote access: Tailscale-first remote path, optional explicit LAN mode

Why this shape:

- it matches the code already in the repo
- zero dependencies is a sane speed/operability choice for a monitoring tool
- tmux/process inspection is already implemented in Node
- the main risk is doc drift and stale side branches, not stack selection
- Tailscale still gives the best private remote-access story when the phone is off-LAN

## High-Level System

```text
tmux / local processes / OpenClaw state
              |
              v
      Collector / Adapter Layer
              |
              v
        Normalized Session Model
              |
              v
    Node 22 HTTP application
    - REST snapshot API
    - optional later SSE/WebSocket
    - safe operator actions later
              |
              v
   server-rendered mobile web UI
   served by the Node service
              |
              v
   localhost/Tailscale preferred
   explicit LAN mode only when chosen
```

## Core Domains

### 1. Session Inventory

The product centers on a normalized session record regardless of source.

Each session should carry at least:

- `id`
- `source` (`tmux`, `openclaw`, `acp`, `system`, future sources)
- `kind` (`main`, `subagent`, `worker`, `pane`, `thread`, `service`)
- `label`
- `status` (`healthy`, `warning`, `offline`)
- `activityState` (`active`, `idle`, `blocked`, `exited`, `error`)
- `host`
- `hostStatus`
- `owner`
- `role`
- `summary`
- `lastActivity`
- `metric`
- `relationships`
- source-specific metadata such as `sessionName`, `paneId`, `cwd`, `pid`, `command`, `elapsed`, and preview/log fields

This gives the UI one stable contract even when the source systems are messy.

[docs/SESSION_MODEL.md](/home/tripp/projects/claw-control-center/docs/SESSION_MODEL.md) is a supporting reference, not a competing contract.

### 2. Collector / Adapter Layer

The backend should not let source-specific weirdness leak into the UI.

Recommended initial adapters:

- `tmux_adapter`
  - enumerate sessions, windows, panes
  - capture active pane title/command/path where available
  - derive freshness from pane activity and recent output timestamps
- `openclaw_adapter`
  - ingest OpenClaw session metadata, transcript pointers, and subagent relationships
  - represent parent/child structure explicitly
- `acp_adapter`
  - expose ACP-backed coding sessions separately from generic subagents when detectable
  - preserve runtime state where available
- `system_adapter`
  - surface app health, collector failures, proxy state, and host info

Adapters should produce the same normalized session payload and emit state changes into the event bus.

### 3. Operator UI

The UI should optimize for phone use first.

Core screens:

- Dashboard
  - counts by state
  - most urgent sessions
  - source breakdown
- Session list
  - compact cards with status, owner, source, recency, and parent/child badges
- Session detail
  - important metadata
  - recent activity
  - lineage
  - raw source references
- Foreman board
  - grouped by work lane
  - top blockers
  - tasks and execution log shortcuts

### 4. Persistence

SQLite should store:

- app config
- source registry
- cached normalized sessions
- event log
- execution notes if the team chooses to sync them into the UI later
- discovered relationships between sessions

SQLite should not become the source of truth for tmux or OpenClaw. It is the control center's working memory and audit trail.

Current reality:

- the live prototype does not use a database yet
- that is acceptable for the initial read-only monitor
- persistence should be added only if the team needs cached history, config, or audit trails badly enough to justify the complexity

## Networking And Security

### Recommended default posture

Prefer private access paths first: localhost on the host itself, Tailscale for remote phone access, and only explicit LAN exposure when intentionally enabled.

Recommended first deployment shape:

- app supports a localhost-safe mode
- remote phone access goes through Tailscale or another private network layer
- LAN exposure is an explicit operating mode, not the permanent default
- if Tailscale identity headers are used later, the backend only trusts them on a localhost-bound path behind Serve

Why:

- smallest attack surface
- no public ingress needed
- good fit for "free/local/self-hosted"
- works cleanly from a phone once Tailscale is installed

Important implementation rule:

If the app uses Tailscale identity headers for auth, the backend must only listen on localhost behind Serve. The Tailscale docs explicitly warn that a directly reachable backend would allow header spoofing.

Current repo note:

[src/config.js](/home/tripp/projects/claw-control-center/src/config.js) currently defaults the server host to `0.0.0.0`, and [docs/DECISIONS.md](/home/tripp/projects/claw-control-center/docs/DECISIONS.md) documents LAN-first exposure with an optional bearer token. That is a practical prototype stance, but it should be revisited before calling the network posture settled.

### Rejected default posture

Do not make public internet exposure the default overnight path.

Examples that are lower priority or riskier for V1:

- public Cloudflare Tunnel front door
- public reverse proxy with password auth only
- direct router port-forwarding

These can be evaluated later if tailnet-only phone access proves too limiting, but they should not be the first move.

### Security baseline

- localhost bind for the app
- explicit allowlist for any operator actions
- read-only by default for early builds
- no shell execution exposed in V1 UI
- redact secrets from logs and snapshots
- avoid rendering full transcript bodies unless needed
- keep raw session artifacts on disk, not in browser memory longer than necessary

## OpenClaw Subagents And ACP Implications

OpenClaw documentation matters here because the brief explicitly calls out subagents and orchestration.

Relevant observed points from current docs:

- OpenClaw subagents run in their own sessions and announce results back to the requester.
- `sessions_spawn` with `thread: true` and `mode: "session"` supports persistent thread-bound sessions on supported channels.
- Discord is currently the documented channel with persistent thread-bound subagent sessions.
- Nested orchestration is explicitly supported when `maxSpawnDepth` is increased to allow main -> orchestrator -> worker patterns.
- ACP thread-bound plans treat session identity, binding, lifecycle, and recovery as control-plane concerns rather than ad hoc UI glue.

Architecture consequence:

Claw Control Center should model at least three relationship types:

- parent/child session relationship
- runtime/source relationship
- channel/thread binding relationship

That prevents the UI from flattening a foreman/worker topology into an unreadable list.

Recommended source model for OpenClaw-derived records:

- requester/main session
- spawned subagent session
- ACP coding session
- bound thread or channel target
- run status and archive state

## Data Flow

### Read path

1. Adapter polls or subscribes to source state.
2. Adapter normalizes source data into session records.
3. Backend updates in-memory state and durable cache.
4. Backend emits deltas to connected clients.
5. UI updates cards and detail views.

### Write path

Only after read-path confidence is established:

1. Operator triggers a safe action from the UI.
2. Backend validates source, permission, and action policy.
3. Backend executes via source-specific adapter.
4. Result is logged and reflected in session state.

V1 should keep the write path extremely narrow.

## Suggested Repo Shape

```text
claw-control-center/
  src/
    server.js
    discovery.js
    ui.js
  docs/
  deploy/
  test/
```

Recommended `src/` split as the codebase grows:

- `src/server/`
- `src/discovery/`
- `src/routes/`
- `src/session-model/`
- `src/ui/`
- `src/lib/`

## Phasing

### Phase 0: Planning and proof points

- lock product definition
- lock the Node service + server-rendered UI as the one path
- validate networking posture
- validate tmux and OpenClaw observability paths

### Phase 1: Read-only backend

- build normalized session model
- implement tmux adapter
- stub OpenClaw adapter
- expose snapshot API

### Phase 2: Mobile dashboard

- session list
- status chips
- detail drill-in
- live refresh

### Phase 3: Foreman layer

- lane grouping
- blocker highlighting
- operator summary
- execution log visibility

### Phase 4: Safe controls

- refresh/reconnect actions
- bounded session actions
- no generic terminal execution

## Open Questions

- What exact OpenClaw state is locally available on this machine: API, DB, transcript files, or logs only?
- Which Claw/OpenClaw sessions count as "relevant" for the initial dashboard?
- Is tailnet-only phone access acceptable as the initial operating mode?
- How much output history is useful before the UI becomes noisy?
- Does tmux monitoring need passive inspection only, or eventually pane-level control?

## External References

These sources informed the networking and OpenClaw parts of this document:

- tmux control mode docs: https://man7.org/linux/man-pages/man1/tmux.1.html
- Tailscale Serve docs: https://tailscale.com/docs/features/tailscale-serve
- OpenClaw subagents docs: https://docs.openclaw.ai/tools/subagents
- OpenClaw ACP thread-bound agents plan: https://docs.openclaw.ai/experiments/plans/acp-thread-bound-agents
- OpenClaw session tools docs: https://docs.openclaw.ai/concepts/session-tool
