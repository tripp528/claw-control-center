# Tasks

## Operating Rules

- Keep this file current enough that a fresh person can join the work and know what matters.
- Move tasks between sections instead of duplicating them.
- Prefer concrete deliverables over vague "research" tickets.
- Log important decisions in [EXECUTION_LOG.md](/home/tripp/projects/claw-control-center/EXECUTION_LOG.md).
- Treat [ORG_STRUCTURE.md](/home/tripp/projects/claw-control-center/ORG_STRUCTURE.md) as the source of truth for roles, reporting lines, cadence, and decision rights.
- Do not create new planning branches. Active planning lives in this file plus [MISSION.md](/home/tripp/projects/claw-control-center/MISSION.md), [ARCHITECTURE.md](/home/tripp/projects/claw-control-center/ARCHITECTURE.md), and [FOREMAN.md](/home/tripp/projects/claw-control-center/FOREMAN.md).

## Critical Path

1. Harden the existing Node service + server-rendered/mobile UI path.
2. Prove secure-enough private phone access.
3. Prove session discovery for tmux and OpenClaw.
4. Lock normalized session schema.
5. Keep the read-only monitoring path trustworthy before adding controls.

## Team Structure

Active team structure, reporting lines, and communication cadence live in [ORG_STRUCTURE.md](/home/tripp/projects/claw-control-center/ORG_STRUCTURE.md).

## Lane: Foreman / Product

### In Progress

- [x] Create project planning docs
- [x] Define V1 scope and non-goals
- [x] Recommend an initial deployment posture

### Next

- [ ] Confirm what counts as an in-scope "session" for V1
- [ ] Decide whether tailnet-only phone access is acceptable for initial launch
- [ ] Decide whether V1 is strictly read-only or includes a tiny set of operator actions
- [ ] Write acceptance criteria for a first demo

### Later

- [ ] Define session ownership conventions for human and agent workers
- [ ] Decide whether the execution log should also be visible inside the app

## Lane: Backend / Session Model

### In Progress

- [ ] Reconcile the session model in code with [docs/SESSION_MODEL.md](/home/tripp/projects/claw-control-center/docs/SESSION_MODEL.md) and [ARCHITECTURE.md](/home/tripp/projects/claw-control-center/ARCHITECTURE.md)

### Next

- [x] Create backend scaffold
- [ ] Add session status enum and attention scoring rules
- [ ] Normalize API fields across tmux and standalone processes
- [ ] Add REST endpoint for overview/foreman summary
- [ ] Decide whether live updates need polling only, SSE, or WebSocket

### Later

- [ ] Add bounded operator action framework
- [ ] Add retention or persistence only if audit/history needs justify it

## Lane: tmux Integration

### In Progress

- [x] Validate a first tmux data collection path on this machine

### Next

- [x] Enumerate tmux sessions, windows, and panes
- [x] Capture active command, path, and pane title where available
- [ ] Define freshness/staleness heuristics
- [ ] Decide whether control-mode streaming is necessary in V1 or if periodic polling is enough

### Later

- [ ] Add pane output sampling with redaction rules
- [ ] Add safe operator actions like refresh or focus hints

## Lane: OpenClaw / Claw Integration

### In Progress

- [ ] Distinguish generic process discovery from real OpenClaw-aware discovery

### Next

- [ ] Determine whether OpenClaw exposes a usable local API, database, or transcript directory here
- [ ] Map main sessions, subagent sessions, and ACP sessions into the normalized model
- [ ] Preserve parent/child and thread-binding relationships
- [ ] Decide what "relevant Claw/OpenClaw sessions" means in practice

### Later

- [ ] Add run history drill-in
- [ ] Add archive/cleanup indicators if the source exposes them

## Lane: Frontend / Mobile UI

### In Progress

- [x] Keep [src/ui.js](/home/tripp/projects/claw-control-center/src/ui.js) as the V1 UI

### Next

- [x] Create frontend scaffold
- [x] Converge to one session list/detail implementation
- [x] Build or keep a dashboard summary view optimized for phone width
- [x] Add source and status filters
- [x] Add foreman-oriented summary without overwhelming the phone UI
- [ ] Add recency filters once the backend exposes stronger freshness data than `etime`

### Later

- [ ] Add foreman board grouping by lane or owner
- [ ] Add session lineage visualization once OpenClaw parent/child links are available
- [ ] Add tablet/desktop refinements

## Lane: Networking / Security

### In Progress

- [x] Recommend Tailscale Serve as the default first deployment path

### Next

- [ ] Reconcile current LAN-first implementation with the recommended private-first posture
- [ ] Verify Tailscale availability and desired tailnet setup on the host
- [ ] Decide whether default host binding should remain `0.0.0.0` or move to `127.0.0.1`
- [ ] Decide whether to rely on Tailscale identity headers, bearer token, or both for operator auth
- [ ] Document fallback access plan if the phone is off-tailnet

### Later

- [ ] Evaluate whether any public access path is worth the extra risk
- [ ] Add audit logging for operator actions

## Lane: Observability / Ops

### In Progress

- [ ] Define what app health means for the control center itself

### Next

- [ ] Add collector heartbeat status
- [ ] Add adapter error surfacing
- [ ] Add source-last-seen timestamps
- [ ] Add a clear stale-data warning in the UI

### Later

- [ ] Add structured logs
- [ ] Add export/debug bundle for incident review

## Lane: Testing / Verification

### In Progress

- [ ] Define smoke-test flows for the first usable build

### Next

- [ ] Create fixture inputs for tmux and OpenClaw session normalization
- [ ] Add backend tests for status derivation
- [x] Add basic tests
- [ ] Test phone layout on a real narrow viewport

### Later

- [ ] Add end-to-end test for private access behind Tailscale Serve

## Immediate Suggested Sequence

1. Scaffold backend and frontend.
2. Implement and reconcile the normalized session model.
3. Harden tmux discovery first because it is the clearest local source.
4. Inspect the local OpenClaw installation and add the first adapter for whatever state is actually available.
5. Ship a read-only mobile dashboard before spending time on controls.

## Blockers To Resolve Early

- Unknown OpenClaw local observability surface
- Unknown appetite for tailnet-only access
- Unknown minimum operator action set
- Unknown desired freshness model for tmux data

## Done

- [x] Read the project brief
- [x] Inspect the repo baseline
- [x] Inspect the implementation that appeared during the same session
- [x] Create `MISSION.md`
- [x] Create `ARCHITECTURE.md`
- [x] Create `TASKS.md`
- [x] Create `EXECUTION_LOG.md`
