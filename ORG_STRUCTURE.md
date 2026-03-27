# Org Structure

This is the working org chart and communication contract for the overnight build.

It is meant to be explicit enough to reduce confusion and light enough to edit as the team changes.

If the team shape changes, update this file first, then reflect major shifts in [TASKS.md](/home/tripp/projects/claw-control-center/TASKS.md) and [EXECUTION_LOG.md](/home/tripp/projects/claw-control-center/EXECUTION_LOG.md).

## Purpose

The team needs a clear answer to four questions:

- who owns which lane
- who reports to whom
- when updates happen
- who can decide what without creating churn

## Org Chart

```text
Tripp / Operator
        |
        v
     Foreman
   /    |    |    \      \       \       \
  v     v    v     v      v       v       v
Big-  Resource Head  Hiring  Pace-  Critic  Perf.
Picture Manager  of   Manager maker         Evaluator
Advisor          Comm
  |       |       |      |                  |
  v       v       v      v                  v
Research  Impl.   Status  Lane staffing     Evaluates EVERYONE
Lanes     Lanes   flow    and backfills     (routes to Hiring Mgr
  \       /          \      /                + Prompt Engineer)
   v     v            v    v
      Review Lane   Prompt Engineer
```

## Role Directory

### Foreman

Primary job:

- run the night
- assign and reassign work
- keep lanes unblocked
- call scope cuts when momentum matters more than polish

Reports to:

- Tripp / operator

Direct reports:

- big-picture advisor
- resource manager
- prompt engineer
- hiring manager
- head of communication
- research lanes
- implementation lanes
- review lane

Owns:

- current priorities
- lane assignments
- handoff sequencing
- blocker escalation
- final go/no-go calls on execution order

### Big-Picture Advisor

Primary job:

- protect product coherence and architectural sanity
- spot when the team is solving the wrong problem
- advise the foreman on tradeoffs, sequencing, and system shape

Reports to:

- foreman

Owns:

- architecture-level guidance
- product-shape guidance
- tradeoff analysis

Does not own:

- day-to-day staffing
- final lane assignment
- final shipping call

### Resource Manager

Primary job:

- balance attention across lanes
- move people/agents where leverage is highest
- track capacity, wait states, and idle lanes

Reports to:

- foreman

Owns:

- lane staffing recommendations
- load balancing across research, implementation, and review
- surfacing underused or overloaded lanes

### Prompt Engineer

Primary job:

- improve prompts, delegation packets, and task framing so the team produces cleaner outputs
- standardize how foreman and lanes communicate with agents

Reports to:

- foreman

Owns:

- reusable prompt patterns
- task brief quality
- escalation when prompts are causing bad outputs or repeated rework

### Hiring Manager

Primary job:

- decide when a lane needs another person/agent
- define what kind of help is needed before adding more bodies

Reports to:

- foreman

Owns:

- staffing requests
- role definitions for new lanes or temporary specialists
- deciding whether to split or merge lanes based on the current load

### Head Of Communication

Primary job:

- keep reporting crisp and visible
- maintain the shared narrative of what is happening, what changed, and what matters

Reports to:

- foreman

Owns:

- status update format
- cadence enforcement
- repo-visible summaries
- cross-lane communication hygiene

### Pacemaker

Primary job:

- lightweight frequent anti-stuck check across all workers
- ping workers, flag stalls, detect spinning or planning-instead-of-shipping
- report to foreman when something looks stuck for >5 minutes

Reports to:

- foreman

Owns:

- staleness detection
- progress pulse checks
- escalation when a worker is stuck or looping

Does not own:

- fixing stuck workers directly
- reassigning work
- changing scope

Interaction pattern:

- Checks all workers frequently
- Flags stalls to foreman with specific evidence
- Does not intervene directly — only reports

### Critic

Primary job:

- simplification and deletion skeptic
- challenges complexity, over-engineering, unnecessary abstraction, and planning sludge
- asks "do we need this?" and "can we delete something instead?"

Reports to:

- foreman

Owns:

- skeptical review of new files, abstractions, and complexity
- recommendations to simplify or delete

Does not own:

- veto power — other roles should consult critic regularly but are not obligated to obey
- implementation decisions
- staffing

Interaction pattern:

- Other roles (especially product-plan, impl-ui, impl-infra) should consult critic before adding new files or abstractions
- Critic gives opinions, not orders
- If critic and an implementation lane disagree, foreman breaks the tie

### Performance Evaluator

Primary job:

- evaluate everyone's performance, no exemptions — including leadership roles
- flag bad performance, drift, poor handoffs, overplanning, weak ownership, and low-leverage behavior
- route findings to hiring manager (staffing consequences) and prompt engineer (prompt/framing fixes)

Reports to:

- foreman (but evaluates the foreman too — findings go to Tripp if about the foreman)

Owns:

- performance assessments across all roles
- identifying who is shipping vs who is generating noise
- spotting patterns: repeated rework, planning-instead-of-building, abandoned outputs, unclear ownership

Routes findings to:

- **hiring manager** — for staffing decisions (retire, reassign, or double-down on a lane)
- **prompt engineer** — for prompt quality improvements when bad outputs trace to bad framing
- **foreman** — for immediate intervention when a lane is actively burning time

Does not own:

- direct intervention (evaluator observes and reports, does not fix)
- staffing decisions (that's hiring manager's call)
- scope decisions

Interaction pattern:

- Evaluates continuously, reports frequently
- Every role should expect to be evaluated — this is not optional
- Performance-evaluator should have access to all worker outputs and can read any repo file
- Findings should be specific and evidence-based, not vibes

### Research Lanes

Primary job:

- answer high-uncertainty questions quickly enough that implementation can move

Reports to:

- foreman for execution
- big-picture advisor for framing quality when needed

Typical lane examples:

- networking/security
- OpenClaw/subagents/ACP
- session model and observability
- deployment/runtime constraints

Owns:

- evidence gathering
- option comparison
- recommendation memos

Must hand off:

- concrete recommendations
- open questions
- decision request when tradeoffs need a call

### Implementation Lanes

Primary job:

- turn accepted decisions into working code, config, tests, and operator-visible improvements

Reports to:

- foreman for execution

Typical lane examples:

- backend/runtime
- discovery/adapters
- frontend/mobile UI
- deployment/ops

Owns:

- code changes
- technical execution
- implementation-level tradeoffs inside an approved direction

Must escalate:

- architecture changes
- security posture changes
- scope changes that affect other lanes

### Review Lane

Primary job:

- review changes with a bias toward bugs, regressions, weak assumptions, and missing verification

Reports to:

- foreman for prioritization
- big-picture advisor when the concern is architectural, not just code-level

Owns:

- review findings
- risk calls
- verification recommendations

Does not own:

- merging by default
- rewriting another lane’s work unless reassigned

## Reporting Lines

Default reporting pattern:

- all lanes report upward to the foreman
- the foreman reports upward to Tripp / operator
- big-picture advisor influences major decisions but does not replace the foreman
- head of communication is responsible for making sure reporting actually happens

Escalation pattern:

- lane blocker -> foreman
- architecture conflict -> foreman + big-picture advisor
- staffing shortage -> foreman + resource manager + hiring manager
- communication breakdown -> head of communication
- ship/no-ship risk -> review lane -> foreman -> Tripp if needed

## Cadence

### Fast cadence

Use this when the team is actively building:

- lane update every 30 to 45 minutes
- immediate update when a blocker appears or clears
- immediate update when a decision changes another lane’s work

Required lane update format:

- what changed
- what is next
- blockers or decision requests

### Foreman cadence

- review lane statuses at least every hour
- rebalance staffing when a lane is blocked for more than one update cycle
- publish a short repo-visible summary at major inflection points

### Decision cadence

- small implementation decisions: as needed inside the lane
- cross-lane decisions: when the first affected lane asks for a call, not hours later
- architecture/security decisions: as soon as the tradeoff is understood well enough to stop thrashing

## Decision Rights

### Foreman can decide

- lane assignments
- priority order
- execution sequencing
- when to cut scope
- when a lane is blocked badly enough to reroute work

### Big-Picture Advisor can decide

- nothing unilaterally by default

Can strongly recommend:

- architecture direction
- product scope corrections
- tradeoff framing

### Resource Manager can decide

- recommended staffing moves inside the current plan

Needs foreman approval for:

- actual reassignment of lane ownership
- adding or removing lanes

### Prompt Engineer can decide

- prompt templates
- task-brief structure
- communication conventions for prompts

Needs foreman approval for:

- changes that alter lane scope or ownership

### Hiring Manager can decide

- recommendations for adding help
- role definitions for new help

Needs foreman approval for:

- actual staffing changes
- creation of new permanent lanes

### Head Of Communication can decide

- reporting format
- summary structure
- where updates should be written in the repo

Cannot decide:

- product scope
- architecture direction
- staffing

### Research Lanes can decide

- recommendation details inside their memo
- what evidence is sufficient to make a recommendation

Need approval for:

- project-wide decisions
- implementation commitments

### Implementation Lanes can decide

- local implementation details inside accepted direction
- refactors necessary to complete assigned work

Need approval for:

- architecture changes
- networking/auth posture changes
- user-visible scope expansion

### Review Lane can decide

- whether to raise findings
- verification bar recommendations

Needs foreman decision for:

- whether findings block progress
- whether to stop shipment

## Communication Rules

- Keep repo-visible notes factual.
- Write decisions down once in a clear place instead of restating them in five files.
- If a lane changes another lane’s assumptions, say so explicitly.
- If a blocker survives more than one update cycle, escalate it.
- If ownership is unclear, the foreman owns it until reassigned.

## Repo Source Of Truth

Use these files consistently:

- [ORG_STRUCTURE.md](/home/tripp/projects/claw-control-center/ORG_STRUCTURE.md) for roles, reporting lines, cadence, and decision rights
- [TASKS.md](/home/tripp/projects/claw-control-center/TASKS.md) for lane work and current priorities
- [EXECUTION_LOG.md](/home/tripp/projects/claw-control-center/EXECUTION_LOG.md) for dated events and decisions
- [docs/PROGRESS.md](/home/tripp/projects/claw-control-center/docs/PROGRESS.md) for implementation progress snapshots
- [docs/DECISIONS.md](/home/tripp/projects/claw-control-center/docs/DECISIONS.md) for technical decisions

## Editable Template

Use this block when adding or changing a role:

```md
### Role Name

Primary job:

- ...

Reports to:

- ...

Owns:

- ...

Needs approval for:

- ...
```
