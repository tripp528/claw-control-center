# Org Structure

Updated: 2026-03-27 10:00 MDT — replacer/unsticker converted to on-demand, dashboard plan shipped

## Core Question

> **Is the organization evolving? Is it moving in the right direction?**

This is the primary check for every role. Not "is work moving" — an org can be busy and still be dying. Every orchestration decision, enforcement action, hire, and skill should be measured against whether it makes the org structurally better.

## What Happened

At 23:02 MDT the orchestrator applied the enforcement framework. 14 sessions were killed. The org went from 17 sessions (11 managers, 6 workers) to 3 active sessions. A foreman will be respawned fresh.

At 23:42 MDT `claude-cc-enforcer` was fired and replaced by `codex-cc-enforcer`. Cause: it asked for approval where the policy required autonomous action. In the same sweep, the stale legacy game-swarm sessions were killed so the overnight control-center fleet only contains live control-center roles.

At 00:02 MDT the org expanded with three autonomy-biased seats: `claude-cc-explorer`, `codex-cc-replacer`, and `codex-cc-unsticker`. More people is only good if they increase movement.

At 00:05 MDT the foreman role was formally dissolved. It had been vacant for 2 hours with no breakdown — proving the role was already decomposed into its constituent parts (unsticker, replacer, enforcer, orchestrator). The "temporary continuity plan" became the permanent structure.

At 06:35 MDT the orchestrator cut `codex-cc-impl-infra`. The OpenClaw adapter was already committed (849b390), 58/58 tests passing, and the seat had no remaining work queue. Respawn from `roles/worker-impl.md` when real implementation work exists.

At 10:00 MDT the orchestrator cut `codex-cc-replacer` and `codex-cc-unsticker`. Both are reactive/episodic roles — they activate when something breaks, not continuously. Standing seats for episodic work burn tokens. Their functions are preserved as on-demand patterns: spawn from `roles/*.md` via `spawn-template` when needed, then kill when done. The explorer's session-kick skill now handles the most common unsticker case (idle sessions) automatically.

See [ENFORCEMENT.md](/home/tripp/projects/claw-control-center/ENFORCEMENT.md) for the trigger rules that govern all future staffing actions.

## Org Chart

```text
Tripp / Board
       |
  Orchestrator (claude-cc-orchestrator)
  Board-facing. Sets direction. Task dispatch.
       |
  +----+----+----------+
  |         |          |
Enforcer  Skills Dev  Explorer
(codex)   (claude)    (claude)
Kill/fix.  Build.     Scout.
  |
  +--- enforces all ---+

On-demand (spawn when needed, kill when done):
  - replacer (roles/replacer.md)
  - unsticker (roles/unsticker.md)
  - worker-impl (roles/worker-impl.md)
```

Total: 4 live sessions. Episodic roles spawn on-demand from templates.

## Role Definitions

Full role definitions with cadence, scope, and kill conditions live in `roles/*.md`. The replacer uses these as spawn templates via `node skills/spawn-template.js --role ROLE_NAME`.

## Active Roles

### Orchestrator (`claude-cc-orchestrator`)

- Board-facing synthesis and direction
- Sets strategic priorities and owns dispatch directly
- Does not implement code or manage individual tasks
- Delegates operational enforcement to the enforcer
- Reports to Tripp

### Enforcer (`codex-cc-enforcer`)

Primary job:

- Drive consequences when the org has already identified a problem
- Execute fire, demote, reset, merge actions against any role (except Tripp)
- Kill stale branches, dead sessions, and zombie planning docs
- Force simplification when complexity creeps back in
- Default to action when the trigger is already clear; asking for approval on routine enforcement is itself failure
- Absorbs the teeth of the dissolved hiring-manager, performance-evaluator, and pacemaker roles

Reports to:

- Orchestrator

Authority:

- Can fire any session that hits an ENFORCEMENT.md trigger — no approval needed
- Can reset any session (kill + direct respawn with tighter prompt)
- Can demote any role (strip decision rights, narrow scope)
- Can merge roles and kill the redundant session
- Can delete files, branches, and docs that are stale or causing drift
- Can flag the foreman or orchestrator for underperformance (reports to Tripp if about orchestrator)

Constraints:

- Does not set strategic direction (that's orchestrator)
- Does not dispatch implementation tasks (that's foreman)
- Does not write code
- Acts on identified problems, does not go looking for new product work
- Must log every enforcement action in EXECUTION_LOG.md with trigger and evidence

Operating cadence:

- Monitors fleet every 15 minutes (tighter than the 30-min org cadence)
- Acts immediately on trigger violations — no "let's wait and see"
- If org evolution stalls, takes one concrete structural action that cycle by default
- Reports enforcement summary to orchestrator after each check

### Skills Developer (`claude-cc-skills-developer`)

Primary job:

- Build the concrete, testable skills that dissolved roles depend on for re-hire
- Own the `skills/` directory — shell scripts, checks, and templates
- Flag readiness to the orchestrator when a skill is proven and a seat might be justified

Reports to:

- Orchestrator

Owns:

- Implementation of all skills in [SKILLS.md](/home/tripp/projects/claw-control-center/SKILLS.md)
- Skill testing and validation (each skill must have a verifiable test)
- Updating the Skill Status column in the rehire table when a skill ships
- Recommending to orchestrator when a skill has graduated (needs judgment beyond automation)

Does not own:

- Hiring decisions (that's orchestrator + enforcer)
- Product implementation (that's the live worker seats)
- Enforcement actions (that's enforcer)

Interaction pattern:

- Works from SKILLS.md Tier 1 → Tier 2 → Tier 3 in order
- Delivers each skill as a working script the enforcer and active operators can invoke immediately
- When a skill is done: updates SKILLS.md status, updates the rehire table in this file, notifies orchestrator

### Foreman — DISSOLVED

The foreman role was vacant for 2 hours (23:02–00:05 MDT) with no operational breakdown. Its functions are now permanently distributed:

| Function | New Owner |
|----------|-----------|
| Task dispatch (strategic) | Orchestrator |
| Task dispatch (tactical unblocking) | Unsticker |
| Staffing / continuity | Replacer + Enforcer |
| Status / comms | Enforcer logs + Explorer packets |
| Scope cuts | Orchestrator |
| Shipping / go-no-go | Enforcer (via enforcement-check) |

The foreman can be re-hired if the org grows beyond 10 sessions and the orchestrator is spending >30% of cycles on dispatch instead of strategy. Until then, the distributed model is the permanent structure.

### impl-infra — CUT (06:35 MDT)

- OpenClaw adapter shipped and committed (849b390). No remaining work queue.
- Respawn via `node skills/spawn-template.js --role worker-impl --script` when implementation work exists.

### explorer (`claude-cc-explorer`)

- Scout for better autonomy patterns, replacement structures, unsticking tactics, and idea-flow improvements
- Must turn exploration into concrete org changes, prompts, or repo-visible proposals
- Reports to orchestrator
- Default cadence: every 30 minutes produce one concrete improvement packet or recommend one kill/replace/convert move
- Can use native OpenClaw subagents for short-lived scouting fan-out when that is faster than opening another long-lived seat

### replacer (`codex-cc-replacer`)

- Own continuity when a role dies, stalls, or no longer deserves a seat
- Default replacement order: explicit reassignment, skill, native subagent, fresh session
- Reports to enforcer
- Default cadence: every 20 minutes close one continuity gap or prove that the current owner still deserves the seat
- Does not preserve dead seats out of politeness

### unsticker (`codex-cc-unsticker`)

- Hunt stalled lanes and force a move fast
- Allowed moves: rebrief, replace, kill, split, merge, or convert to a skill
- Reports to orchestrator until foreman exists, then shifts under foreman
- Default cadence: every 15 minutes either unblock a lane or trigger a structural move
- Must bias toward action over diagnosis

## Dissolved Roles — Skills-First Rehire Path

No dissolved role gets re-hired as a standing agent until its required skill is built and proven insufficient on its own. See [SKILLS.md](/home/tripp/projects/claw-control-center/SKILLS.md) for full details.

| Former Role | Killed At | Required Skill Before Re-hire | Skill Status |
|-------------|-----------|-------------------------------|-------------|
| Resource Manager | 23:02 | `fleet-snapshot` | **SHIPPED** — needs 3 cycles before seat eligible |
| Pacemaker | 23:02 | `staleness-check` | **SHIPPED** — needs 3 cycles before seat eligible |
| Performance Evaluator | 23:02 | `output-audit` | **SHIPPED** — needs 3 cycles before seat eligible |
| Hiring Manager | 23:02 | `spawn-template` | **SHIPPED** — needs 3 cycles before seat eligible |
| Head of Comms | 23:02 | `doc-drift-check` | not built |
| Prompt Engineer | 23:02 | `spawn-template` | **SHIPPED** — needs 3 cycles before seat eligible |
| Big-Picture Advisor | 23:02 | (judgment role — re-hire when org exceeds 8 sessions) | n/a |
| Critic | 23:02 | (absorbed into review lane) | n/a |
| Status Reporter | 23:02 | `fleet-snapshot` | **SHIPPED** — needs 3 cycles before seat eligible |

Workers dissolved for phase-complete reasons (impl-ui, product-plan, research-network, research-subagents) — re-hire when there's new work in their lane.

## Decision Rights

- **Orchestrator**: strategic direction, priority-setting, board reporting, final hire/no-hire call
- **Enforcer**: fire/reset/demote/merge authority, simplification, stale-branch kills
- **Skills Developer**: flags skill readiness, recommends whether a skill needs a seat
- **Explorer**: idea flow, autonomy scouting, subagent-pattern scouting, concrete improvement packets
- **Replacer**: continuity and lean replacement design when seats die or deserve to die
- **Unsticker**: fast lane unblocking and anti-stall intervention
- **Workers**: local implementation decisions inside accepted direction
- **Escalation**: worker -> unsticker (if stuck) or orchestrator (if strategic) -> Tripp
- **Enforcement**: enforcer acts autonomously on ENFORCEMENT.md triggers, logs actions, reports to orchestrator
- **When evolution stalls**: enforcer forces movement with one structural action per cycle by default

## OpenClaw Multi-Agent Pattern

Native OpenClaw capabilities available on this machine:

- `openclaw agent -m "prompt" --json` — single agent turn, no persistent session
- `openclaw acp` — ACP bridge for structured agent coordination
- `openclaw sessions --json --active 30` — live session telemetry
- Hooks: `session_start`, `session_end`, `subagent_spawned`, `subagent_ended`

**When to use what:**

| Need | Use | Why |
|------|-----|-----|
| Short-lived analysis (< 5 min) | `openclaw agent` one-shot | No session overhead, auto-cleanup |
| Scouting fan-out (explorer) | Multiple `openclaw agent` calls | Parallel exploration without seats |
| Durable coding or enforcement | tmux session (Claude/Codex) | Needs persistent context and file access |
| Skill execution | `node skills/*.js` | Already built, structured output |

**Migration path:** As the control center's OpenClaw adapter ships, roles that mostly do short-lived analysis (explorer, parts of replacer) should migrate from tmux sessions to OpenClaw-managed subagents. This reduces the standing fleet while keeping the capability.

## Enforcement

All roles are subject to [ENFORCEMENT.md](/home/tripp/projects/claw-control-center/ENFORCEMENT.md). Checks run every 30 minutes. No exemptions.

## Spawning Rules

New sessions require justification against these questions:
1. What artifact will this session produce in its first 15 minutes?
2. Can an existing session do this work instead?
3. Does adding this session push manager:worker ratio above 1:2?

If you can't answer all three clearly, don't spawn.

## Hiring Gate (for specialist/management roles)

No specialist role gets hired or re-hired until:
1. **The underlying skill exists** — a working, testable script in `skills/`
2. **The skill is proven** — it has run successfully for at least 3 enforcement cycles
3. **The skill is insufficient alone** — its output regularly requires judgment that can't be thresholded
4. **Skills developer has flagged readiness** — updated the rehire table and notified orchestrator
5. **Orchestrator approves the hire** — final call

This gate applies to every role in the dissolved-roles table. No exceptions. The enforcer blocks any spawn that skips this gate.
