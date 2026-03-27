# Mission

## Project

Claw Control Center is a self-hosted, mobile-friendly control center for monitoring AI work sessions running on Tripp's machine and nearby systems.

The product exists to answer one question quickly:

> "What is running right now, what is blocked, and where do I need to pay attention?"

## Problem

Right now, session state is fragmented across tmux panes, terminal windows, OpenClaw threads, Codex/Claude runs, and ad hoc mental bookkeeping. That is fine at small scale and terrible once multiple agents or sessions are running overnight.

The team needs one place to:

- see active tmux Claude/Codex sessions
- see relevant Claw/OpenClaw sessions, including spawned subagents where possible
- understand health, recency, and ownership at a glance
- use the system from a phone without exposing the machine recklessly
- coordinate overnight work without losing decisions in chat scrollback

## Product Definition

The first version is a read-heavy web dashboard with lightweight operator controls.

Core experience:

- A mobile-first web UI showing all important sessions in one place
- A live status board for tmux, OpenClaw, and related agent runtimes
- Session detail views showing identity, state, timestamps, logs/output snippets, and parent/child relationships
- A foreman view for the operator managing the work across lanes
- A simple execution log and task board tied to the project repo

## Primary Users

- Tripp as operator, reviewer, and person checking status from a phone
- A foreman/orchestrator role coordinating the night shift
- Human or agent workers who need a shared understanding of system state

## Goals

- Make session monitoring materially easier than inspecting tmux manually
- Support phone access safely enough for real use, not as an afterthought
- Stay free to build and free to run
- Prefer local and self-hosted infrastructure
- Be explicit about networking and security tradeoffs
- Treat OpenClaw subagents and ACP-backed coding sessions as first-class concepts in the design
- Keep planning, decisions, and nightly progress in-repo

## Non-Goals For V1

- Full terminal control or arbitrary shell access from the phone
- Multi-user RBAC beyond basic operator access patterns
- Public internet exposure by default
- Complex cloud orchestration
- Long-term analytics before core monitoring works

## Product Principles

- Monitor first, control second
- Default private, not public
- Mobile usability is a requirement, not polish
- Show hierarchy: foreman, session, subagent, worker
- Prefer reliable state over flashy realtime theater
- Keep the system debuggable with plain logs and inspectable local storage

## Success Criteria

V1 is successful when all of the following are true:

- Tripp can open the dashboard on his phone and identify active sessions in under 10 seconds
- The dashboard distinguishes healthy, idle, blocked, errored, and stale sessions
- tmux sessions and panes are represented clearly enough to replace manual checking for common cases
- Relevant OpenClaw sessions, including subagent context when available, show parent/child relationships
- The app is reachable privately without opening an unauthenticated public port
- The repo contains enough project docs that an overnight team can continue without re-deriving the plan

## Delivery Priorities

1. Establish a trustworthy session model and collector pipeline.
2. Prove safe private phone access.
3. Ship a mobile-first monitoring dashboard.
4. Add selective control actions only after visibility is solid.

## Scope For Tonight

The team should leave the night with:

- architecture locked well enough to build against
- networking posture chosen and documented
- implementation lanes broken down with a critical path
- a running execution log in the repo
- enough repo scaffolding to start building without product ambiguity

## Current Repo Reality

This repo did begin the planning pass effectively empty, with [BOARD_BRIEF.md](/home/tripp/projects/claw-control-center/BOARD_BRIEF.md) as the only starting artifact.

During the same night, parallel implementation work landed. As of 2026-03-26, the repo now also contains:

- a zero-dependency Node 22 backend/server prototype
- tmux and process discovery code
- a minimal server-rendered phone-friendly UI
- additional planning notes under [docs/PLAN.md](/home/tripp/projects/claw-control-center/docs/PLAN.md), [docs/SESSION_MODEL.md](/home/tripp/projects/claw-control-center/docs/SESSION_MODEL.md), and related files

The React/Vite branch is stale reference material, not an active product path.

That changes the mission from "plan from zero" to "keep one clear path around the working Node service and server-rendered/mobile UI without growing more planning branches than the project needs."
