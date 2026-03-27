# Review Note

Last reviewed: 2026-03-26

The repo is mostly consolidated now. The remaining problems are cleanup problems, not architecture problems.

## Delete This

- `.tmp-review/` is just local review debris. Do not let screenshots and dump files hang around.
- `package-lock.json` should be deleted and regenerated only if this repo is going to keep using npm installs in a committed state. Right now it mostly memorializes the dead React/Vite branch.
- `docs/UI_PLAN.md` is explicitly marked stale, which is another way of saying it wants archival or deletion.

## Fix Or Delete These Docs

- [README.md](/home/tripp/projects/claw-control-center/README.md) still teaches LAN-first access and `?token=` URLs. That is stale and risky.
- [ARCHITECTURE.md](/home/tripp/projects/claw-control-center/ARCHITECTURE.md) still claims [src/config.js](/home/tripp/projects/claw-control-center/src/config.js) defaults to `0.0.0.0`. It does not. Leaving that sentence in place is pure drift.
- Any doc that still says "optional LAN mode" without saying whether it is actually supported in the shipped default is ambiguity, not documentation.

## Remaining Ambiguity To Kill

- Decide whether `docs/` is archival reference or active input. Right now it still feels half-alive.
- Decide whether LAN phone access is still a supported path. If yes, document the exact secure posture. If no, stop mentioning it in user-facing docs.
- Decide whether URL token flow is supported. If not, delete every mention of it.

## Ruthless Recommendation

Do one more pass and remove everything that says "historical," "stale," or "optional" without earning its keep. The code path is finally singular. The docs should stop acting like the old branches might come back.
