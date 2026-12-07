# ADR-0005: One global issue-writing standard, the write-pbi skill

- Status: accepted
- Date: 2026-11-21
- Decided by: user ("これは個別最適したくないので、issueライティングルールとして、skillかグローバルルールにしたい", 2026-11-21, in `insta-modoki`). Form (skill + always-loaded pointer rule) by the agent.

## Context

In `insta-modoki` (2026-11-20) 51 PBIs were filed from a project rule whose template had only
purpose / scope / touch set / AC with 確認方法 / DoR / DoD. The user judged them weak against the
PBIs of `x-modoki-v2` (e.g. issue #110: user story, root cause with `file:line` evidence and a
reproduction, decided implementation approach, first failing test by name) and `cuon/isuzu`
(`.claude/rules/pbi.md`: root cause with evidence, Given / When / Then AC, DoR / DoD, waves). Each
repository had grown its own issue rule; the bar depended on which repository a session was in.
The global `plan-to-issues` skill had a third, weaker shape (a five-slot brief).

## Decision

- The issue-writing standard is global and lives in one place: the `write-pbi` skill
  (`~/.claude/skills/write-pbi/SKILL.md`).
- An always-loaded pointer rule (`~/.claude/rules/issue-writing.md`) makes every session load
  the skill before filing or editing planned work.
- Project rules supply specifics (labels, hierarchy, DoR / DoD text, commands) and may add
  sections, but never remove one or lower the bar.
- `plan-to-issues` defers to `write-pbi` for issue bodies instead of its own five-slot brief.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Global skill + pointer rule (chosen) | One bar everywhere; the procedure loads only when filing; the rule guarantees it is loaded | Projects must keep their DoR / DoD text in their own rule |
| Global rule only (whole procedure always loaded) | Never missed | Costs context in every session, even ones that never file issues |
| Per-project rules (status quo) | Fits each repo | The bar drifts; the weak shape was copied into a new repo |

## Consequences

- New repositories get the full bar without copying a rule.
- Existing per-project issue rules (`x-modoki-v2`, `isuzu`) stay valid as project specifics;
  where they are stricter they keep applying.
- A change to the standard is a change to the skill plus a superseding ADR here.
