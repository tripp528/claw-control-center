# Session Model

Status: active supporting reference. The canonical product/architecture path lives in [ARCHITECTURE.md](/home/tripp/projects/claw-control-center/ARCHITECTURE.md), and the live implementation must follow the Node service/API in `src/`.

## Purpose

Give the server-rendered/mobile UI one stable shape regardless of whether the source data comes from tmux, Codex, Claude, OpenClaw, or a host-side adapter.

## Core Fields

- `id`: stable unique identifier for the logical session
- `label`: short human-readable name
- `host`: machine name
- `hostStatus`: `online` | `degraded` | `unreachable`
- `role`: `foreman` | `worker` | `observer` | `external`
- `source`: `tmux` | `codex` | `claude` | `openclaw` | `service`
- `status`: `healthy` | `warning` | `offline`
- `activityState`: `active` | `idle` | `blocked` | `exited` | `error`
- `terminal`: backing tmux session/pane or equivalent runtime handle
- `workspace`: current working directory or job scope
- `owner`: human owner
- `model`: runtime/model label
- `summary`: one-line current purpose
- `lastActivity`: human-readable freshness indicator
- `metric`: cpu, memory, latency, token, and heartbeat measurements
- `logs`: recent normalized events for quick inspection
- `relationships`: directional links to other sessions

## Rationale

- `status` answers health.
- `activityState` answers whether progress is actually happening.
- `hostStatus` avoids conflating machine availability with agent health.
- `relationships` let the UI show foreman-worker trees without hardcoding source-specific logic.

## First API Direction

For v1, polling is enough. The Node service can expose:

- `GET /api/sessions`
- `GET /api/sessions/:id/logs`
- `GET /api/overview`

Realtime streaming can come later if polling proves too stale.
