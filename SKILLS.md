# Skills Roadmap

Updated: 2026-03-26 23:35 MDT

## Principle

**Skills first, seats second.** No standing agent role gets hired until its capability is grounded in a concrete, testable skill. A skill is a script, check, or artifact that produces structured output and can be verified independently.

Every skill on this roadmap should be evaluated against the core question: **does building this make the org evolve in the right direction?** A skill that adds capability without improving how the org operates is waste. Prioritize skills that give the org better self-awareness, tighter feedback loops, and faster course-correction.

A role earns a seat when:
1. The skill exists and works
2. The skill's output requires judgment that can't be encoded in thresholds
3. The volume of decisions exceeds what a periodic script can handle

Until then, the skill runs as a tool that existing roles (orchestrator, enforcer, foreman) invoke.

## Skill Registry

### Tier 1 — Build now (unblocks the enforcer and foreman)

#### `fleet-snapshot`

**Replaces:** resource-manager, status-reporter

What it does:
- Combines tmux session data + process data + OpenClaw session data into one structured snapshot
- Outputs: session name, type (claude/codex/openclaw), model, age, idle time, PID, CPU%, MEM%, context tokens, total tokens

Data sources (verified available on this machine):
- `tmux list-sessions -F '#{session_name}|#{session_created}|#{session_activity}'`
- `ps aux | grep -E 'claude|codex|openclaw'`
- `openclaw sessions --json` (gives model, modelProvider, contextTokens, totalTokens, inputTokens, outputTokens, ageMs)
- `openclaw health` (connectivity status)

Output format: JSON to stdout. Persisted snapshots written to `snapshots/` with timestamp filenames.

Test: run it, verify every cc- session appears with correct type and non-zero age.

**Status: SHIPPED.** `skills/fleet-snapshot.js` + `src/skills/fleet-snapshot.js`. Verified working — discovers all cc- sessions with idle time, CPU, MEM, context %, role classification. Supports `--persist` for snapshot files.

#### `staleness-check`

**Replaces:** pacemaker

What it does:
- Reads fleet-snapshot output
- Flags sessions exceeding idle thresholds from ENFORCEMENT.md
- Returns a list of (session, trigger_name, evidence, recommended_action)

Thresholds (from ENFORCEMENT.md):
- Idle > 30 min with zero artifacts → FIRE
- Blocked at prompt > 20 min → FIRE
- Context < 15% → RESET

Test: verify it correctly flags a session that's been idle 45 minutes.

**Status: SHIPPED.** `skills/staleness-check.js` + `src/skills/staleness-check.js` + `src/skills/thresholds.js`. Verified working — correctly flags idle workers (99m) and stale OpenClaw sessions (413m). Exit code 1 when violations found.

#### `enforcement-check`

**Replaces:** the manual enforcement sweep

What it does:
- Runs fleet-snapshot + staleness-check
- Counts manager:worker ratio
- Checks for role duplication (sessions with overlapping lane assignments)
- Returns a structured list of enforcement actions to take

Output: list of `{ action: FIRE|RESET|DEMOTE|MERGE, target: session_name, trigger: trigger_id, evidence: string }`

Test: with current fleet of 4 sessions (2 management, 2 workers), verify ratio check passes. Add a fake idle session, verify it gets flagged.

#### `session-kick`

**Replaces:** unsticker (the automated version of what unsticker does manually)

What it does:
- Reads fleet-snapshot output
- Identifies sessions idle > 5 minutes that match known roles
- Sends role-appropriate directives via `tmux send-keys`
- Supports `--dry-run` to preview without acting

Role directive map built in: orchestrator, enforcer, skills-developer, impl-infra, explorer, replacer, unsticker.

Output: JSON with target list, action taken (kicked/skip/dry-run), directives sent.

Test: verify role matching, idle threshold, gateway exclusion, boundary conditions. 11 tests.

**Status: SHIPPED.** `skills/session-kick.js` + `src/skills/session-kick.js`. Verified working — correctly detects idle sessions, maps roles to directives, supports dry-run. 11/11 tests passing. Full suite 69/69.

### Tier 2 — Build next (unblocks quality and staffing decisions)

#### `output-audit`

**Replaces:** performance-evaluator

What it does:
- Checks git log for commits per session (by author or commit message tags)
- Checks file modification times against session creation times
- Calculates: artifacts per session, time since last artifact, planning-vs-shipping ratio

Test: verify it correctly identifies which sessions have produced code vs only docs.

**Status: SHIPPED.** `skills/output-audit.js` + `src/skills/output-audit.js`. Classifies all changed files (committed + uncommitted) as code/test/doc/other. Reports shipping% (code+test vs docs), commits per window, time since last commit, uncommitted work breakdown. Use `--hours=N` for custom window (default 6h). Exit code 1 when shipping% < 50. 16 tests passing.

Graduates to a role when: the org is large enough that continuous evaluation across 10+ sessions needs dedicated attention.

#### `spawn-template`

**Replaces:** hiring-manager, prompt-engineer

What it does:
- Library of role prompts keyed by function (foreman, worker, reviewer, enforcer)
- Each template includes: role definition, current tasks, enforcement rules, fleet state
- Generates a complete tmux+claude/codex spawn command

Templates needed:
- `foreman` — execution coordinator with tight anti-planning guardrails
- `worker-infra` — backend/adapter implementation
- `worker-review` — code audit and doc cleanup
- `enforcer` — enforcement checks with kill authority

Test: spawn a session from template, verify it starts with correct context.

**Status: SHIPPED.** `skills/spawn-template.js` + `src/skills/spawn-template.js` + `roles/*.md`. Templates for all active roles: orchestrator, enforcer, foreman, explorer, replacer, unsticker, worker-impl. Generates tmux spawn commands with role definition and optional context injection. Use `--list` to see roles, `--role NAME` for a specific template, `--script` for paste-ready commands.

Graduates to a role when: the org needs to make nuanced hiring decisions (split vs merge lanes, specialist vs generalist) that templates can't encode.

#### `doc-drift-check`

**Replaces:** head-of-comms (verification function)

What it does:
- Compares key claims in docs against code reality
- Known drift patterns to check:
  - ARCHITECTURE.md bind address claim vs `src/config.js` actual default
  - TASKS.md checkbox state vs actual file existence
  - README.md instructions vs actual API surface

Test: introduce a deliberate drift (change a default in code but not docs), verify it gets caught.

Graduates to a role when: the doc surface is large enough that drift detection needs continuous monitoring.

### Tier 3 — OpenClaw native integration

#### `openclaw-telemetry`

What it does:
- Uses `openclaw sessions --json --all-agents` for cross-agent visibility
- Enriches fleet-snapshot with: token consumption rates, model costs, context utilization %
- Tracks session lifecycle via OpenClaw hooks (session_start, session_end, subagent_spawned, subagent_ended) when available

Data already available from `openclaw sessions --json`:
```json
{
  "model": "gpt-5.4",
  "modelProvider": "openai-codex",
  "contextTokens": 272000,
  "totalTokens": 145762,
  "inputTokens": 354,
  "outputTokens": 6,
  "ageMs": 49048
}
```

Future: as the control center's OpenClaw adapter matures, this skill feeds directly into the dashboard.

#### `subagent-topology`

What it does:
- Maps parent/child session relationships using OpenClaw's spawnDepth and session lineage
- Detects orphaned subagents (parent dead, child still running)
- Detects runaway spawning (spawn depth > threshold)

Depends on: OpenClaw adapter in the control center product. Build when that adapter ships.

## Implementation Path

```
Week 0 (tonight):
  fleet-snapshot → staleness-check → enforcement-check
  (shell scripts in skills/ directory, enforcer invokes them)

Week 1:
  output-audit → spawn-template → doc-drift-check
  (enforcer and foreman use these for decisions)

Week 2+:
  openclaw-telemetry → subagent-topology
  (integrate with control center dashboard)
```

## Seat Graduation Criteria

A skill graduates to a standing agent seat when ALL of:
1. The skill has been running reliably for at least 3 enforcement cycles
2. The skill's output regularly requires judgment calls (not just threshold comparisons)
3. The orchestrator or foreman is spending >20% of their time on that skill's domain
4. Adding the seat keeps manager:worker ratio under 1:2

No exceptions. No preemptive hiring. Build the skill, prove it needs a brain, then hire one.
