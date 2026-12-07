# Issue writing — global standard

**Audience:** every session and subagent, in every repository.
**Source:** ADR-0005 in `~/.claude/docs/adr/`. The procedure and templates live in the
`write-pbi` skill (`~/.claude/skills/write-pbi/SKILL.md`) — the single source of truth.

**Before any `gh issue create` or `gh issue edit` of planned work (PBI, EPIC, bug), load the
`write-pbi` skill and follow it.** That includes issues filed by other skills (e.g.
`plan-to-issues`) and by subagents.

The bar, in short: user story; root cause in one sentence with evidence; Given / When / Then
acceptance criteria each naming its test or command, covering limits, failure paths,
authorization and accessibility; a decided implementation approach (data, interfaces, errors);
concrete touch sets and dependency waves; the first failing test by name; the project's DoR /
DoD verbatim. An implementer must be able to start from the issue alone without making a design
decision.

A project's own rule supplies specifics (labels, hierarchy, DoR / DoD text, commands) and may add
sections; it never removes one or lowers this bar.
