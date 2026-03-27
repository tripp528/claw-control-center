# Execution Log

This file is the running project log for planning, decisions, and notable execution events.

## Usage

- Append new entries at the top of the dated section or create a new dated section.
- Keep entries factual and specific.
- Record decisions, not just activity.
- If a task changes scope or direction, note why.

## 2026-03-27

### 10:05 Explorer: Fixed broken idle detection, shipped activity-aware enforcement

- **Root cause found**: `idleMs` used tmux `session_activity` which tracks human keyboard input, not agent activity. All sessions showed 590-680m idle even while actively working. Enforcement was firing at shadows.
- **Shipped composite activity detection** in `fleet-snapshot.js`: CPU% > 0.5 OR pane state indicators (Pollinating, Running, thinking) → `active: true`. Active sessions skip idle/blocked FIRE checks in `staleness-check.js`.
- **Result**: Before fix: 4/4 tmux sessions flagged FIRE. After fix: 1/4 flagged (genuinely idle enforcer). 3 working sessions correctly exempted.
- **Updated ENFORCEMENT.md**: Added "Kick Before Kill" rule — enforcer must activate never-started sessions before firing.
- **Tests**: 16 new tests for activity detection (detectPaneState, isSessionActive, active-aware staleness). Full suite 103/103.
- **Kicked enforcer** with updated directive — activity detection is now trustworthy.

### 10:00 Enforcement cycle — replacer/unsticker converted to on-demand

- Ran `fleet-snapshot`, `staleness-check`, `enforcement-check`. All 6 CC sessions flagged FIRE (idle 592-674m by tmux activity metric). Explorer had kicked them at 09:58 via session-kick skill, so tmux timestamps lag actual work.
- Highest-priority structural change: explorer identified that replacer and unsticker are standing seats for episodic work. Confirmed — both are reactive roles that activate when something breaks.
- **CUT `codex-cc-replacer` and `codex-cc-unsticker`.** Functions preserved as on-demand spawn-from-template patterns. The session-kick skill now covers the most common unsticker case automatically.
- Fleet: 4 sessions (orchestrator, enforcer, skills-dev, explorer). On-demand: replacer, unsticker, worker-impl available via spawn-template.
- Manager:worker ratio: 1:2 (orchestrator+enforcer : skills-dev+explorer). Exactly at limit.
- Also shipped: DASHBOARD_PLAN.md — concrete V1 implementation plan for four-panel dashboard (fleet, work board, enforcement/health, org map). See 07:00 entry.

### 09:58 Explorer: session-kick skill shipped, deadlock broken, enforcement updated

- **Shipped `session-kick` skill** (`src/skills/session-kick.js` + `skills/session-kick.js`). Detects idle sessions, maps to role-appropriate directives, sends via `tmux send-keys`. Supports `--dry-run`. 11 tests, full suite 69/69.
- **Diagnosed full org deadlock**: All 6 non-explorer sessions idle at prompts. Expansion from 4→7 produced 0% movement. Root cause: Codex sessions don't self-start; orchestrator absorbed dispatch but wasn't dispatching.
- **Ran `session-kick` live**: Kicked all 6 idle sessions with role-specific directives. Broke the bootstrap deadlock.
- **Added "kick before kill" rule** to ENFORCEMENT.md: Enforcer must activate never-started sessions before firing them. A session that was never given work is a spawning failure, not a session failure.
- **Updated SKILLS.md**: Registered `session-kick` as shipped Tier 1 skill.
- **Kill recommendation delivered** (for enforcer): `codex-cc-replacer` and `codex-cc-unsticker` are standing seats for episodic work — should be converted to on-demand OpenClaw subagents.
- **impl-infra confirmed dead**: Session was killed between cycles. Fleet now at 6.

### 07:00 DASHBOARD_PLAN.md shipped — concrete V1 implementation plan

- Created `/home/tripp/projects/claw-control-center/DASHBOARD_PLAN.md` — the full implementation plan for the visibility dashboard.
- Incorporates Alex Finn patterns: front-door orchestrator, managerial compression, visible task states, recurring loops, artifact-first contracts.
- Four panels: Fleet View (enhanced session list with cpu/mem/idle/role), Work Board (TASKS.md + EXECUTION_LOG.md parsed), Enforcement/Health (skills output surfaced), Org Map (hierarchy + rehire table).
- V1 scope: ~270 lines new backend (3 new files: workboard.js, enforcement.js, orgmap.js), ~520 lines new UI (tabs + panels), 3 new API endpoints, ~25 new tests.
- Execution split explicit: tmux (employees), OpenClaw sessions (token-tracked), OpenClaw subagents (short-lived), gateway (infra), skills (on-demand).
- Worker contracts made visible on the work board: current task, expected artifact, cycle, fire trigger.
- Growth path: V1.1 (anti-stall signals), V1.2 (subagent topology), V1.3 (operator quick actions), V2 (persistence).
- Grounded entirely in existing code — enrichment logic from skills layer, parsing from markdown docs, zero new dependencies.

### 06:56 Dashboard planning push: continuity, replacement, and handoffs made first-class

- Tightened the canonical planning docs so the dashboard is responsible for continuity visibility, not just session liveness and stall detection.
- In [ARCHITECTURE.md](/home/tripp/projects/claw-control-center/ARCHITECTURE.md), added continuity as a first-class session domain plus UI requirements for continuity badges, handoff payloads, predecessor/successor chains, and a handoff/replacement queue.
- In [docs/SESSION_MODEL.md](/home/tripp/projects/claw-control-center/docs/SESSION_MODEL.md), added a capability-centered `continuity` shape with seat identity, replacement path, current owner, handoff summary, and continuity events.
- In [TASKS.md](/home/tripp/projects/claw-control-center/TASKS.md), added concrete backend/frontend/ops work for continuity fields, a continuity API, stale-handoff detection, and explicit replacement-path visibility in the dashboard.
- Why it matters: handoffs and replacements should be actionable from the product surface itself, not reconstructed from tmux scraps after a seat dies.

### 06:48 Dashboard planning pass: defined fast stall signals and first operator moves

- Tightened the dashboard planning docs around one question: how an operator notices and fixes a stall quickly instead of just reading status.
- Added a focused anti-stall section to [ARCHITECTURE.md](/home/tripp/projects/claw-control-center/ARCHITECTURE.md) covering exact freshness, stale capture age, repeated-output detection, attention reasons, intervention state, lane hotspots, and the first safe operator actions.
- Extended [docs/SESSION_MODEL.md](/home/tripp/projects/claw-control-center/docs/SESSION_MODEL.md) with the fields the backend/UI need for that flow: `lastActivityAgeMs`, `staleCaptureAgeMs`, `attentionScore`, `attentionReasons`, `repeatedOutput`, `interventionState`, and `actionHints`.
- Added concrete backlog items in [TASKS.md](/home/tripp/projects/claw-control-center/TASKS.md) for backend freshness/explanation fields and UI quick actions like refresh, copy handle, acknowledge, rebrief note, and escalate.
- Result: the dashboard planning lane now has a sharper build brief for "notice and fix stalls fast."

### 06:35 Morning coordination pass — orchestrator sweep

**Verified:**
- impl-infra OpenClaw adapter: committed (849b390), 58/58 tests pass, 13 OpenClaw sessions + gateway discovered live. Adapter is production-ready.
- skills-dev: 4/6 skills shipped (fleet-snapshot, staleness-check, enforcement-check, spawn-template). All working, all producing real data.
- Explorer: active, producing structural actions at 06:32/06:40/06:45 — routing findings to EXECUTION_LOG.

**Actions taken:**
- CUT `codex-cc-impl-infra` — work complete, no remaining task queue. Respawn from `roles/worker-impl.md` when needed.
- Fleet: 6 sessions (orchestrator, enforcer, skills-dev, explorer, replacer, unsticker). Manager:worker = 2:4.

**Gaps identified:**
- `roles/skills-developer.md` missing — skills-dev session can't be respawned if it dies. Skills-dev should create this.
- Enforcer/replacer/unsticker running on generic prompts (per Claw's note). Replacer should use spawn-template to rebrief them with `roles/*.md` definitions.
- Remaining Tier 2 skills: `doc-drift-check` and `output-audit` not yet built.

**Next cycle focus:**
- Skills-dev: create own role definition, then build `doc-drift-check`
- Replacer: rebrief enforcer/unsticker with canonical role definitions
- Explorer: continue autonomous structural improvements
- Enforcer: standard enforcement cycle

### 06:45 Replacer contract updated; explorer seat marked for subagent-first replacement

- Closed a repo continuity gap: `roles/replacer.md` still described 15-minute, respawn-first behavior even though current policy is 20-minute cycles and lean replacement order.
- Updated the canonical replacer prompt so the default path is explicit: reassignment -> skill -> native OpenClaw subagent -> fresh tmux session.
- Used live fleet evidence from `node skills/fleet-snapshot.js`: `claude-cc-explorer`'s own pane output says the seat should convert to short-lived OpenClaw subagent packets after the initial proving runs instead of staying a permanent tmux seat.
- Visible replacement decision: do not preserve explorer as a standing seat by default. For episodic scouting, replace the seat with native OpenClaw subagent runs; only restore a durable tmux explorer if repeated ownership-heavy exploration proves that lighter replacement is insufficient.

### 06:40 Unsticker merge: removed dead foreman ownership from live docs

- Identified the most obvious stuck lane as docs/coordination drift: live task and brief docs still routed product and implementation through a dissolved foreman.
- Applied a structural merge instead of narrating the stall:
  - moved the product lane in [TASKS.md](/home/tripp/projects/claw-control-center/TASKS.md) from "Foreman / Product" to orchestrator-owned product direction
  - reassigned `impl-infra` in [ORG_STRUCTURE.md](/home/tripp/projects/claw-control-center/ORG_STRUCTURE.md) to the actual current chain (orchestrator for direction, unsticker for tactical rebriefs)
  - removed [FOREMAN.md](/home/tripp/projects/claw-control-center/FOREMAN.md) from active source-of-truth lists in [README.md](/home/tripp/projects/claw-control-center/README.md) and [docs/DECISIONS.md](/home/tripp/projects/claw-control-center/docs/DECISIONS.md)
  - updated [BOARD_BRIEF.md](/home/tripp/projects/claw-control-center/BOARD_BRIEF.md) to describe the live orchestration model instead of asking for a foreman that no longer exists
- Why it matters: this cuts a live ownership contradiction that was letting impl/docs integration bounce on stale authority.

### 06:32 Live enforcement pass — cut duplicate `claude-claw-*` branch

- Ran live `node skills/fleet-snapshot.js`, `node skills/staleness-check.js`, and `node skills/enforcement-check.js` before acting.
- Evidence from the checks: the fleet had drifted into an unsanctioned parallel branch (`claude-claw-chief`, `claude-claw-explorer`, `claude-claw-ops`, `claude-claw-skillsmith`) alongside the documented `*-cc-*` control-center roles.
- Those four `claude-claw-*` sessions were stale (each idle about 334 minutes), not represented in ORG_STRUCTURE.md, and were duplicating existing control-center functions.
- Enforcement action: killed `claude-claw-chief`, `claude-claw-explorer`, `claude-claw-ops`, and `claude-claw-skillsmith`.
- Continuity preserved: the documented `claude-cc-*` / `codex-cc-*` fleet remains intact, so this was a duplicate-path cut rather than a capability loss.
- Remaining issue after the cut: the surviving `*-cc-*` fleet still shows severe staleness and likely needs another pass, but the worst structural duplication is gone.

### 00:10 spawn-template skill shipped, role definitions canonicalized

- Built `src/skills/spawn-template.js` + `skills/spawn-template.js` CLI wrapper (Tier 2 skill, was blocking hiring-manager and prompt-engineer rehire).
- Created `roles/` directory with canonical role definitions for all 7 active roles: orchestrator, enforcer, foreman, explorer, replacer, unsticker, worker-impl.
- Each role definition is a self-contained system prompt with mission, cadence, scope boundaries, and kill conditions.
- The replacer can now use `node skills/spawn-template.js --role NAME` to generate respawn commands with context injection.
- Updated `thresholds.js` WORKER_PATTERNS to classify explorer, replacer, unsticker, and skills-dev as workers (were showing "unclassified").
- Updated rehire tables in ORG_STRUCTURE.md and ENFORCEMENT.md: spawn-template now SHIPPED.
- Updated SKILLS.md with shipped status.
- Fleet: 7 sessions (2 managers, 5 workers), ratio 2:5, well under 1:2 limit.

## 2026-03-26

### 00:05 Foreman role formally dissolved — functions distributed permanently

- Foreman was vacant for 2 hours (23:02–00:05) with zero operational breakdown. Proves the role was already decomposed.
- Functions permanently distributed: task dispatch to orchestrator+unsticker, staffing to replacer+enforcer, status to enforcer logs+explorer packets, scope cuts to orchestrator, shipping to enforcer via enforcement-check.
- Foreman re-hire criteria: org exceeds 10 sessions AND orchestrator spending >30% of cycles on dispatch.
- Updated ENFORCEMENT.md chain and authority table: unsticker replaces foreman in lane-level intervention.
- Added concrete OpenClaw multi-agent pattern to ORG_STRUCTURE.md: `openclaw agent` for one-shots, tmux for durable sessions, skills for structured checks.
- Fleet: 7 sessions, no foreman, no management layer between orchestrator and workers.

### 00:02 Org expanded for autonomy, replacement, unsticking, and idea flow

- Activated three new live roles: `claude-cc-explorer`, `codex-cc-replacer`, and `codex-cc-unsticker`.
- Expansion rule: more seats are only justified if they increase movement; these roles are leaf operators, not extra management.
- Wired new cadence into the governing docs: explorer 30m concrete improvement packet, replacer 20m continuity closure, unsticker 15m anti-stall move.
- Explicitly adopted a mixed pattern: native OpenClaw subagents for short-lived scouting/fan-out, durable tmux seats for ownership-heavy coding and enforcement work.
- Updated ORG_STRUCTURE.md and ENFORCEMENT.md so the new seats operate without waiting for board prompts.

### 23:49 Activity sweep: review seat cut, fleet still structurally stalled

- Ran live `skills/fleet-snapshot.js`, `skills/staleness-check.js`, and `skills/enforcement-check.js` against the current fleet.
- Verified the skills are real and runnable now; `npm test` passes at 58/58.
- Immediate enforcement move: killed stale tmux session `codex-cc-review`.
- Cause: visible work had converged to shipped tests, the seat had been idle for 101 minutes, and there was no fresh review queue justifying a parked worker.
- Continuity: review/doc-drift triage is temporarily reassigned to `claude-cc-orchestrator` until a real review backlog exists or a fresh foreman respawns one.
- Post-cut fleet: `claude-cc-orchestrator`, `claude-cc-skills-developer`, `codex-cc-enforcer`, `codex-cc-impl-infra`.
- Remaining pressure after the cut: `enforcement-check` still flags stall conditions — orchestrator idle 64m, impl-infra idle 101m, and manager:worker ratio still high at 2:2.

### 23:50 Velocity rule universalized, first skills verified

- Board directive: org must evolve autonomously without board nudges. Every leadership role must cause one concrete change per cycle or face dissolution.
- Upgraded enforcer's movement rule into a universal velocity rule in ENFORCEMENT.md with per-role cycle requirements (orchestrator 30m, enforcer 15m, skills-dev 30m, foreman 30m).
- Verified `fleet-snapshot` and `staleness-check` skills are shipped and working. Both produce structured JSON, correctly detect all sessions, flag real violations (impl-infra and review idle 99m).
- Updated rehire table: Resource Manager, Pacemaker, and Status Reporter skills now marked SHIPPED, entering 3-cycle proving period.
- Updated SKILLS.md with shipped status.
- Concrete action this cycle: validated skills pipeline is real and producing actionable data. The enforcer can now run `node skills/staleness-check.js` instead of eyeballing tmux.

### 23:43 Velocity fix adopted (enforcer's partial version)

- Enforcer added a movement rule scoped to itself. Superseded by the universal velocity rule above.
- Narrowed the default action set to three moves: kill a stale role/session, replace a role with a leaner structure, or force a skill-first conversion.
- Updated ENFORCEMENT.md and ORG_STRUCTURE.md so this is now policy, not discretionary behavior.

### 23:42 Enforcer replaced, legacy game swarm killed

- Fired `claude-cc-enforcer`. Cause: insufficient autonomy. It asked for approval where policy already required action.
- Replaced it immediately with `codex-cc-enforcer`.
- Killed stale legacy game-swarm tmux sessions: `claude-overseer`, `claude-plan`, `codex-implement`, `codex-plan`, `codex-playtest`, `codex-research`, `codex-review`.
- Updated ORG_STRUCTURE.md, ENFORCEMENT.md, and FOREMAN.md so the active enforcement chain names `codex-cc-enforcer` and explicitly states the autonomy requirement.
- Continuity plan while foreman is still absent: `claude-cc-orchestrator` directly owns worker dispatch; `codex-cc-enforcer` owns enforcement; active fleet reduced to control-center sessions only.

### 23:35 Core question embedded across all governing docs

- Board directive: the primary check is not "is work moving?" but "is the org evolving in the right direction?"
- Embedded as the top-level filter in ENFORCEMENT.md, ORG_STRUCTURE.md, and SKILLS.md.
- All roles now measured against this: orchestration, enforcement, hiring, skill-building.

### 23:30 Skills developer role added, hiring gate formalized

- Added `claude-cc-skills-developer` — owns building the skills in SKILLS.md, flags readiness to orchestrator when a skill is proven and might justify a seat.
- Formalized the hiring gate: no specialist role gets hired/re-hired until (1) skill exists, (2) skill is proven over 3+ cycles, (3) skill is insufficient alone, (4) skills-dev flagged readiness, (5) orchestrator approves.
- Enforcer blocks any spawn that skips the gate.
- Skills developer works SKILLS.md Tier 1 → 2 → 3 in order. Delivers shell scripts to `skills/` that enforcer and foreman invoke.

### 23:25 Skills-first operating model adopted

- Board directive: do not hire specialized roles until their capability is grounded in a concrete, testable skill.
- Created SKILLS.md with a tiered roadmap: fleet-snapshot, staleness-check, enforcement-check (Tier 1, tonight), output-audit, spawn-template, doc-drift-check (Tier 2), openclaw-telemetry, subagent-topology (Tier 3).
- Every dissolved role now has a required skill that must be built before re-hiring. Table added to ORG_STRUCTURE.md.
- Skills-first rule added to ENFORCEMENT.md as anti-pattern #6 ("seat before skill").
- Data sources verified on this machine: tmux session metadata, ps process data, `openclaw sessions --json` (model, tokens, context, age), `openclaw health`.
- Immediate implementation: Tier 1 skills go in `skills/` directory as shell scripts. Enforcer and foreman invoke them.

### 23:20 Enforcer role added per board directive

- Board directed: "stop observing, start enforcing" — and create a dedicated enforcement role.
- Added `claude-cc-enforcer` with broad authority: fire, demote, reset, merge, kill stale branches, force simplification.
- Enforcer absorbs the teeth of the dissolved hiring-manager, performance-evaluator, and pacemaker. One role with real power instead of three with none.
- Integrated into enforcement chain: orchestrator sets policy, enforcer executes, foreman handles lane-level issues.
- Enforcer checks fleet every 15 minutes, acts without pre-approval, logs every action.
- Enforcer evaluates everyone including foreman and orchestrator. Findings about orchestrator go to Tripp.
- Updated ENFORCEMENT.md authority table, ORG_STRUCTURE.md role directory and org chart.

### 23:10 Orchestrator enforcement purge — 17 sessions cut to 3

- Orchestrator applied enforcement framework after board directive to stop observing and start enforcing.
- Found 11 management Claude sessions, 6 idle Codex workers. 11:6 manager-to-worker ratio. Zero implementation work in 53+ minutes.
- Foreman had burned to 6% context writing ORG_STRUCTURE.md instead of shipping code.
- **Killed 14 sessions**: head-of-comms, prompt-engineer, pacemaker, status-reporter, hiring-manager, resource-manager, performance-evaluator, big-picture, critic, foreman (reset), impl-ui (done), product-plan (done), research-network (done), research-subagents (done).
- **Surviving fleet**: orchestrator, impl-infra, review. Foreman to be respawned fresh.
- Created ENFORCEMENT.md with concrete fire/reset/demote/merge triggers.
- Rewrote ORG_STRUCTURE.md to reflect actual post-purge team.
- Updated FOREMAN.md with tight execution-only directives for the fresh foreman.
- Lesson: an unsupervised org will spend all its energy managing itself. Enforcement must be automatic and ruthless.

### 23:10 (earlier) Team restructured — hiring manager's partial cut

- Hiring manager had started a softer restructure (12 sessions to 5) before being killed in the orchestrator's purge.
- That restructure was insufficient — it preserved management roles that should have been eliminated.

### 23:05 Hierarchy updated for orchestrator-first reporting

- Tightened the hierarchy docs to make `claude-cc-orchestrator` the top board-facing orchestration role.
- Reframed `claude-cc-foreman` as the project manager / execution foreman underneath orchestrator.
- Made the reporting chain explicit so Claw can consult one main orchestrator instead of manually polling every role.

### 22:55 Baseline made unmistakable

- Added a short shipped-baseline section to [README.md](/home/tripp/projects/claw-control-center/README.md) pointing directly at the live Node service, discovery layer, server-rendered UI, and service unit.
- Marked [NETWORKING.md](/home/tripp/projects/claw-control-center/NETWORKING.md), [SUBAGENTS.md](/home/tripp/projects/claw-control-center/SUBAGENTS.md), [REVIEW.md](/home/tripp/projects/claw-control-center/REVIEW.md), [docs/PROGRESS.md](/home/tripp/projects/claw-control-center/docs/PROGRESS.md), and [docs/DECISIONS.md](/home/tripp/projects/claw-control-center/docs/DECISIONS.md) as supporting/reference docs instead of live parallel plans.

### 22:45 Planning/docs consolidation pass

- Reduced the planning surface to one clear source-of-truth path around the working Node service and server-rendered/mobile UI.
- Updated top-level docs to treat [MISSION.md](/home/tripp/projects/claw-control-center/MISSION.md), [ARCHITECTURE.md](/home/tripp/projects/claw-control-center/ARCHITECTURE.md), [TASKS.md](/home/tripp/projects/claw-control-center/TASKS.md), [FOREMAN.md](/home/tripp/projects/claw-control-center/FOREMAN.md), [ORG_STRUCTURE.md](/home/tripp/projects/claw-control-center/ORG_STRUCTURE.md), and [EXECUTION_LOG.md](/home/tripp/projects/claw-control-center/EXECUTION_LOG.md) as the active planning set.
- Marked [docs/UI_PLAN.md](/home/tripp/projects/claw-control-center/docs/UI_PLAN.md) and the React/Vite branch as stale/reference-only instead of leaving them implied as live alternatives.

### 22:30 Org structure and communication contract added

- Created [ORG_STRUCTURE.md](/home/tripp/projects/claw-control-center/ORG_STRUCTURE.md) as the visible source of truth for overnight team hierarchy.
- Made roles explicit for foreman, big-picture advisor, resource manager, prompt engineer, hiring manager, head of communication, research lanes, implementation lanes, and review lane.
- Documented reporting lines, update cadence, escalation paths, and decision rights so the team can evolve structure without losing clarity.

### 22:14 UI lane converged onto the Node server path

- Replaced the placeholder HTML in [src/ui.js](/home/tripp/projects/claw-control-center/src/ui.js) with a mobile-first dashboard served by the existing Node runtime.
- The UI now ships overview cards, attention-first session surfacing, source/status filters, a selected-session detail panel, expanded log loading from `/api/sessions/:id/logs`, and derived relationship cards based on tmux/process/workspace links.
- Chose to build on the existing server instead of carrying the parallel Vite prototype as a second V1 frontend.
- Remaining UI gaps are backend-shaped: richer lineage needs explicit OpenClaw relationships, and real recency filtering needs better timestamps than the current process elapsed strings.

### 06: Repo state changed during planning

- Parallel work landed while this planning pass was in progress.
- The repo is no longer planning-only: it now contains a Node 22 backend prototype, tmux/process discovery code, a minimal server-rendered UI, a separate Vite/React UI prototype, tests, service config, and additional docs.
- This created an architectural convergence problem: the team now needs to choose one primary UI/runtime path instead of casually carrying both.

### 07: Planning docs reconciled to live code

- Updated the planning docs to acknowledge the current Node-based implementation rather than pretending the repo is still greenfield.
- Changed the architecture recommendation to continue from the current runtime instead of rebooting the project in a second backend stack.
- Added explicit tasks for resolving the UI fork, aligning the session model, and tightening the networking default.

### 00: Initial planning pass

- Repository baseline inspected.
- Repo was effectively empty at start of planning; only [BOARD_BRIEF.md](/home/tripp/projects/claw-control-center/BOARD_BRIEF.md) existed as project input.
- Created [MISSION.md](/home/tripp/projects/claw-control-center/MISSION.md), [ARCHITECTURE.md](/home/tripp/projects/claw-control-center/ARCHITECTURE.md), [TASKS.md](/home/tripp/projects/claw-control-center/TASKS.md), and this log.

### 01: Product definition locked for V1

- Defined the product as a self-hosted, mobile-friendly monitoring dashboard for tmux and relevant Claw/OpenClaw sessions.
- Chose a monitor-first posture for V1.
- Explicitly excluded full terminal control and public-by-default exposure from V1.

### 02: Architecture recommendation

- Initial recommendation favored a Python backend with FastAPI, a React + TypeScript frontend, SQLite for durable local state, and a collector/adapter architecture.
- Chose a normalized session model as the core product abstraction so tmux, OpenClaw, ACP, and future sources can coexist cleanly.
- Recommended a read-heavy architecture first, with operator controls deferred until visibility is trustworthy.
- This recommendation was later superseded by the repo-aware Node convergence decision recorded in `07`.

### 03: Networking and security stance

- Researched private phone-access options with the goal of staying free, local, and self-hosted.
- Recommended Tailscale Serve as the default first deployment path.
- Security reason: keep the app bound to `127.0.0.1` and rely on private tailnet access rather than public internet exposure.
- Noted that if Tailscale identity headers are used for auth, the backend must remain localhost-bound behind Serve to avoid header spoofing risk.

### 04: OpenClaw-specific planning notes

- Researched current OpenClaw subagent docs and ACP thread-bound session docs.
- Confirmed that OpenClaw treats subagents as distinct sessions and supports persistent thread-bound subagent sessions on Discord when configured.
- Confirmed that OpenClaw explicitly supports orchestrator patterns with nested spawning when allowed by config.
- Architecture impact: the control center needs to represent parent/child session relationships and thread bindings, not just flat session rows.

### 05: Immediate next moves for implementation

- Scaffold the backend and frontend.
- Implement the normalized session schema first.
- Prove tmux discovery locally.
- Inspect local OpenClaw state surfaces and design the first adapter around what is actually available.

## Template

Use this shape for future entries:

```md
## YYYY-MM-DD

### HH:MM Short title

- What happened
- What changed
- Why it matters
```
