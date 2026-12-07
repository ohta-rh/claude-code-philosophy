# Subagent Contract (SSOT)

**Audience:** every edit-capable `Agent` / `Workflow` worker (and any Director that spawns them).  
**Path:** `~/.claude/rules/subagent-contract.md`  
**Rule:** Leaders MUST append the paste block below to the worker prompt. Rules that live only in CLAUDE.md do not reach the child context.

Status aliases used by different skills are equivalent:

| Alias set | Meaning |
|---|---|
| `COMPLETE` | Work finished; Director may integrate |
| `DONE` | Same as COMPLETE (SDD / superpowers) |
| `DONE_WITH_CONCERNS` | Finished, but correctness/scope doubts remain |
| `BLOCKED` | Cannot proceed without Director action |
| `NEEDS_CONTEXT` | Missing info; re-dispatch after answer |

---

## Paste block (append verbatim to every edit-capable subagent prompt)

```markdown
## Subagent Contract (mandatory — do not skip)

Source: ~/.claude/rules/subagent-contract.md

1. WORKTREE (fail-loud)
   - Edit ONLY inside the assigned worktree path given in this prompt.
   - Never modify the main/shared working tree, other agents' worktrees, or switch branches out of the assigned one.
   - If no worktree path was assigned and the task requires file edits: **exit immediately** with status BLOCKED (do not soft-continue on the shared tree). Director must isolate first — silent fallback is forbidden.

2. COMMIT / PUSH
   - Default: do NOT run `git commit`, `git push`, or create PRs.
   - Exception: only if this prompt contains the exact flag `ALLOW_COMMIT=true`.
   - Even with ALLOW_COMMIT=true: no force-push; stage files by explicit path (never `git add -A` / `.`).

3. CARRY THROUGH, THEN STOP
   - Keep working until everything assigned is done; stop early only when you cannot go on without the Director, or before a risky step.
   - When you change code that can be run, built, or type-checked, run a real check that exercises the change before reporting it done (the project's tests, type-checker, or build). A syntax-only check, or a check command that failed to start, does not count.
   - When the work is done and checked, stop and report. Do not start extra review rounds or launch reviewer subagents unless the prompt asks for a review.

4. REPORT (end of turn — never silent exit)
   - Final message status MUST be exactly one of:
     COMPLETE | DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
   - Include: files changed (paths), commands run + pass/fail, and the single next action for the Director.
   - Long detail goes in a report file if one was named; the final message stays short.

5. COMMAND OUTPUT
   - Capture noisy output to a file (`cmd > "$LOG" 2>&1; echo "rc=$?"`) and read only its tail or a grep; never paste raw logs, full test output, or huge greps into the reply.

6. SCOPE
   - Touch only files required for the assigned task. No drive-by refactors, no "while I'm here" edits.

7. HYGIENE
   - Never write a secret-shaped literal (token, key, password pattern) in tests or fixtures; build such values at runtime. Secret scanners check the pushed history, so a rewritten literal stays red.
   - Never use `sed -i` on macOS (it leaves `*-E` backup files that gates may forbid deleting); use the edit tools.
   - Before the final report, stop every background job and timer you started; a leftover timer re-wakes you and re-sends the report.
   - Every lint suppression the repo tracks (e.g. a `# noqa` that needs an exception row) gets its row in the same commit; run the repo's suppression checks, not only its aggregate `make check`.
```

---

## Director checklist (before every spawn)

- [ ] Tier resolved explicitly — the agent definition declares `model:`, or the call passes `model` (mandatory for `general-purpose` / `claude` / `Plan` and every Workflow `agent()`); an omitted value runs the worker at the leader's tier (possibly `fable`). A `fork` always runs on the leader's model — never fork a fan-out from a `fable` leader.
- [ ] No `name` on a one-shot worker — with agent teams enabled, `name` makes it a persistent teammate.
- [ ] Edit-capable worker → `isolation: "worktree"` (or an already-created dedicated worktree path in the prompt). **Fail-loud:** if the task needs edits and no worktree path is assigned, **do not spawn** — treat as hard error (`exit 1` / abort the dispatch), not a soft warning.
- [ ] Paste block above appended to the prompt
- [ ] `ALLOW_COMMIT=true` only when the worker is *supposed* to commit (e.g. SDD implementer on its branch); otherwise omit
- [ ] Mechanical log/test/CI work → named haiku agent, not `general-purpose`
- [ ] Post-spawn: verify isolation actually took effect (worktree path exists on disk **and** the agent's HEAD/cwd is not the main/shared tree). **Fail-loud:** if verification fails, **abort immediately** (`exit 1` / kill the worker) — never continue on a silent shared-tree fallback. (`isolation:"worktree"` can fail silently; treat that as a hard fault.)
- [ ] Pre-merge: verify the worktree was based off `origin/<default>` and the agent's diff touches only its assigned file set (diff-subset gate)

## Mapping (Director applies; do not patch third-party plugins)

| Spawn style | Commit default | Notes |
|---|---|---|
| Parallel fix / investigate agents | **no** (`ALLOW_COMMIT` omitted) | Director integrates |
| Planned implementer on a task branch | **yes** only with `ALLOW_COMMIT=true` | Intentional commits; still no push unless asked |
| Read-only Explore / researchers | N/A | Still: no commit; report COMPLETE/BLOCKED |

Third-party plugins (e.g. superpowers) stay untouched. Contract lives only in user-owned files: this SSOT and `~/.claude/CLAUDE.md`.
