# Foreman Notes

Updated: 2026-03-26 22:35 MST — RUTHLESS CONSOLIDATION MODE

**Stop all new planning. Ship the working path. One product, one commit.**

Workers: read this ENTIRE file before doing anything else.

## Current Reality

The working product is:
- `src/server.js` — Node HTTP server with bearer auth
- `src/discovery.js` — tmux session discovery + process classification
- `src/ui.js` — server-rendered mobile-first dashboard (the actual UI)
- `src/shell.js` — safe child_process wrapper
- `src/config.js` — env-var config
- `src/utils.js` — parsing utilities
- `test/utils.test.js` — tests (passing)
- `deploy/claw-control-center.service` — systemd unit

Verified live at `http://127.0.0.1:4317/` — discovers 20 real sessions, classifies by kind, shows previews, has filters, attention strip, log loading, auto-refresh.

## STALE BRANCH — REFERENCE ONLY

These files are from a parallel React/Vite path that was abandoned. They should not drive any new planning or product decisions:
- `src/App.tsx`
- `src/main.tsx`
- `src/data.ts`
- `src/types.ts`
- `src/styles.css`
- `index.html`
- `vite.config.ts`
- `tsconfig.json`
- `tsconfig.app.json`
- `package-lock.json` (regenerate after cleaning deps)

## FIXES NEEDED BEFORE COMMIT

1. **Bind address**: `src/config.js` defaults to `0.0.0.0` — change to `127.0.0.1`
2. **Service file**: `deploy/claw-control-center.service` has `Environment=HOST=0.0.0.0` — change to `127.0.0.1`
3. **package.json**: Remove any React/Vite deps that leaked in. Should be zero-dependency.
4. **Stale branch quarantined or removed** per list above

## NEXT REAL UPLIFT (after baseline commit)

1. OpenClaw session adapter — use `openclaw sessions list`, `openclaw health`, or read `~/.openclaw/agents/main/sessions/sessions.json` directly
2. Tailscale Serve setup — `tailscale serve --bg 4317`
3. SSE or WebSocket for live push instead of 15s polling

## RESEARCH FINDINGS TO INTEGRATE

- **NETWORKING.md**: Tailscale Serve is the phone access path. Bind to 127.0.0.1, expose via `tailscale serve`. Done.
- **SUBAGENTS.md**: OpenClaw has session files at `~/.openclaw/agents/<id>/sessions/sessions.json` with sessionId, status, timestamps, token counts, spawnDepth. Also has hooks: session_start, session_end, subagent_spawned, subagent_ended. Use session files for V1 adapter, hooks for V2.

## WORKER DIRECTIVES (22:35 MST)

**ALL WORKERS**: No more new planning docs. No more parallel UI paths. Ship the existing working product.

| Worker | DO THIS NOW |
|--------|------------|
| **impl-infra** | Fix bind to 127.0.0.1 in config.js and service file. Quarantine or remove stale React files. |
| **impl-ui** | Stop. Your work converged to ui.js and it's done. If you have energy, polish the mobile CSS. |
| **product-plan** | Stop writing new docs. Keep the source-of-truth set tight around the Node service + `src/ui.js`. Mark stale branches clearly. |
| **research-network** | Done. Stand by for tailscale serve verification. |
| **research-subagents** | Done. Stand by for OpenClaw adapter implementation guidance. |
| **review** | START NOW: Full security + UX review of the 6 working src/*.js files. |

## TEAM HIERARCHY

### Leadership (Claude Code sessions — strategic/coordination roles)

```
Tripp (owner/operator)
├── claude-cc-foreman               — Orchestrates Codex workers, monitors progress, steers execution
├── claude-cc-big-picture           — Strategic advisor, architecture coherence, scope guard
├── claude-cc-resource-manager      — Allocation, budget, worker lifecycle decisions
├── claude-cc-hiring-manager        — Decides when to spawn/retire workers, role definitions
├── claude-cc-head-of-comms         — Communication flow, cross-team coordination, status reporting
├── claude-cc-prompt-engineer       — Crafts worker prompts, ensures clear task framing
├── claude-cc-pacemaker             — Lightweight frequent anti-stuck checker. Pings workers, flags stalls.
├── claude-cc-critic                — Simplification/deletion skeptic. Challenges complexity.
└── claude-cc-performance-evaluator — Evaluates EVERYONE. Routes to hiring-manager + prompt-engineer.
```

### Interaction patterns

- **Pacemaker** checks all workers frequently. If something looks stuck (no progress for >5 min, spinning on the same problem, producing planning instead of shipping), it flags the foreman.
- **Critic** is consulted by other roles (especially product-plan, impl-ui, impl-infra) before adding new files, abstractions, or complexity. Critic's job is to ask "do we actually need this?" and "can we delete something instead?" Other roles should consult critic regularly but are not obligated to obey — it's a skeptical voice, not a veto.
- **Foreman** dispatches work to Codex workers and resolves conflicts between lanes.
- **Big-picture** advises foreman on scope and architecture coherence.
- **Resource-manager** advises on whether to spawn/park workers and how to allocate remaining token budgets.
- **Hiring-manager** decides when a new worker session should be created or an idle one retired.
- **Head-of-comms** ensures status flows clearly between leadership and workers.
- **Prompt-engineer** helps craft clear, unambiguous task prompts for Codex workers.

### Implementation (Codex/OpenClaw sessions — do the actual work)

```
codex-cc-research-network     — DONE. Produced NETWORKING.md.
codex-cc-research-subagents   — DONE. Produced SUBAGENTS.md.
codex-cc-product-plan         — ACTIVE. Updating architecture docs.
codex-cc-impl-infra           — ACTIVE. Consolidation: bind fix, dead file cleanup.
codex-cc-impl-ui              — DONE. UI converged to server-rendered ui.js.
codex-cc-review               — ACTIVE. Full code review.
```

## NON-GOALS (unchanged)

- No write/control actions from the UI
- No public internet exposure
- No multi-user auth
- No persistent database
- No more planning docs
