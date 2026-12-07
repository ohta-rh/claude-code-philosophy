# ADR-0003: Promote gate-design and worker-hygiene lessons to the global harness

- Status: accepted
- Date: 2026-11-20
- Decided by: user ("OK格上げして", 2026-11-20), contents selected by the agent

## Context

A project harness improvement (cuon-inc/isuzu, ADR-0053–0055 there) produced lessons that
are not specific to that project:

- A secret-scanning PreToolUse hook needed three review rounds for one class of hole: commands
  the parser could not resolve (newlines, heredocs, `bash -c`, global git options) were allowed
  instead of scanned, and one fix reopened an earlier hole.
- Workers committed secret-shaped test literals, left `sed -i` backup files, and re-sent reports
  from leftover timers.
- A `noqa` without its exception row passed `make check` and two reviews, then turned CI red,
  because the aggregate target does not run CI's exception checks.
- ADR numbers collided three times between parallel workers.

The global `CLAUDE.md` already costs about 11k tokens per session and subagent, so new
material should not grow it.

## Decision

- Gate and shell-test design goes into a path-scoped rule, `rules/gate-design.md`. It loads
  only when hook, gate, workflow, settings or shell files are touched.
- Worker hygiene goes into the subagent contract paste block (section 7). That block is what
  actually reaches workers.
- Assigning ADR numbers for parallel writers goes into `rules/adr.md`.
- One line, "Local green is not CI green", goes into the Verification section of `CLAUDE.md`.

We do not promote the project's tools (the secret gate, `next_adr.py`,
`resolve_doc_conflicts.py`), which depend on that repository's layout. We also do not promote
its one-integration-PR policy, because the global default is to push to `main`.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Path-scoped rule + contract + one CLAUDE.md line (chosen) | Reaches workers; little always-loaded context | The gate rule only loads for matching files |
| Everything into `CLAUDE.md` | Always visible | Grows an already oversized file; lowers adherence |
| Keep it project-only | No global change | The same holes recur in every repo that writes hooks |

## Consequences

- Hook and gate work in any repository starts with the fail-closed parsing checklist.
- Workers receive the hygiene rules through the paste block.
- Repos that already have a stricter local rule (isuzu's `harness-scripts.md`) keep it; the
  project rule wins on conflict.
