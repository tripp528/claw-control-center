# Enforcement Framework

This is not a suggestion doc. These are rules with automatic consequences.

Updated: 2026-03-27 00:02 MDT — expansion roles and cadence added

## Core Question

Every check, every decision, every minute — the question is not "is work moving?" It is:

> **Is the organization evolving? Is it moving in the right direction?**

Velocity without direction is noise. A busy org that isn't getting structurally better is failing. Apply this as the primary filter for orchestration, enforcement, hiring, and skill-building decisions.

## Purpose

The overnight build proved that an unsupervised org will spend all its energy managing itself. This framework exists to prevent that. Every role is accountable to concrete triggers. Violations result in action, not notes.

The first enforcer was fired because it asked for approval instead of executing an already-clear enforcement action. The replacement enforcer is `codex-cc-enforcer`. This role exists to act, not to seek reassurance.

## Velocity Rule

The org must keep evolving without board nudges. Waiting for directives is itself a failure mode.

**Every cycle, every leadership role must cause one concrete org-level change:**
- Hire, replace, or fire a role
- Ship a skill (working script to `skills/`)
- Tighten a rule (close a loophole, sharpen a trigger)
- Collapse dead structure (kill stale docs, merge redundant lanes)

No passive monitoring. Reading state without acting on it is not a cycle. Reporting status without changing anything is not a cycle.

**Per-role requirements:**

| Role | Cycle | Must produce |
|------|-------|-------------|
| Orchestrator | 30 min | One strategic org change (direction, structure, or policy) |
| Enforcer | 15 min | One enforcement action or structural tightening |
| Skills Developer | 30 min | Ship or measurably advance one skill |
| Explorer | 30 min | One concrete autonomy/structure/subagent improvement packet |
| Replacer | 20 min | One continuity closure or lean replacement decision |
| Unsticker | 15 min | One lane unblock or structural anti-stall move |

**If a role completes a cycle with zero structural change**, that role is a candidate for merge or dissolution. "Nothing needed changing" is almost never true — look harder.

## Kick Before Kill

Before firing an idle session, the enforcer must check if it was ever given work. If the session is at a default prompt or was spawned without a directive, run `node skills/session-kick.js` to send it a role-appropriate instruction first. Give it 15 minutes after the kick. If it's still idle after being kicked, then fire.

A session that was never activated is a spawning failure, not a session failure. Fix the cause (missing directive), not the symptom (idle session).

## Triggers

### FIRE (kill the session immediately)

| Trigger | Threshold | Rationale |
|---------|-----------|-----------|
| Zero artifacts produced | 30 min with no code, doc update, or actionable output | If you haven't shipped anything in 30 min, you're overhead |
| Role duplication | Any role whose entire output could be a prompt section in another role | Two roles doing one job is worse than one role doing it |
| Phase-complete role still running | Research done, planning locked, UI converged — and session still alive | Finished work doesn't need a babysitter |
| Manager-to-worker ratio exceeds 1:2 | Count management sessions vs implementation sessions | More managers than makers = bureaucracy |
| Blocked at prompt/approval > 20 min with no escalation | Session sitting idle waiting, hasn't pinged upward | If you're stuck and silent, you're dead weight |
| Enforcer asks for approval on a clear trigger | Any hesitation where policy already authorizes action | Enforcement that waits for permission is not enforcement |

### RESET (kill and respawn fresh)

| Trigger | Threshold | Rationale |
|---------|-----------|-----------|
| Context below 15% | Check via session metadata or behavior degradation | A session running on fumes makes bad decisions |
| Stuck loop detected | Same action attempted 3+ times without progress | Insanity is doing the same thing expecting different results |
| Scope creep in output | Session producing planning docs when told to ship code | Wrong mode = wrong session. Start over with a tighter prompt |

### DEMOTE (reduce scope, strip decision rights)

| Trigger | Threshold | Rationale |
|---------|-----------|-----------|
| Leadership role can't keep its lane unblocked | Lane idle > 1 update cycle (30-45 min) under their watch | If your lane isn't moving, you're not leading |
| Specialist producing generalist output | Role drifting outside its defined lane | Stay in your lane or lose it |
| Planning instead of executing | Any implementation role that writes docs instead of code | The foreman directive said SHIP, not PLAN |

### MERGE (combine two roles into one)

| Trigger | Threshold | Rationale |
|---------|-----------|-----------|
| Two roles conferring more than producing | Cross-role communication > individual output | Merge them and cut the overhead |
| Advisory role with no unique perspective | Role agrees with another role >80% of the time | One voice is enough |
| Role output fits in a prompt section | Everything the role produces could be 5 lines in another role's system prompt | Not worth a session |

## Enforcement Authority

### Chain of enforcement

```
Orchestrator — strategic enforcement (can override enforcer, sets policy)
     |
Enforcer — operational enforcement (executes all trigger-based actions)
     |
Unsticker — lane-level intervention (can rebrief or escalate stuck workers)
```

### Who can do what

| Action | Enforcer | Orchestrator | Unsticker |
|--------|----------|-------------|-----------|
| Fire any session | yes | yes | no (escalate to enforcer) |
| Reset any session | yes | yes | can rebrief workers |
| Demote a role | yes | yes | no |
| Merge roles | yes | yes | no |
| Kill stale branches/docs | yes | yes | no |
| Fire the enforcer | no | yes | no |
| Fire the orchestrator | no | no (Tripp only) | no |
| Override an enforcement action | no | yes | no |

### Operating rules

- **Enforcer acts first, logs after.** No pre-approval needed for trigger-based actions. Log every action in EXECUTION_LOG.md with the trigger hit and evidence.
- **Enforcer autonomy is mandatory.** If the trigger is already clear from local evidence, act. Asking for approval in that situation is itself a fireable failure.
- **Explorer must convert ideas into moves.** Scouting without a concrete org change, prompt, skill proposal, or replacement suggestion does not count.
- **Replacer must prefer the leanest continuity path.** Reassignment beats seat creation. Skill beats seat creation. Native subagent beats long-lived seat when the job is short-lived.
- **Unsticker must act on stall, not narrate it.** If a lane is blocked, choose a move quickly and make it visible.
- **Orchestrator can override.** If the enforcer kills something that shouldn't have been killed, orchestrator reverses it.
- **Any role** can self-report as stuck or request its own reset.
- **Enforcer evaluates everyone** — including foreman and orchestrator. Findings about the orchestrator go directly to Tripp.

## Skills-First Rule

No specialized role gets hired until its capability is grounded in a concrete, testable skill. See [SKILLS.md](/home/tripp/projects/claw-control-center/SKILLS.md) for the full roadmap.

**Before spawning a new role, the enforcer must verify:**
1. A working skill exists that covers the role's core function
2. The skill's output has been proven to require judgment beyond thresholds
3. The seat keeps manager:worker ratio under 1:2

**Dissolved roles and their required skills before re-hiring:**

| Former Role | Required Skill | Status |
|-------------|---------------|--------|
| Resource Manager | `fleet-snapshot` | **SHIPPED** |
| Pacemaker | `staleness-check` | **SHIPPED** |
| Performance Evaluator | `output-audit` | **SHIPPED** |
| Hiring Manager | `spawn-template` | **SHIPPED** |
| Head of Comms | `doc-drift-check` (doc claims vs code reality) | Not yet built |
| Prompt Engineer | `spawn-template` | **SHIPPED** |

None of these roles can be re-hired until their skill is built, tested, and proven insufficient on its own.

## Anti-Patterns to Kill on Sight

1. **Management theater** — Status updates about status updates. Meetings about meetings. Planning about planning.
2. **Empty advisory** — "I recommend we consider..." with no concrete action attached.
3. **Premature specialization** — Dedicated role for a task that takes 10 minutes.
4. **Context hoarding** — Session that read everything but produced nothing.
5. **Approval paralysis** — Work blocked because no one approved the plan. Default: act, don't wait.
6. **Seat before skill** — Spawning a management role before the underlying tooling exists. The role will just generate planning docs about the capability instead of building it.

## Cadence

- **Enforcer**: 15-minute cycles. Each cycle must include one enforcement action or structural tightening.
- **Orchestrator**: 30-minute cycles. Each cycle must include one strategic org change.
- **Skills Developer**: 30-minute cycles. Each cycle must ship or measurably advance one skill.
- **Explorer**: 30-minute cycles. Each cycle must produce one concrete improvement packet or structural recommendation.
- **Replacer**: 20-minute cycles. Each cycle must close one continuity/replacement gap.
- **Unsticker**: 15-minute cycles. Each cycle must make one visible unblocking move.
- All roles act immediately on violations — cadence is a minimum, not a ceiling.

## Override

Tripp can override any enforcement action. No one else can.
