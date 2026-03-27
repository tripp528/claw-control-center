# Dashboard Implementation Plan

The control center's next evolution: a visibility dashboard that treats the org itself as the product.

Updated: 2026-03-27

## Context

The overnight build proved two things:

1. A working baseline ships fast (zero-dep Node server, tmux + OpenClaw discovery, mobile-first UI — done in one session).
2. An unsupervised org collapses into management theater (17 sessions, 11 managers, zero artifacts in 53 minutes).

The dashboard must make the second problem impossible to miss and easy to fix.

## Governing Patterns

From the Alex Finn research and the overnight lessons:

| Pattern | What It Means Here |
|---------|-------------------|
| **Front-door orchestrator** | Tripp talks to one interface (the dashboard). The dashboard talks to the org. No back-channeling. |
| **Managerial compression** | One human, one decision-maker agent, specialized workers. The dashboard is how the human sees through the compression layer. |
| **Visible task states** | Every worker has a current task with a state (assigned / in-progress / blocked / done). Hidden work is unmanaged work. |
| **Recurring loops** | Every role has a cadence. The dashboard shows whether each role hit its cycle or missed it. |
| **Artifact-first contracts** | Workers are hired to produce specific artifacts. The dashboard shows what was delivered, not just who's alive. |
| **Skills before seats** | New roles require tooling first. The dashboard shows skill status and rehire prerequisites. |

## The Four Panels

### 1. Fleet View (enhance existing session list)

**What the operator needs:** What's alive, what's idle, what's consuming resources, who's a manager vs worker.

**What exists now:** Session list with status badges, source/status filters, detail panel with logs, relationships panel. Attention strip for dead/zombie sessions.

**What to add:**

Backend (`src/discovery.js` or new `src/enrichment.js`):
- Import fleet-snapshot enrichment logic (cpu, mem, idleMs, contextPct, role classification from `src/skills/thresholds.js`)
- Add these fields to the standard `/api/sessions` response
- No new dependencies — the logic already exists in `src/skills/fleet-snapshot.js`, just wire it into the discovery pipeline

API:
- Extend `/api/sessions` response objects with: `cpu`, `mem`, `idleMs`, `contextPct`, `role` (manager | worker | unclassified)
- Add `GET /api/overview` — summary stats: total sessions, managers, workers, ratio, violations count, last discovery time

UI (`src/ui.js`):
- Add idle time badge to session cards (green < 5m, yellow 5-20m, red > 20m)
- Add role badge (manager / worker tag)
- Add context% bar for OpenClaw sessions
- Add filter by role (manager / worker / all)
- Default sort by urgency: dead > zombie > idle-long > active > idle-short
- Summary chips: show manager:worker ratio alongside existing counts

**Data flow:**
```
tmux/ps/openclaw --> discovery.js --> enrichment (cpu/mem/idle/role) --> /api/sessions --> ui.js
```

### 2. Work Board (new panel)

**What the operator needs:** What's each role working on? What's blocked? What got delivered? The "visible task states" pattern.

**What exists now:** TASKS.md has lanes with checkboxes. EXECUTION_LOG.md has timestamped decisions. Neither is surfaced in the UI.

**What to add:**

Backend (new `src/workboard.js`):
- Parse TASKS.md: extract lanes, tasks, states ([x] done, [ ] open, in-progress sections)
- Parse EXECUTION_LOG.md: extract recent entries (last 24h) with timestamps
- Map tasks to roles via lane ownership in TASKS.md headers
- No persistence needed — read files on each request, they change slowly

API:
- `GET /api/workboard` — returns `{ lanes: [...], recentLog: [...] }`
- Each lane: `{ name, owner, tasks: [{ text, state, lane }] }`
- Each log entry: `{ timestamp, summary, decisions: [] }`

UI (`src/ui.js`):
- New tab/panel: "Work Board"
- Kanban-style columns: Open / In Progress / Done (grouped by lane)
- Each task card shows: task text, owning role, lane
- Below the board: recent execution log entries (last 5-10) as a timeline
- Mobile: stack columns vertically, collapse done items

**Worker contract integration:**
- Each active role's current task is visible on the board
- A role with no in-progress task is either idle (yellow) or done (should be cut)
- The board makes "hidden work" impossible — if it's not on the board, it doesn't exist

### 3. Enforcement / Health (new panel)

**What the operator needs:** Is the org healthy? What's stale? What enforcement actions are recommended? Is the enforcement system itself working?

**What exists now:** Skills produce this data (`staleness-check.js`, `enforcement-check.js`), but it's only available to agents running the CLI. Not in the dashboard.

**What to add:**

Backend (new `src/enforcement.js`):
- Import and run `src/skills/staleness-check.js` and `src/skills/enforcement-check.js`
- Cache results for 30s (enforcement data doesn't need 15s refresh)
- Compute cycle compliance: for each role, check EXECUTION_LOG.md for evidence of a structural change within their cycle window

API:
- `GET /api/enforcement` — returns:
```json
{
  "summary": {
    "sessions": 6, "managers": 2, "workers": 4,
    "ratio": "2:4", "ratioOk": true,
    "violations": 2, "cycleCompliance": "4/6"
  },
  "violations": [
    { "target": "codex-cc-impl-infra", "trigger": "idle_no_artifacts",
      "evidence": "idle 119m", "action": "FIRE", "severity": "high" }
  ],
  "cycleStatus": [
    { "role": "orchestrator", "cycle": "30m", "lastAction": "06:35",
      "nextDue": "07:05", "status": "ok" }
  ],
  "antiPatterns": []
}
```

UI (`src/ui.js`):
- New tab/panel: "Health"
- Top: ratio gauge (green if under 1:2, red if over), violation count, cycle compliance fraction
- Middle: violation list with severity color, target, trigger, evidence, recommended action
- Bottom: cycle compliance per role — who's hitting their cadence, who's stalling
- Anti-pattern alerts if detected (seat-before-skill, management theater, etc.)

### 4. Org Map (new panel)

**What the operator needs:** Who exists, who reports to whom, what each role does, what's dissolved and why, what skills gate re-hiring.

**What exists now:** ORG_STRUCTURE.md has the full picture. SKILLS.md has the rehire table. Neither in the UI.

**What to add:**

Backend (new `src/orgmap.js`):
- Parse ORG_STRUCTURE.md: extract active roles, dissolved roles, reporting lines, decision rights
- Parse SKILLS.md: extract skill status (shipped / not built) for each dissolved role
- Cross-reference with live fleet data: which roles have live sessions, which are just defined

API:
- `GET /api/org` — returns:
```json
{
  "active": [
    { "name": "orchestrator", "session": "claude-cc-orchestrator",
      "type": "manager", "reportsTo": "board", "cycle": "30m",
      "live": true }
  ],
  "dissolved": [
    { "name": "Resource Manager", "killedAt": "23:02",
      "requiredSkill": "fleet-snapshot", "skillStatus": "SHIPPED",
      "cyclesUntilEligible": 2 }
  ],
  "hierarchy": {
    "board": ["orchestrator"],
    "orchestrator": ["enforcer", "skills-dev", "explorer", "unsticker"],
    "enforcer": ["replacer"]
  }
}
```

UI (`src/ui.js`):
- New tab/panel: "Org"
- Tree view of the hierarchy with live/dead indicators
- Each node: role name, session name, type badge, cycle requirement
- Dissolved roles section: table with role, required skill, skill status, eligibility
- Skills-first hiring gate visible: which skills are shipped, which block re-hiring

## Execution Split: tmux / OpenClaw / Subagents

The dashboard must show these as distinct execution environments, not flatten them:

| Environment | Lifecycle | Dashboard Treatment |
|-------------|-----------|-------------------|
| **tmux sessions** (Claude Code, Codex) | Long-lived, persistent context, full shell | Primary fleet view. Show pane output, process state, idle time. These are the "employees." |
| **OpenClaw sessions** (from sessions.json) | Medium-lived, token-tracked, model-specific | Fleet view with token/context enrichment. Show model, input/output tokens, runtime. |
| **OpenClaw subagents** (`openclaw agent` one-shots) | Short-lived, auto-cleanup, parent/child | Show in fleet view when running, archive when done. Surface spawn depth and parent link. |
| **OpenClaw gateway** (synthetic entry) | Infrastructure | Health panel. Show reachability, latency, session store count. |
| **Skills** (`node skills/*.js`) | On-demand, no session | Not in fleet view. Output surfaces in enforcement/health panel. |

The `source` field already distinguishes these. The UI should use it to show appropriate detail (pane output for tmux, token counts for OpenClaw, gateway health for infrastructure).

## Artifact-First Worker Contracts

Every worker session has a contract:

```
role: worker-impl
session: codex-cc-impl-infra
current_task: "Build OpenClaw session adapter"
artifact_due: code committed to src/openclaw.js
cycle: 30 min
fire_trigger: no artifact in 30 min
```

The work board panel makes this explicit:
- Each worker's current task is visible
- Each task has an expected artifact type (code, doc, skill, structural change)
- The enforcement panel shows whether the artifact was delivered within the cycle

**How contracts are defined:**
- Role definitions live in `roles/*.md` (already shipped)
- Each role definition includes: mission, cadence, scope boundaries, kill conditions
- The spawn-template skill generates spawn commands with the contract baked in
- The dashboard reads `roles/*.md` and cross-references with live sessions

## Smallest Strong V1

The minimum build that covers all four panels with real data:

### V1 scope

| Panel | Data Source | New Code | Effort |
|-------|-----------|----------|--------|
| Fleet View (enhanced) | `src/skills/fleet-snapshot.js` enrichment wired into discovery | ~50 lines in `src/discovery.js`, ~100 lines in `src/ui.js` | Small |
| Work Board | Parse TASKS.md + EXECUTION_LOG.md | New `src/workboard.js` (~80 lines), route + UI (~150 lines) | Medium |
| Enforcement/Health | `src/skills/*.js` already produce the data | New `src/enforcement.js` (~60 lines), route + UI (~150 lines) | Medium |
| Org Map | Parse ORG_STRUCTURE.md + SKILLS.md | New `src/orgmap.js` (~80 lines), route + UI (~120 lines) | Medium |

**Total new backend:** ~270 lines across 3 new files + enrichment wiring
**Total new UI:** ~520 lines in `src/ui.js` (tabs, cards, panels)
**Total new routes:** 3 endpoints (`/api/workboard`, `/api/enforcement`, `/api/org`)
**Total new tests:** ~20-30 tests for parsing and enrichment

**What V1 does NOT include:**
- Write/control actions (read-only)
- Real-time updates (polling is fine)
- Persistence/history
- Anti-stall signals (freshness, repeated-output — V1.1)
- Session lineage tree visualization (V1.2)
- Operator quick actions (V1.3)

### V1 file changes

```
src/server.js          — add 3 new routes
src/discovery.js       — wire in enrichment (cpu/mem/idle/role)
src/ui.js              — add tab navigation + 3 new panels
src/workboard.js       — NEW: parse TASKS.md + EXECUTION_LOG.md
src/enforcement.js     — NEW: run skills, compute cycle compliance
src/orgmap.js          — NEW: parse ORG_STRUCTURE.md + SKILLS.md
test/workboard.test.js — NEW: parsing tests
test/enforcement.test.js — NEW: enrichment + violation tests
test/orgmap.test.js    — NEW: org parsing tests
```

### V1 API additions

```
GET /api/overview       — fleet summary (counts, ratio, violations)
GET /api/workboard      — lanes, tasks, recent log entries
GET /api/enforcement    — violations, cycle status, anti-patterns
GET /api/org            — active roles, dissolved roles, hierarchy, skills
```

### V1 constraints (unchanged)

- Zero dependencies (Node 22 stdlib only)
- Server-rendered HTML (no build step, no React)
- Localhost-only by default
- Bearer token auth for remote access
- Read-only (no session control actions)

## Growth Path

### V1.1: Anti-Stall Signals

- `lastActivityAgeMs` and `staleCaptureAgeMs` in session payloads
- Repeated-output detection (fingerprint pane captures across polls)
- `attentionScore` computed from staleness + status + idle + context%
- `attentionReasons` array explaining why a session is hot
- Default fleet sort by attention score
- Builds on the explorer's anti-stall work already in ARCHITECTURE.md and SESSION_MODEL.md

### V1.2: OpenClaw Subagent Topology

- Parent/child session relationships from spawnDepth and session lineage
- Tree view in fleet panel for nested subagents
- Orphan detection (parent dead, child still running)
- Runaway spawn detection (depth > threshold)
- Depends on `openclaw-telemetry` and `subagent-topology` skills (Tier 3)

### V1.3: Operator Quick Actions

- Narrow, safe action set: refresh capture, copy session handle, acknowledge stall, attach rebrief note, escalate to orchestrator
- `interventionState` tracking (none → suggested → sent → acknowledged → escalated)
- Action audit log (who did what, when)
- Must not allow generic shell execution or arbitrary session control

### V2: Persistence and History

- SQLite for snapshot history (one row per discovery cycle)
- Diff view: what changed since last check
- Session lifecycle timeline (spawn → active → idle → killed)
- Enforcement action audit trail
- Export/debug bundle for incident review

## Verification

After V1 ships:

1. `node src/server.js` — starts on 127.0.0.1:4317
2. `curl localhost:4317/api/sessions | jq '.sessions[0].role'` — returns "manager" or "worker"
3. `curl localhost:4317/api/overview` — returns counts with ratio
4. `curl localhost:4317/api/workboard | jq '.lanes | length'` — returns lane count from TASKS.md
5. `curl localhost:4317/api/enforcement | jq '.violations'` — returns current violations
6. `curl localhost:4317/api/org | jq '.active | length'` — returns active role count
7. `node --test` — all tests pass
8. Open `http://localhost:4317` in a 375px-wide viewport — all four tabs render, no horizontal scroll
9. Tap through Fleet → Work Board → Health → Org on mobile — each panel shows real data
10. After Tailscale Serve: same verification from phone over tailnet
