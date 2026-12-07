# Architecture Decision Records (ADR)

**Audience:** every session and subagent, in every repository.
**Path:** `~/.claude/rules/adr.md`
**Rule:** when a decision is made, an ADR is written in the same change. A decision that
lives only in a conversation, a commit message, or a plan is lost by the next session.

## What counts as a decision

Record an ADR when a choice has real alternatives and a future reader would ask "why this?":

- Architecture and structure (app shape, layering, module boundaries, data model shape).
- Technology selection (framework, library, service, hosting, toolchain) and its version line.
- Cross-cutting rules (testing strategy, auth/session approach, error and caching policy,
  documentation format, issue/branch/release process).
- Reversing or narrowing any earlier ADR.

It applies **whoever made the call** — the user, or you deciding under the "decide yourself,
name the call" rule. Deciding without asking is fine; deciding without a record is not.

Not ADR material: local implementation details, naming inside one module, a bug fix with no
design choice, anything an existing ADR or repo rule already answers.

## Where

1. Use the repository's existing ADR location and conventions (look for `docs/adr/`,
   `doc/adr/`, `docs/decisions/`, `adr/`, and what the repo's `CLAUDE.md` / rules say).
   Match its template, numbering, language, and index file. The repo's own rule wins over
   this file.
2. If none exists in a repository the user owns: create `docs/adr/` with
   `0001-record-architecture-decisions.md`, a `template.md`, and an index, then add the ADR.
3. In a repository shared with other people that has no ADR practice, do not introduce one
   uninvited: put the same content (context / decision / options / consequences) in the PR
   description and name the missing ADR practice in one line of the final report.

## Form

- File: `NNNN-kebab-title.md`, sequential, zero-padded, never renumbered or reused.
- **Parallel writers:** when several workers may add ADRs at once, the Director assigns each one its number before dispatch (or the repo's reservation tool does). A worker never picks "the next free number" itself — that collided three times in one delivery (2026-11-20).
- One decision per ADR. Title states the decision, not the topic
  ("Use PostgreSQL for the primary store", not "Database").
- Sections: **context** (facts and constraints only), **decision** ("we do X / we do not do
  Y"), **options considered** (table: option / pros / cons, including the rejected ones),
  **consequences** (what improves, what is accepted as a cost, what must be upheld from now on).
- Cite the evidence the decision rests on (research doc, primary-source URL, measurement,
  file:line). A version or price is written with the date it was verified.
- No task lists or checklists — those belong in issues.

## Lifecycle

- **Same change:** the ADR lands in the same commit / PR as the code or document that
  embodies the decision, and is added to the ADR index in that change.
- **Status reflects reality:** `accepted` once the repository follows it. A decision you made
  under delegated authority is recorded as accepted and listed in the final report, so the
  user can overturn it — by a superseding ADR, not by an edit.
- **Never edit an accepted decision.** To change it, add a new ADR and mark the old one
  "Superseded by ADR-NNNN". Fixing typos and dead links is not a change of decision.
- **Before deciding, read the existing ADRs.** Re-litigating a recorded decision without new
  evidence is a defect; contradicting one without superseding it is a worse one.

## Final report

Any turn that added or superseded ADRs lists them in the final message, one line each:
number, decision, and whether the user made it or you did.
