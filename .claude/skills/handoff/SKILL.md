---
name: handoff
description: >-
  Save a resumable snapshot of the current work so it can be picked up later (by
  you, a teammate, or a fresh session), or resume from a previously-saved one.
  TRIGGER when the user says things like "handoff", "create a handoff", "save
  progress / state", "pause here", "wrap up for now", "I'll continue later", or
  "resume / pick up where I left off / continue from the handoff". Project-agnostic:
  works in any repo. Writes/reads a HANDOFF.md at the repo root.
---

# handoff

Capture everything needed to resume work later — or resume from an earlier
snapshot — with no loss of context. The artifact is a single **`HANDOFF.md`** at
the repository root (or project root if not a git repo).

## Modes

Pick the mode from the user's words / the `args`:

- **save** (default) — when the user wants to pause, wrap up, or record state.
  Includes "handoff", "save progress", "pause", "continue later".
- **resume** — when the user wants to continue: "resume", "pick up where I left
  off", "continue from the handoff", "what was I doing".

If `HANDOFF.md` already exists and the intent is ambiguous, ask whether to
**update** it (save) or **resume** from it.

---

## SAVE — write/update HANDOFF.md

1. **Gather real state** (don't guess — inspect):
   - `git rev-parse --abbrev-ref HEAD` (branch), `git log --oneline -8`,
     `git status -s`, and `git diff --stat` for uncommitted work. Note unpushed
     commits: `git log --oneline @{u}..HEAD` (ignore error if no upstream).
   - The current TODO list (if one is active this session) and what's
     in-progress vs done.
   - Any servers/processes you started, ports in use, and how to start/stop them.
   - Build/test/run commands that are known to work (from the session or scripts).
   - Open questions, decisions made (and why), and gotchas hit this session.
2. **Write `HANDOFF.md`** at the repo root using the template below. If it already
   exists, **update it in place** (refresh the snapshot) rather than appending a
   second copy — keep it to one current snapshot. Preserve any still-relevant
   "Decisions" entries.
3. **Stamp the date.** Use today's date from the environment, or run `date '+%Y-%m-%d %H:%M'`.
   Convert relative dates ("yesterday", "next week") to absolute.
4. **Be concrete and self-contained.** A reader with zero memory of the session
   must be able to act. Reference exact `file:line`, commands, and slugs/IDs.
5. **Do not include secrets** (tokens, keys, passwords, full `.env` values).
6. **Don't auto-commit** unless the user asks. If the repo's convention forbids AI
   attribution in commits, honor it. Offer to commit/push at the end.
7. Tell the user the path and give a 2–3 line summary of what you captured.

### HANDOFF.md template

```markdown
# HANDOFF — <project name>

> Last updated: <YYYY-MM-DD HH:MM> · branch: `<branch>` · <N> unpushed commit(s)

## Current goal
<1–2 sentences: what we're trying to achieve right now.>

## Status / where we stopped
<The single most important paragraph: exactly what state things are in and the
last thing that happened. The "if you read nothing else" section.>

## In progress (resume here)
- **Task:** <the one active task>
- **State:** <what's done within it, what's half-done, the exact next action>
- **Files involved:** <path:line, …>

## Next steps
1. <ordered, concrete next actions>
2. …

## Done recently
- <recent milestones / merged work, newest first>

## How to run / test / build
```bash
<commands that actually work — dev server, tests, build, etc.>
```
<Note ports, env vars, and how to stop anything long-running.>

## Key files & layout
- `<path>` — <what it is / why it matters>

## Decisions & rationale
- **<decision>** — <why>, so we don't re-litigate it.

## Open questions / blockers
- <questions needing the user, external blockers, things to confirm>

## Gotchas / environment notes
- <traps, flaky steps, machine-specific quirks discovered this session>
```

---

## RESUME — re-orient from HANDOFF.md

1. **Read `HANDOFF.md`** at the repo root. If absent, say so and offer to look at
   recent `git log`/`git status` instead.
2. **Check what changed since it was written:** `git log --oneline` since the
   handoff's "Last updated" / last listed commit, and `git status -s`. Flag any
   drift between the handoff and reality (e.g. files moved, commits added).
3. **Verify the "resume here" task is still valid** — confirm referenced files
   still exist (a stale handoff may name moved/renamed files).
4. **Summarize back** to the user in a few lines: the goal, where things stopped,
   and the concrete next step — then proceed with that step (or ask if it needs a
   decision).

---

## Notes

- One `HANDOFF.md` per repo, always current — overwrite/update, don't accumulate
  copies. (For history, the user can rely on git.)
- Keep it tight: it's a launchpad, not documentation. Link to deeper docs
  (README, plan.md, design docs) rather than duplicating them.
- If there's no git repo, still write `HANDOFF.md` at the project root and gather
  state from the filesystem and session instead of git.
