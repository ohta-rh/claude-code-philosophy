# ADR-0001: Record architecture decisions

- Status: accepted
- Date: 2026-11-19
- Decided by: user (rules/adr.md directive, 2026-11-18)

## Context

`rules/adr.md` requires every architecture, technology, or cross-cutting-rule decision to be
recorded as an ADR. This repository (`~/.claude`, the global harness) had no ADR location.

## Decision

We record harness decisions as ADRs in `docs/adr/`, numbered `NNNN-kebab-title.md`, using
`template.md`, and list each one in `README.md`.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| `docs/adr/` in this repo | Matches `rules/adr.md` default; reviewable next to the rules | One more folder in `~/.claude` |
| Commit messages only | No files | Lost to the next session; not indexable |

## Consequences

Every change to a cross-cutting harness rule lands with its ADR. Accepted ADRs are never
edited; they are superseded.
