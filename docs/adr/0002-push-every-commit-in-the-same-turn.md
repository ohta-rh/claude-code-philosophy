# ADR-0002: Push every commit in the same turn

- Status: accepted
- Date: 2026-11-19
- Decided by: user ("pushまで終える、をハーネス更新しといて", 2026-11-19)

## Context

The /insights report of 2026-11-19 (85 sessions, 2026-07-13 to 2026-11-19) found sessions
that committed but never pushed, notably /daily-note runs, which the user had to correct
("pushしろよ"). When a push was attempted, SSH failed for lack of keys. The global Git
Workflow rule allowed pushing only on request, and the vault `daily-note` skill said
"Do not push unless asked". The user works by "build fast, fix fast" and tolerates cheap,
visible errors; an unpushed commit is an invisible one, so it is not caught by that loop.

## Decision

We push every commit in the same turn when the branch has a remote, without a separate
request. On SSH failure we retry over HTTPS with the gh credential helper before reporting a
blocker, and we confirm with `git status -sb`. We do not change when a commit is made: that
still happens on request or by the task's own workflow.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Push every commit (chosen) | Removes the invisible failure; matches user intent | A wrong commit becomes public sooner (force push stays blocked) |
| Fix only the `daily-note` skill | Smallest change | Same leftover recurs in other repos |
| Stop hook that blocks on unpushed commits | Machine-enforced | Can loop in repos where a push is legitimately impossible; not requested |

## Consequences

`CLAUDE.md` (Git Workflow) and `~/vault/.claude/skills/daily-note/SKILL.md` now require the
push. A local-only commit counts as a leftover under *No Leftovers*. Repos with no remote
are reported in one line instead.
