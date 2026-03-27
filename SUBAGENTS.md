# OpenClaw Sessions, Subagents, ACP, and tmux Worker Fleets

Status: supporting reference. Use this file for OpenClaw integration facts and local runtime observations. It is not a second architecture doc.

This note is based on the local OpenClaw install and local runtime state on `carl`, not internet docs.

Primary local references I used:

- `/home/tripp/.nvm/versions/node/v22.22.0/lib/node_modules/openclaw/docs/start/openclaw.md`
- `/home/tripp/.nvm/versions/node/v22.22.0/lib/node_modules/openclaw/docs/tools/subagents.md`
- `/home/tripp/.nvm/versions/node/v22.22.0/lib/node_modules/openclaw/docs/tools/acp-agents.md`
- `/home/tripp/.nvm/versions/node/v22.22.0/lib/node_modules/openclaw/docs/gateway/configuration-reference.md`
- `/home/tripp/.nvm/versions/node/v22.22.0/lib/node_modules/openclaw/dist/plugin-sdk/src/agents/*.d.ts`
- `/home/tripp/.nvm/versions/node/v22.22.0/lib/node_modules/openclaw/dist/plugin-sdk/src/plugins/types.d.ts`
- `/home/tripp/.openclaw/openclaw.json`
- `/home/tripp/.config/systemd/user/openclaw-gateway.service`

## Executive Summary

The clean control-center hierarchy is:

1. `Claw` as the top-level operator session
2. OpenClaw-native subagents for short-lived delegated thinking and orchestration
3. ACP-backed harness sessions for long-lived Claude Code / Codex / Gemini-style coding work
4. tmux as the durable process substrate underneath the harness layer, not as a fake subagent layer

That last point matters. Native OpenClaw subagents and tmux workers are not the same thing:

- Native subagents are OpenClaw-managed background runs with their own session keys, announce behavior, depth limits, cleanup, and tool policy.
- ACP sessions are OpenClaw-managed external harness sessions, including Codex and Claude Code.
- tmux workers are just host processes unless you wrap or bind them through ACP or your own sidecar.

So the recommended model is not:

`Claw -> subagents -> tmux workers pretending to be OpenClaw sessions`

It is:

`Claw -> native subagents and/or ACP sessions -> tmux-backed harness processes`

And in the UI:

`control center shows one unified tree, but preserves the true runtime kind of each node`

## Current Local Reality

Observed on this machine now:

- OpenClaw CLI version: `2026.3.24`
- Gateway service: systemd user service on port `18789`
- Gateway bind mode: loopback
- Auth mode: token
- Main agent workspace: `/home/tripp/.openclaw/workspace`
- Sandbox mode: `off`
- Active channel: Telegram
- Session scope currently configured as `per-channel-peer`

Current persisted OpenClaw sessions:

- `agent:main:telegram:direct:8759883755`
- `agent:main:telegram:slash:8759883755`
- `agent:main:main`

Current tmux fleet already looks like a foreman + workers pattern:

- `claude-cc-foreman`
- `claude-overseer`
- `claude-plan`
- `codex-cc-impl-infra`
- `codex-cc-impl-ui`
- `codex-cc-product-plan`
- `codex-cc-research-network`
- `codex-cc-research-subagents`
- `codex-cc-review`
- plus older `codex-*` sessions

This is good news: the operational shape you want already exists socially in tmux. The control center mostly needs to normalize and expose it, not invent it from scratch.

## What OpenClaw Actually Supports

### 1. Main sessions

OpenClaw session keys are first-class entities. Session files and metadata live under:

- `~/.openclaw/agents/<agentId>/sessions/<sessionId>.jsonl`
- `~/.openclaw/agents/<agentId>/sessions/sessions.json`

Session entries persist useful metadata for a control center:

- `sessionId`
- `sessionKey`
- `updatedAt`
- token counts
- model/provider
- `spawnedBy`
- `spawnDepth`
- `subagentRole`
- `subagentControlScope`
- `startedAt`
- `endedAt`
- `runtimeMs`
- `status`

That means you do not need to infer everything from transcripts. OpenClaw already stores a workable session registry.

### 2. Native subagents

Native subagents are spawned background runs with keys like:

- depth 1: `agent:<id>:subagent:<uuid>`
- depth 2: `agent:<id>:subagent:<uuid>:subagent:<uuid>`

Capabilities confirmed locally:

- spawn via `sessions_spawn`
- optional `label`
- optional model/thinking override
- optional timeout
- optional thread binding
- optional keep/delete cleanup policy
- kill/send/steer/log/info/list commands
- announce back to requester on completion
- per-run registry records
- automatic archival after a configured delay
- one level of nesting when `maxSpawnDepth: 2`
- cascade stop from parent to children

Important native-subagent semantics:

- They are isolated sessions.
- They announce results upward.
- Depth-1 can be an orchestrator only when `maxSpawnDepth >= 2`.
- Depth-2 is always a leaf.
- Each level only sees its direct children.
- There is a global `subagent` command lane with concurrency control.

### 3. ACP sessions

ACP is the bridge for external coding harnesses. Local docs explicitly position ACP for:

- Codex
- Claude Code
- Gemini CLI
- OpenCode
- Pi

ACP sessions have keys like:

- `agent:<agentId>:acp:<uuid>`

Capabilities confirmed locally:

- start via `sessions_spawn` with `runtime: "acp"`
- start via `/acp spawn`
- one-shot or persistent session modes
- optional thread/topic binding
- optional `cwd`
- optional `resumeSessionId`
- optional `streamTo: "parent"` for progress summaries
- `maxConcurrentSessions`
- backend abstraction via ACP plugin/backend

This is the strongest fit for a control center that wants OpenClaw to manage Codex/Claude workers directly.

### 4. Hooks and event seams

The plugin hook surface includes:

- `session_start`
- `session_end`
- `subagent_spawning`
- `subagent_delivery_target`
- `subagent_spawned`
- `subagent_ended`
- `gateway_start`
- `gateway_stop`

And the subagent hook target kind is explicitly:

- `"subagent"`
- `"acp"`

This is the cleanest observation seam for a control center. If you later add runtime integration, these hooks are better than scraping transcripts or polling panes.

### 5. Lanes and concurrency

OpenClaw has named command lanes:

- `main`
- `cron`
- `subagent`
- `nested`

It also exposes lane concurrency controls internally. That means the control center should model queue pressure separately from worker process count. Ten tmux panes does not mean OpenClaw is willing to dispatch ten concurrent subagent runs.

## Important Limits and Gotchas

### Native subagents are not durable worker daemons

They are excellent for:

- research
- planning
- fan-out/fan-in analysis
- focused background jobs
- orchestration trees

They are not the best primitive for:

- long-lived interactive coding sessions
- persistent terminal state
- multi-hour tool-driven harness sessions
- maintaining stable REPL or shell context

That is what ACP sessions or plain tmux workers are better at.

### Subagents get less bootstrap context than the main session

Local docs explicitly say subagent sessions only inject:

- `AGENTS.md`
- `TOOLS.md`

They do not automatically get the full main bootstrap bundle like `SOUL.md`, `USER.md`, `IDENTITY.md`, `MEMORY.md`.

Implication:

- Good: subagents stay lean and task-focused.
- Bad: they are less personalized and have less durable memory context.

That pushes native subagents toward focused delegated work, not being your primary persistent foreman personality.

### Auth isolation is partial, not hard

Local docs say subagent auth is resolved by agent id and then merged with the main agent as fallback.

Implication:

- subagents are not fully hermetic identities
- auth separation is softer than process/session separation

Do not overstate tenant isolation in the control center.

### Archive and restart behavior are best-effort

OpenClaw documents:

- auto-archive timers are lost on gateway restart
- orphan recovery exists for aborted in-flight subagents

Implication:

- runtime truth must not come only from in-memory active-run state
- the control center should reconcile persisted session metadata and live registry state

### Thread support is slightly inconsistent across docs

What I found locally:

- native subagent docs still say Discord is the only supported thread-bound channel
- Telegram typed config already exposes `threadBindings.spawnSubagentSessions`
- ACP docs say Discord and Telegram topics are current built-in support for ACP thread bindings

Recommendation:

- treat ACP thread/topic binding on Telegram as more credible than native-subagent Telegram thread binding
- treat native-subagent Telegram thread sessions as "verify in runtime before betting architecture on it"

### ACP attachments are not the same as native-subagent attachments

Local config reference says:

- inline attachments for `sessions_spawn` are only supported for `runtime: "subagent"`
- ACP rejects them

Implication:

- if you want to pass rich local files into Codex/Claude ACP sessions, use working directory state or explicit file reads, not attachment-centric design

### Current local sandbox posture is wide open

Current config has:

- `agents.defaults.sandbox.mode = off`

Implication:

- all of this is currently host-power orchestration
- phone control must be treated as privileged ops, not casual public UX

## Recommended Architecture

## Layer 0: Control Center UI

The UI should present one tree, but every node must preserve its runtime kind:

- `openclaw-session`
- `subagent`
- `acp-session`
- `tmux-worker`

Suggested top-level model:

```text
Claw Main Session
├── Native Subagent: research-network
├── Native Subagent: plan-control-center
├── ACP Session: codex-main
│   └── tmux process: codex-cc-impl-ui
├── ACP Session: claude-foreman
│   └── tmux process: claude-cc-foreman
└── External tmux worker: legacy-codex-review
```

The UI should never flatten these into a single generic "agent" type. The differences matter operationally.

## Layer 1: Claw as Foreman

Use the main OpenClaw session as the human-facing foreman reachable from phone.

Responsibilities:

- receive tasks from Telegram or the web UI
- choose delegation path
- spawn native subagents for cognitive fan-out
- spawn ACP sessions for coding harness work
- monitor completion and summarize back to the user

This matches the current workspace instruction posture in `/home/tripp/.openclaw/workspace/AGENTS.md`, which already tells Claw to default to tmux-managed delegation and stay in orchestrator mode.

## Layer 2A: Native OpenClaw subagents for cognitive fan-out

Use native subagents for:

- research branches
- dependency mapping
- codebase reconnaissance
- drafting plans
- summarizing logs or transcripts
- synthesis passes

Recommended config posture for this control-center use case:

- `maxSpawnDepth: 2`
- moderate `maxChildrenPerAgent`
- moderate `maxConcurrent`
- finite `runTimeoutSeconds`
- `archiveAfterMinutes` not too low

Suggested starting point:

```json5
{
  agents: {
    defaults: {
      subagents: {
        maxSpawnDepth: 2,
        maxChildrenPerAgent: 4,
        maxConcurrent: 4,
        runTimeoutSeconds: 1800,
        archiveAfterMinutes: 180
      }
    }
  }
}
```

Why:

- depth 2 is enough for `Claw -> orchestrator -> workers`
- more than 2 gets messy fast
- `maxConcurrent` should not equal tmux pane count
- longer archive windows make the control center more useful for postmortems

## Layer 2B: ACP sessions for Claude/Codex worker fleets

Use ACP for any worker you conceptually think of as:

- a persistent coding agent
- a harness with shell/file/tool state
- something that should be steered repeatedly
- something that should live for a whole task stream, not one announce cycle

This is the right home for:

- Codex implementation workers
- Claude Code foreman or reviewer workers
- persistent repo-specific specialist sessions

If you want OpenClaw-native visibility and steering over Codex/Claude, ACP is the canonical bridge. It is much cleaner than treating raw tmux panes as the primary runtime.

Recommended shape:

- create agent ids like `codex-ui`, `codex-infra`, `claude-review`, `claude-foreman`
- define per-agent ACP runtime defaults
- bind those sessions to stable projects/repos/cwds
- optionally bind ACP sessions to Telegram topics or Discord threads when the channel semantics support it

Example conceptual agent inventory:

```json5
{
  agents: {
    list: [
      {
        id: "codex-ui",
        runtime: {
          type: "acp",
          acp: {
            agent: "codex",
            backend: "acpx",
            mode: "persistent",
            cwd: "/home/tripp/projects/claw-control-center"
          }
        }
      },
      {
        id: "claude-foreman",
        runtime: {
          type: "acp",
          acp: {
            agent: "claude",
            backend: "acpx",
            mode: "persistent",
            cwd: "/home/tripp/projects/claw-control-center"
          }
        }
      }
    ]
  },
  acp: {
    enabled: true,
    backend: "acpx",
    defaultAgent: "codex-ui",
    maxConcurrentSessions: 6
  }
}
```

## Layer 3: tmux as substrate, not identity

tmux should be treated as the execution substrate and observability source for durable workers.

Use tmux for:

- process durability
- operator attach/detach
- pane titles
- cwd discovery
- host-level watchdog behavior

Do not use tmux as the only source of truth for:

- parent/child relationships
- logical task ownership
- session status
- user-visible "agent identity"

Those should live in the control-center data model and, when possible, in OpenClaw session metadata.

## Two Valid Integration Modes

## Mode A: Preferred, OpenClaw-managed workers

Hierarchy:

`Claw -> ACP session -> harness -> tmux process`

Pros:

- first-class OpenClaw session keys
- better steering and lifecycle semantics
- easier parent-child mapping
- hooks can emit events
- cleaner reconciliation with phone/chat UX

Cons:

- requires ACP backend setup discipline
- still needs tmux/process mapping if you want low-level ops visibility

This is the best long-term control-center design.

## Mode B: Mixed mode, external tmux fleet plus Claw overlay

Hierarchy:

`Claw -> external tmux worker registry`

Pros:

- works immediately with your existing fleet
- no ACP migration required
- simplest way to monitor what already exists tonight

Cons:

- weaker lifecycle semantics
- no true OpenClaw session key for each worker
- steering requires ad hoc bridges or pane injection
- harder to reason about ownership and completion

This is fine as an interim control-center mode, but I would not make it the final architecture.

## Concrete Control-Center Data Model

Every node should carry:

- `id`
- `kind`
- `name`
- `status`
- `parentId`
- `agentId`
- `sessionKey`
- `sessionId`
- `runId`
- `tmuxSession`
- `tmuxPane`
- `cwd`
- `model`
- `provider`
- `spawnDepth`
- `role`
- `controlScope`
- `startedAt`
- `updatedAt`
- `endedAt`
- `runtimeMs`
- `inputTokens`
- `outputTokens`
- `totalTokens`
- `queueLane`
- `cleanupPolicy`

Suggested `kind` enum:

- `main_session`
- `subagent_run`
- `acp_session`
- `tmux_worker`
- `external_worker_group`

Suggested status enum:

- `running`
- `queued`
- `waiting`
- `done`
- `failed`
- `timeout`
- `killed`
- `archived`
- `detached`
- `unknown`

## Parent/Child Semantics I Recommend

Use strict hierarchy rules:

- OpenClaw main session can parent native subagents and ACP sessions
- native orchestrator subagents can parent only native child subagents
- ACP sessions should not pretend to be subagents unless OpenClaw explicitly created them that way
- tmux workers should usually be children of ACP sessions or external worker groups

In other words:

- logical parentage comes from OpenClaw session relationships first
- substrate parentage comes from tmux second

This avoids fake trees.

## Best Uses for Each Runtime

Use native subagents when you want:

- short-lived parallel thought
- automatic announce back to parent
- orchestration trees with limited depth
- isolated task context

Use ACP sessions when you want:

- persistent Codex or Claude Code sessions
- real harness semantics
- project-specific long-running coding work
- session resume and iterative steering

Use raw tmux workers when you want:

- legacy compatibility
- durable host processes
- operator-level attach/debug
- substrate monitoring independent of OpenClaw

## Recommended Naming Conventions

Your current naming is already decent. Tighten it into a stable scheme:

- tmux session: `<runtime>-<project>-<role>`
- pane title: `<task-label>`
- OpenClaw agent id: `<runtime>-<role>`
- ACP label: `<project>-<role>`
- native subagent label: short task slug

Examples:

- tmux: `codex-cc-impl-ui`
- tmux: `claude-cc-foreman`
- agent id: `codex-ui`
- agent id: `claude-foreman`
- ACP label: `control-center-ui`
- subagent label: `research-subagents`

This makes it possible to correlate:

- UI card
- OpenClaw session key
- tmux session name
- operator mental model

## Event and Reconciliation Strategy

The control center should merge three feeds:

1. OpenClaw session store
2. OpenClaw hook/event stream
3. tmux process inventory

Recommended precedence:

- lifecycle truth: OpenClaw session store and hook events
- substrate truth: tmux
- transcript truth: session JSONL only when details are needed

Reconciliation rules:

- if OpenClaw says a session is active but tmux worker is gone, mark degraded
- if tmux worker exists with no OpenClaw match, mark external/unmanaged
- if subagent run ended but session store still exists, show archived/done rather than active
- if ACP session exists but no bound thread/topic, show unbound persistent session

## What I Would Build First

If the goal is a strong overnight architecture decision, my recommendation is:

1. Treat native subagents and ACP sessions as separate first-class node kinds.
2. Make ACP the preferred way to represent Codex/Claude workers under OpenClaw.
3. Keep tmux as the process substrate and fallback unmanaged-worker source.
4. Use the current tmux naming convention as the first correlation layer.
5. Build the UI around reconciliation, not around a single magical source of truth.

## Specific Architectural Recommendations

### Recommendation 1: Do not force a fake all-subagents model

Do not model Claude/Codex tmux workers as native OpenClaw subagents just because they are "below" Claw in the org chart.

Why:

- wrong lifecycle semantics
- wrong session key type
- wrong durability model
- wrong steering model

### Recommendation 2: Use native subagents for thought, ACP for execution

This is the clean split.

- native subagents = cognitive delegation
- ACP sessions = harness execution
- tmux = durable shell substrate

### Recommendation 3: Enable `maxSpawnDepth: 2`, but stop there

Depth 2 is enough for:

- `Claw -> orchestrator -> workers`

Going deeper will make the control center noisy and hard to reason about.

### Recommendation 4: Add a "managed vs unmanaged" worker flag

Every worker card should show:

- `managed by OpenClaw`
- `external tmux worker`

This keeps the control center honest.

### Recommendation 5: Use OpenClaw hooks for event capture when you implement runtime integration

Do not start from log scraping if hooks are available. Hooks are cleaner and carry semantic intent like:

- spawning
- spawned
- delivery target
- ended

### Recommendation 6: Keep the foreman on the phone-facing main session

The phone should talk to one main operator identity. Do not make the phone UI directly target random worker panes by default.

Safer interaction model:

- phone talks to Claw
- Claw delegates
- control center exposes manual steer/kill/attach actions for operators

## Capability Matrix

| Capability | Main session | Native subagent | ACP session | Raw tmux worker |
| --- | --- | --- | --- | --- |
| Persistent OpenClaw session key | Yes | Yes | Yes | No |
| Announces upward automatically | N/A | Yes | Not the same way; session-style interaction | No |
| Nested hierarchy | Root | Yes, up to depth 2 total | Separate session tree | External only |
| Kill/steer via OpenClaw controls | Yes | Yes | Yes, via ACP flows | No native guarantee |
| Durable shell/tool state | Limited | Limited | Yes, intended | Yes |
| Best for long coding runs | Maybe | No | Yes | Yes |
| Best for quick research fan-out | Maybe | Yes | Overkill | No |
| Clean phone integration | Yes | Yes | Yes | Weak |
| Strong process observability | Moderate | Moderate | Moderate | Strong |

## Final Opinion

If this control center is meant to be real and not a demo, the architecture should be:

- Claw main session as the only phone-facing foreman
- native subagents for bounded delegation
- ACP sessions as the official bridge to Codex/Claude worker swarms
- tmux as the durable process substrate underneath those workers
- a UI that unifies them without lying about what they are

That gives you a hierarchy that is both operationally honest and actually useful:

`Claw -> subagents for thinking -> ACP sessions for coding -> tmux for host durability`

If you instead try to collapse everything into "subagents all the way down", you will fight the platform and end up inventing a second runtime model on top of the first one.
