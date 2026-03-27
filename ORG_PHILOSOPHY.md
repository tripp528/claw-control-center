# Org Philosophy

Lessons from the overnight build. The org grew to 17 sessions, collapsed to 3 after enforcement, and rebuilt lean. This doc preserves the ideas worth keeping — not the bloated org chart.

Updated: 2026-03-27

---

## The Core Problem

An unsupervised AI org will spend all its energy managing itself. The overnight session proved this empirically: 11 management sessions, 6 idle workers, zero implementation artifacts in 53+ minutes, and a foreman that burned to 6% context writing org docs instead of shipping code.

The fix is not "better management" — it's less management with harder consequences.

## The Top-Level Metric

**Is the org evolving in the right direction?**

Not "is work moving" — a busy org going nowhere is worse than a small org making structural progress. Every leadership cycle must produce one concrete change: a hire, a fire, a shipped skill, a structural simplification, or a rule tightening. "Nothing needed changing" is almost never true.

---

## Concepts That Survived

### Orchestrator / Foreman Split

**Problem it solves:** Strategy and execution are different cognitive modes. A single role that does both will either plan forever or execute without direction.

**How it works:**
- Orchestrator sets direction, reports to board, makes hire/no-hire calls. Does not write code or manage tasks.
- Foreman dispatches work, unblocks lanes, owns shipping. Does not set strategy.
- The split only makes sense when there are 3+ workers. Below that, one role can hold both.

### Enforcement Layer

**Problem it solves:** Consequences that require human intervention don't happen at 3am. Governance must be automatic.

**How it works:** One role (or script) with autonomous authority to fire, reset, demote, and merge — no pre-approval needed. Logs every action with trigger and evidence. Can be overridden by the board after the fact.

**Key triggers (from ENFORCEMENT.md):**
- Zero artifacts in 30 min → kill
- Manager:worker ratio > 1:2 → kill excess managers
- Context < 15% → reset
- Stuck loop (same action 3x) → reset
- Role duplication → merge
- Blocked at prompt > 20 min with no escalation → kill

**The enforcer that asks permission has already failed.** The first enforcer was fired for exactly this.

### Skills-First Hiring

**Problem it solves:** Specialist roles without underlying tooling just generate planning docs about the capability instead of building it. "Seat before skill" was the single biggest anti-pattern.

**How it works:**
1. Build the skill as a script that produces structured output
2. Prove it works for 3 enforcement cycles
3. Only hire a role when the skill's output regularly requires judgment beyond thresholds
4. The enforcer blocks any spawn that skips this gate

### Replacement Before Kill

**Problem it solves:** Killing a role with no replacement creates a gap. Sometimes the function matters even if the current holder doesn't.

**When to apply:** When the role's function is load-bearing (enforcement, worker dispatch) but the current session is burned out, stuck, or underperforming. Kill and immediately respawn with a tighter prompt. When the function is advisory or the workload is zero, just kill — no replacement.

---

## Functions Worth Preserving (as skills or mechanisms, not roles)

### Resource Visibility (`fleet-snapshot`)
**What it does:** Combines tmux + process + OpenClaw data into one JSON snapshot with idle time, CPU/MEM, context utilization, role classification.
**Status:** Shipped as `skills/fleet-snapshot.js`. Replaces the resource-manager and status-reporter roles entirely.

### Staleness Detection (`staleness-check`)
**What it does:** Flags sessions exceeding idle/blocked/context thresholds. Returns structured violation list.
**Status:** Shipped as `skills/staleness-check.js`. Replaces the pacemaker role entirely.

### Enforcement Sweep (`enforcement-check`)
**What it does:** Runs snapshot + staleness + ratio check + duplication detection. Returns action list.
**Status:** Shipped as `skills/enforcement-check.js`. The enforcer role invokes this every 15 minutes.

### Performance Evaluation (`output-audit` — not yet built)
**What it did as a role:** Tried to evaluate whether sessions were producing artifacts vs. just consuming context.
**What it should be as a skill:** Git log analysis per session, file modification timestamps, planning-vs-shipping ratio. Pure data — thresholds handle most cases. Only needs a role when evaluating 10+ sessions with nuanced judgment calls.

### Prompt Engineering / Hiring (`spawn-template` — not yet built)
**What it did as roles:** Hiring-manager decided when to spawn. Prompt-engineer crafted role definitions.
**What it should be as a skill:** A library of role prompts keyed by function (foreman, worker, reviewer, enforcer), each generating a complete spawn command with current context baked in. Hiring decisions are the orchestrator's job — the skill just makes them executable.

### Communication Verification (`doc-drift-check` — not yet built)
**What it did as a role:** Head-of-comms verified that docs matched reality.
**What it should be as a skill:** Automated comparison of doc claims vs. code state. Known drift patterns: config defaults, API surface, task checkboxes. A script catches 90% of drift; a role is overkill until the doc surface is large.

### OpenClaw Telemetry (`openclaw-telemetry` — not yet built)
**What it does:** Token consumption rates, model costs, context utilization %, session lifecycle tracking. Enriches fleet-snapshot with cost and burn-rate data.

### Subagent Topology (`subagent-topology` — not yet built)
**What it does:** Maps parent/child session relationships, detects orphaned subagents, detects runaway spawning. Depends on the OpenClaw adapter maturing first.

### Big-Picture / Critic
**What they did as roles:** Big-picture asked "are we solving the right problem?" Critic challenged assumptions.
**What should survive:** These are orchestrator responsibilities, not standalone roles. The orchestrator's cycle question — "is the org evolving in the right direction?" — subsumes both. A dedicated advisor seat is justified only above ~8 active sessions where the orchestrator can't hold the full picture.

### Explorer / Internet Scouting
**What it did:** Researched external options (networking, subagent architecture, tooling).
**What should survive:** Research is a task, not a role. Spawn a worker with a research prompt, get the deliverable, kill the session. The research phases (networking, subagents) are done — their output lives in NETWORKING.md and SUBAGENTS.md.

---

## Spawning Rules

Before creating any new session:
1. What artifact will it produce in its first 15 minutes?
2. Can an existing session do this work instead?
3. Does adding it push manager:worker ratio above 1:2?
4. If it's a specialist role — does the underlying skill exist and is it proven?

If you can't answer all four clearly, don't spawn.

## Anti-Patterns (Kill on Sight)

1. **Management theater** — status updates about status updates
2. **Empty advisory** — "I recommend we consider..." with no action attached
3. **Premature specialization** — dedicated role for a 10-minute task
4. **Context hoarding** — read everything, produced nothing
5. **Approval paralysis** — work blocked waiting for permission; default is act
6. **Seat before skill** — management role spawned before tooling exists

---

## When to Scale Back Up

The org should grow only when:
- A skill's output regularly requires judgment calls (not just threshold comparisons)
- The orchestrator or foreman is spending >20% of their time on a domain that could be delegated
- Adding the seat keeps manager:worker ratio under 1:2
- There's a concrete backlog of work that existing sessions can't absorb

Grow by one seat at a time. Prove it before adding another.
