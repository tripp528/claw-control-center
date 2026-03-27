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
- `lastActivityAgeMs`: exact staleness for sorting and thresholds
- `staleCaptureAgeMs`: age of the latest preview/log artifact
- `metric`: cpu, memory, latency, token, and heartbeat measurements
- `attentionScore`: sortable urgency score for the operator queue
- `attentionReasons`: compact machine-generated reasons for why the session needs attention
- `repeatedOutput`: whether recent output fingerprints have stopped changing across polls
- `interventionState`: `none` | `suggested` | `sent` | `acknowledged` | `escalated`
- `actionHints`: smallest safe next moves the UI can offer immediately
- `logs`: recent normalized events for quick inspection
- `continuity`: ownership continuity, handoff, and replacement metadata for the capability this session represents
- `relationships`: directional links to other sessions

## Continuity Shape

`continuity` should be capability-centered, not process-centered:

- `seatId`: stable identity for the responsibility even if the backing runtime changes
- `seatStatus`: `owned` | `handoff` | `replacement_pending` | `reassigned` | `skill_backed` | `subagent_backed` | `fresh_session` | `merged` | `dissolved`
- `capability`: short label for the function being preserved
- `currentOwner`: current session, skill, or operator carrying the capability
- `replacementPath`: `reassignment` | `skill` | `native_subagent` | `fresh_session` | `merge` | `kill`
- `reason`: why the continuity move was needed
- `requestedBy`: role, skill, or rule that initiated the move
- `handoffSummary`: compact "what the next owner needs" payload
- `handoffUpdatedAt`: timestamp of the latest usable handoff
- `predecessorIds`: prior sessions that held the seat
- `successorIds`: sessions, skills, or subagents now carrying it
- `continuityEvents`: latest continuity-state transitions for the detail view

## Rationale

- `status` answers health.
- `activityState` answers whether progress is actually happening.
- `hostStatus` avoids conflating machine availability with agent health.
- `attentionScore` gives the dashboard one default sort for "what needs action now?"
- `attentionReasons` explain urgency without forcing the operator to inspect logs first.
- `interventionState` makes handoffs and duplicated pokes visible.
- `continuity` makes ownership gaps and replacement decisions visible without requiring EXECUTION_LOG archaeology.
- `relationships` let the UI show foreman-worker trees without hardcoding source-specific logic.

## First API Direction

For v1, polling is enough. The Node service can expose:

- `GET /api/sessions`
- `GET /api/sessions/:id/logs`
- `GET /api/continuity`
- `GET /api/overview`

`GET /api/continuity` should prioritize decision support over raw events:

- open ownership gaps
- active handoffs
- recent replacement decisions
- stale handoff packets
- seats recommended for conversion to skills or native subagents

Realtime streaming can come later if polling proves too stale.
