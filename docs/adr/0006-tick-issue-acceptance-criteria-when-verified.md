# ADR-0006: Tick an issue's acceptance criteria when they are verified

- Status: accepted
- Date: 2026-11-26
- Decided by: user ("あとACチェックしたらissueのACにチェックつけろ。", 2026-11-23; "ルールにしろ", 2026-11-26)

## Context

Issues written to the global standard (ADR-0005, the `write-pbi` skill) carry acceptance
criteria as checkboxes in the issue body. Sessions verified those criteria and reported the
result in the conversation or the PR, but left the boxes in the issue unticked. The issue
then showed no progress, and the user had to ask whether the criteria had been checked or
tick them by hand. Editing an issue body is an outward-facing action, so without a standing
rule a session had no clear authority to do it unasked.

## Decision

We tick an acceptance criterion's checkbox in the GitHub issue body in the same turn in which
we verify it. We tick only criteria confirmed by a real check; a criterion that failed, or
whose check did not run, stays unticked and is named in the report with the reason. The edit
changes only the checkbox. We do not close the issue or rewrite the criteria under this rule.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Tick the box in the issue body when verified (chosen) | The issue itself shows what is verified; no follow-up question | Each verification adds one issue edit; a concurrent body edit must be re-read first |
| Report verification in the conversation or PR only | No outward-facing edit | The issue stays stale; the user re-asks or ticks by hand |
| Post a verification comment instead of ticking | Leaves an audit trail with evidence | The checkboxes still show no progress; comments pile up |

## Consequences

`CLAUDE.md` (*Verification*) states the rule and serves as the standing authorization for
this one kind of issue edit. The body is fetched immediately before the edit so another
writer's change is not overwritten. A ticked box now means "verified by a check that ran",
so ticking on intent or on a partial check is a defect of the same kind as reporting an
unrun check as passed.
