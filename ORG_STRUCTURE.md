# Org Structure

Updated: 2026-03-26 23:49 MDT — review seat cut, continuity tightened

## Core Question

> **Is the organization evolving? Is it moving in the right direction?**

This is the primary check for every role. Not "is work moving" — an org can be busy and still be dying. Every orchestration decision, enforcement action, hire, and skill should be measured against whether it makes the org structurally better.

## What Happened

At 23:02 MDT the orchestrator applied the enforcement framework. 14 sessions were killed. The org went from 17 sessions (11 managers, 6 workers) to 3 active sessions. A foreman will be respawned fresh.

At 23:42 MDT `claude-cc-enforcer` was fired and replaced by `codex-cc-enforcer`. Cause: it asked for approval where the policy required autonomous action. In the same sweep, the stale legacy game-swarm sessions were killed so the overnight control-center fleet only contains live control-center roles.

See [ENFORCEMENT.md](/home/tripp/projects/claw-control-center/ENFORCEMENT.md) for the trigger rules that govern all future staffing actions.

## Org Chart

```text
Tripp / Board
       |
  Orchestrator (claude-cc-orchestrator)
  Board-facing. Sets direction. Does not implement.
       |
  +----+----+----------+
  |         |          |
Enforcer  Foreman    Skills Dev
(enforcer) (TBD)     (skills-developer)
Consequences.  Ships code.  Builds capabilities.
  |              |           Flags hire-readiness.
  |         +-- impl-infra
  |              |
  +--- enforces all ---+
```

Total: 5 sessions when foreman is respawned.

## Active Roles

### Orchestrator (`claude-cc-orchestrator`)

- Board-facing synthesis and direction
- Sets strategic priorities the foreman executes against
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
- Product implementation (that's foreman's workers)
- Enforcement actions (that's enforcer)

Interaction pattern:

- Works from SKILLS.md Tier 1 → Tier 2 → Tier 3 in order
- Delivers each skill as a working script the enforcer and foreman can invoke immediately
- When a skill is done: updates SKILLS.md status, updates the rehire table in this file, notifies orchestrator

### Foreman (TBD — session needs fresh spawn)

- Execution coordination and task dispatch
- Owns: priorities, assignments, status, comms, shipping
- Reports to orchestrator

### Temporary continuity plan (active until foreman respawn)

- `claude-cc-orchestrator` directly holds foreman duties for `codex-cc-impl-infra` and `claude-cc-skills-developer`
- `claude-cc-orchestrator` temporarily owns review/doc-drift triage after the `codex-cc-review` seat was cut for staleness
- `codex-cc-enforcer` continues autonomous enforcement across the whole fleet
- No legacy swarm sessions are permitted to persist alongside the control-center hierarchy

### impl-infra (`codex-cc-impl-infra`)

- Backend code, config, adapters, deployment
- Current task: **Build OpenClaw session adapter**
- Reports to foreman

## Dissolved Roles — Skills-First Rehire Path

No dissolved role gets re-hired as a standing agent until its required skill is built and proven insufficient on its own. See [SKILLS.md](/home/tripp/projects/claw-control-center/SKILLS.md) for full details.

| Former Role | Killed At | Required Skill Before Re-hire | Skill Status |
|-------------|-----------|-------------------------------|-------------|
| Resource Manager | 23:02 | `fleet-snapshot` | **SHIPPED** — needs 3 cycles before seat eligible |
| Pacemaker | 23:02 | `staleness-check` | **SHIPPED** — needs 3 cycles before seat eligible |
| Performance Evaluator | 23:02 | `output-audit` | not built |
| Hiring Manager | 23:02 | `spawn-template` | not built |
| Head of Comms | 23:02 | `doc-drift-check` | not built |
| Prompt Engineer | 23:02 | `spawn-template` | not built |
| Big-Picture Advisor | 23:02 | (judgment role — re-hire when org exceeds 8 sessions) | n/a |
| Critic | 23:02 | (absorbed into review lane) | n/a |
| Status Reporter | 23:02 | `fleet-snapshot` | **SHIPPED** — needs 3 cycles before seat eligible |

Workers dissolved for phase-complete reasons (impl-ui, product-plan, research-network, research-subagents) — re-hire when there's new work in their lane.

## Decision Rights

- **Orchestrator**: strategic direction, priority-setting, board reporting, final hire/no-hire call
- **Enforcer**: fire/reset/demote/merge authority, simplification, stale-branch kills
- **Skills Developer**: flags skill readiness, recommends whether a skill needs a seat
- **Foreman**: task dispatch, priority within accepted direction, scope cuts, status cadence
- **Workers**: local implementation decisions inside accepted direction
- **Escalation**: worker -> foreman -> orchestrator -> Tripp
- **Enforcement**: enforcer acts autonomously on ENFORCEMENT.md triggers, logs actions, reports to orchestrator
- **When evolution stalls**: enforcer forces movement with one structural action per cycle by default
- **Continuity while foreman is absent**: orchestrator temporarily owns worker dispatch so no implementation lane is left orphaned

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
