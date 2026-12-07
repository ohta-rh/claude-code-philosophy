# ADR-0004: Treat a declared absence as an autonomous context

- Status: accepted
- Date: 2026-11-20
- Decided by: user ("これをグローバルに", 2026-11-20, on the proposal to promote the rule)

## Context

The global rule on asking defined autonomous contexts as cron / scheduled routines /
background jobs / subagents. An interactive session in which the user leaves was not covered.
On 2026-11-19, in `cp-abc-app`, the user gave a multi-issue task ("223全部やってPR出して") and
then said "私は寝る". The session finished the code, documents, audit and PR without asking,
ran only a read-only plan against production, and held the production apply for the user's
return. That behaviour was a judgment call of that session, not something the harness
prescribed; another session could equally have blocked on a question nobody would answer, or
read the absence as permission to finish everything including the apply.

## Decision

We treat the user saying they are away (「寝る」「離席する」, "going to bed", "afk") as the
start of an autonomous context that lasts until their next message. We do not ask during it,
and we carry every reversible piece of the requested work to completion. We do not treat the
absence as wider authority: production changes, outward-facing actions and destructive
operations are held unless the user authorized that specific action before leaving. The
report on their return leads with what was done, what was held, and why.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Declared absence = autonomous, authority unchanged (chosen) | No stalled turn; nothing irreversible happens unseen | Held steps wait until the user is back |
| Leave it to each session's judgment | No rule to maintain | Outcome varies: a blocked question, or an unrequested production change |
| Absence = finish everything, including held actions | Work is fully done on return | Irreversible actions run with nobody able to stop them; contradicts the machine-gate model |

## Consequences

`CLAUDE.md` (*Asking the User*, Form) states the rule next to the existing autonomous-context
bullet. Project rules that restrict specific actions (for example a repository's rule on
cloud-resource commands) still apply unchanged during the absence. A step held this way is
raised on return as a decision with a recommendation, per *No Leftovers*.
