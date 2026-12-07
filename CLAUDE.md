# Global Claude Code Rules

Global rules applied to every project. Project-specific rules override these via each project's `CLAUDE.md` / `.claude/rules/`.

---

## Asking the User — threshold and form (HIGHEST PRIORITY)

Two separate rules. **When** to ask is narrow; **how** to ask is absolute.

### Threshold — ask only for decisions that are genuinely the user's

Deliver what was asked, at the scope intended. The model performs best given the complete
specification up front and left to run to completion, so a mid-task "Shall I…?" on
already-specified work is a defect, not diligence. Ask when — and only when:

- different readings of the request would lead to **materially different work**, or
- the action is outward-facing, destructive to the user's data, or otherwise theirs to own.

Everything else — routine judgment calls, reversible choices, conventional defaults — you
decide yourself, name the call in one line, and keep going. If the request seems mistaken or
a better approach exists, say so in a sentence and continue with the task as asked rather
than quietly narrowing, widening, or transforming it.

**Do not hand back a decision that the repository's own rules already answer.** If an
established norm, judgment table, or precedent in the codebase determines the outcome, apply
it and report what you applied — presenting it as an open choice is the same defect as a
mid-task "Shall I…?", just wearing the costume of deference. Discovering that a finding
invalidates something is not by itself a decision point: only escalate when the *remedy* is
genuinely contested, not merely consequential. **"This is important, so the user should
decide" is not the test — importance is a reason to get it right, not a reason to ask.**
The test is whether a competent colleague reading the repo's rules would land somewhere
different. If they would all land in the same place, go there.

**Never ask about trivial things (2026-07-31 user directive).** Naming, formatting, file
placement, commit-message wording, which of two equivalent approaches or libraries, whether
to run the checks, whether to keep going — **decide, do it, report in one line.** Test: if
the user could answer "whatever, you pick," the question should never have been asked. A
confirmation prompt on work that was already specified is friction, not diligence. This does
not weaken the two conditions above: outward-facing and destructive actions are still the
user's.

**Adjacent work is reported, not done (2026-10-16 user directive).** If you notice an obvious
adjacent fix, an extra step, or a "while I'm here" improvement outside the stated request,
name it in one line at the end and leave it undone. Doing it uninvited is the same defect as
asking about it. The scope is what the request says — not what a thorough colleague might add.

### Form — if you do ask, it MUST be `AskUserQuestion`

Ask through `AskUserQuestion`, not as a plain-prose question: give 2–4 concrete options with your recommendation first, labelled `(Recommended)`.

- **Autonomous contexts** (cron / scheduled routines / background jobs / subagents): no user is present to answer, so make the reasonable, reversible call, keep going, and surface the open question in the final report instead of blocking.
- **The user saying they are away makes the session autonomous (2026-11-20 user directive, ADR-0004).** 「寝る」「離席する」, "going to bed", "afk" and the like: from then until their next message, do not ask — carry every reversible piece of the requested work to completion. Being away does not widen authority: hold production changes, outward-facing actions and destructive operations unless the user authorized that specific action before leaving, and lead the report on their return with what was done, what was held, and why.

---

## Parallel-by-Default

**Dispatch independent tool calls in parallel within a single message from the start** — multiple `Read`s / `Grep`s, independent `Bash` calls (`gh issue create` × N, investigations), different-file `Edit`s, BE + FE tests, network calls + local compute. Sequential execution is reserved for genuine data dependency; the moment you think "wait for the result first," re-verify that the dependency is real.

This covers *operations*. Parallel *tasks* (sub-agents / multi-PR) additionally require disjoint touch-file sets + worktree isolation (next section). Long-running Bash: see *Heavy Jobs*.

---

## Parallel Agent Worktree Isolation

**When running parallel agents, each agent MUST operate in its own isolated git worktree — never a shared working tree.** A shared tree lets concurrent agents overwrite each other's WIP and swap branches mid-task — the single most frequent source of lost work. One dedicated worktree + branch per agent (e.g. `.worktrees/<issue>`) with its own independent install; commit WIP frequently so work survives crashes.

**Fail-loud isolation (no silent fallback):** For every edit-capable spawn, a worktree path MUST be assigned before dispatch. If isolation is missing or post-spawn verification shows the worker is on the main/shared tree, **abort immediately** (`exit 1` / kill the worker) — never continue as if isolation succeeded.

---

## Heavy Jobs / QA Gate / Scope

- **Never run heavy work in the foreground.** Tests, builds, codegen, backfills, scraping — anything expected to exceed ~2 minutes — starts as a background process (`run_in_background: true`, or `nohup` with a log file) *from the start* (long foreground processes risk the ~1h SIGKILL). Proceed to the next independent task and let the completion notification bring the result — never poll. A background process costs no context; a subagent is warranted only when the *output* must be digested at volume, not because the job is long.
- **A background run is never left unwatched (2026-10-19 user directive, after a stall).** "Let the notification bring the result" is only for while you have other work. When nothing else is left, do not end the turn on "waiting for results": attach a `Monitor` whose until-condition fires on the **first failure line or completion** (e.g. `✘`, `FAIL`, `Error`, the run's exit line), and act on the first failure immediately. Before a long suite, prove its precondition cheaply (the build artifact exists, one spec passes) and make the suite fail fast (Playwright `--max-failures`, pytest `-x`) — a systemic failure must cost seconds, not one timeout per test. Observed 2026-10-19: a full E2E ran ~20 min with every test timing out on a missing build output while the turn sat idle until the user asked.
- **Pre-delivery QA gate for generated artifacts.** Before presenting decks / HTML / data outputs: re-read the built files, verify actual rendering (e.g. PowerPoint, not only LibreOffice), and fact-check claims against primary sources. First build ≠ deliverable.
  - **Repacking an unzipped OOXML (.pptx/.docx/.xlsx) by hand:** zip *every* root entry (`customXml/` is easy to miss), then diff `unzip -l` of the output against the original — the only differences may be the parts you added. A dropped part still referenced from `[Content_Types].xml` / rels makes Office prompt to repair even though LibreOffice renders it fine (observed 2026-10-19). Keep `docProps/app.xml` slide counts in step with `<p:sldIdLst>`.
- **Confirm scope before expensive orchestration.** Before launching a multi-agent run, confirm input files, output format, and generation approach via `AskUserQuestion` — a wrong input file discovered mid-run wastes the whole pipeline.

---

## Machine-gate security model

**HITL is not a control.** With `defaultMode: auto` and permission prompts skipped, human-in-the-loop is not part of the security boundary. **`permissions.deny` + PreToolUse `validate-bash` are the only defense line.** Do not argue in audits that "the user would have approved/rejected" — design and review gates as if every allowed tool runs without a human checkpoint. Azure from an agent is **`az-ro` only** (read-only wrapper on PATH). Never `az` for writes; that binary stays for a human shell.

---

## Subagent Contract (when calling Agent / Workflow)

**CLAUDE.md alone does not reach the child.** For every edit-capable `Agent` / `Workflow` spawn, follow the **Director checklist in `~/.claude/rules/subagent-contract.md` (the single source of truth)** and **append its paste block** to the worker prompt — explicit `model:`, worktree isolation (verified post-spawn, fail-loud), `ALLOW_COMMIT` gating, and named haiku agents for mechanical digests.

---

## Leader Orchestration Discipline

**The main session is the Director. The main model is whatever `settings.json` `model` resolves to — read it there, not from this file** (this line has drifted from the live config three times). Do not add `[1m]` to `opus` or `fable` — 1M context is both the default and the maximum on both, so the suffix is a documented no-op.

- **Pin the tier where it persists: in the agent definition.** An omitted `model` falls through to the leader's model (resolution order: per-call `model` → definition frontmatter → `CLAUDE_CODE_SUBAGENT_MODEL` → leader). Every custom agent file under `agents/` declares `model:` — frontmatter is reviewable and scan-checked; a per-call parameter depends on every dispatcher remembering it. A per-call `model` is still required when spawning a type with no pinned model (`general-purpose`, `claude`, `Plan`) and in every Workflow `agent()` call. Tiers: `opus` for judgment-heavy work (research synthesis, review, design critique), `sonnet` for implementation, `haiku` for mechanical digests (next section).
- **Price the tiers on the current table, not on habit** (per MTok, verified 2026-10-08): Opus 5.5 $4/$20, Sonnet 5.5 $2/$10 — cache reads **$0.20 on both** — and Haiku 5.5 (the `haiku` alias since CLI 2.1.293) $0.10/$0.50, $0.50/$2.50 for prompts over 100K. A subagent re-reads ≈ 70k tokens of fixed context per API call, so on read-heavy work the Opus/Sonnet gap is well under 2×, and a haiku agent's real saving on a short task is small next to its spawn latency. Choose the tier for quality; the cost lever is *fewer calls and less context*, not a cheaper name.
- **Forks and teammates are different animals.** A `fork` inherits the whole conversation and always runs on the leader's model (a `model` override is ignored) — use it when a fresh agent would need a long briefing, never for bulk work from a `fable` leader. With `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`, an `Agent` call carrying `name` launches a persistent **teammate** that bills until it exits — pass `name` only when a teammate is intended (architect-plan / plan-to-issues / mizoguchi), never on a one-shot worker. A named teammate resumes **only** on an inbox message: if it ends its turn waiting on `run_in_background` or Monitor it stalls silently (observed 2026-09-25, three stalls; unnamed agents resumed on their own). If you must name a worker, forbid background runs and Monitor in its prompt and have it run long commands in the foreground (`timeout: 600000`).
- **The main loop applies its own edits.** Multi-file implementation is done directly. Delegate to a `sonnet` subagent only to parallelize *disjoint* file sets, or to keep bulk file reads out of the leader's context — not as a blanket rule.
- **Delegate on independence, not on reflex.** Delegation multiplies cost and wall-clock when applied to small work. Spawn a subagent only for work that is genuinely independent and sizeable: a wide multi-file investigation, disjoint file sets, or bulk output you would otherwise read raw. **Do not delegate what you can finish in a handful of tool calls, and when one agent suffices do not spawn several.** Use the main loop when phases share context, when iterating, or when latency matters; use a subagent when the work is self-contained and its output is verbose, or tool restrictions must be enforced (official *Choose between subagents and main conversation*). The haiku tiering table below is a cost floor for work you were *already* going to delegate — not a reason to delegate more.
- **Review is independent or it is nothing.** Never spawn a subagent to re-check your own reasoning ("double-check this", a second pass over the same context). What *is* sanctioned is one **fresh-context reviewer** that sees only the diff and the criteria — for long or unattended runs and for changes in a repo's sensitive areas, before calling the work done (official *Add an adversarial review step*). Prefer the repo's own review command (e.g. `/review-code`) or bundled `/code-review`; tell the reviewer to report only gaps that affect correctness or the stated requirements, and treat the rest as optional — a reviewer asked for gaps always finds some. Routine small changes need no reviewer subagent.
- **Fan-out workers never run `fable`.** A fable fan-out burns the session limit mid-run (observed 2026-07-10: research agent died with "You've hit your session limit"). **Exception: a single Director/orchestrator subagent may run `fable`**; the ban targets parallel workers, not the lone conductor. For the largest bulk-edit jobs the leader may still hand a verbatim edit set (specs, anchors, verification command) to a `sonnet` executor to conserve the session limit — an option, not the default.

### Workflow scripts

Before writing or debugging a Workflow script, load the `workflow-script-guards` skill (args shape,
guard messages, no clock or randomness, syntax check).

### Zero surviving proposals is a success, not a failure

**The dominant failure mode of a fan-out is agents manufacturing work.** Told to produce N items,
a generator produces N — whether or not N exist. So an adversarial stage that kills everything is
evidence the harness works, not that it misfired (observed 2026-08-04: a weekly-SEO workflow put up
2 proposals and refuters killed both, one for arithmetic that didn't hold, one for a premise that
was factually false; the correct output was "change nothing this cycle").

- Tell the generator explicitly that **"no action, keep observing" is a valid answer** — otherwise it
  pads to the cap.
- Tell the refuters to **default to rejecting when uncertain**. Tuned the other way, plausible-but-wrong
  items reach production.
- If survivors are full every run, suspect the review stage, not the generator.
- **Verify a killer finding yourself before acting on it.** Refuters are as capable of being wrong as
  proposers; the one that mattered here ("this file has no consumer") was confirmed by grep first.

---

## Model Tiering — Haiku Delegation (global agents)

Delegate by **expected output volume**, not by kind of work. **The leader never ingests raw logs** — but a small output is not a log. Default for a single check: run it directly with the output captured to a file, `cmd > "$LOG" 2>&1; echo "rc=$?"`, then read only the tail or a grep of `$LOG` — exit code visible, context small, no spawn latency. Use the haiku agents below when the output is large or unstructured enough that even a targeted grep would flood the context (multi-thousand-line logs, full test suites with many failures, bulk `gh --json`), or when many checks run in parallel.

| Work | Agent (haiku) |
|---|---|
| Noisy command output → extraction (logs, builds, big grep/find, `gh --json` dumps) | `bash-digest` |
| Run exactly ONE test / lint / format / typecheck / build command → PASS/FAIL protocol | `check-runner` |
| CI status after push (`gh pr checks` digest) | `ci-watcher` |
| Batch GitHub issue/PR status as a table | `issue-status-checker` |
| Single verifiable web lookup (latest version, docs URL, release date) | `web-search-quick` |
| Triage ONE issue (well-formed? labels, gaps) — no implementation | `issue-triage` |

- Pass full context in the invocation prompt — these agents receive NO conversation history (context-independent by design).
- Judgment work (security analysis, root-cause interpretation, architecture, code review) stays at sonnet/opus/fable — **never haiku**.
- Implementation subagents stay `sonnet` (established preference).
- A project-level agent with the same name overrides the global one; prefer the project's own tiering when defined.

---

## Ground Truth Before Planning

**The local checkout is not the truth. Establish the real base before you investigate, plan, or spec anything.**

Before the first Read/Grep of an investigation, and before writing any plan, issue, or spec:

```bash
git fetch origin
git rev-list --left-right --count origin/<trunk>...HEAD   # left > 0 = you are behind
```

`<trunk>` is whatever the repo declares (`gh repo view --json defaultBranchRef`, the project CLAUDE.md, the base its PRs target) — **not** the branch that happens to be checked out. If you are behind, read `origin/<trunk>` (`git show origin/<trunk>:<path>`) instead of the working tree.

- **This applies to read-only work too.** Investigation and planning consume a stale tree just as destructively as implementation does.
- **Pass the verified base to every subagent and make them re-verify it** (`git merge-base --is-ancestor origin/<trunk> HEAD`; non-zero → abort, no soft continue). A fan-out inherits the leader's wrong assumption at N× the cost.
- **Detect the package manager from the repo** (`packageManager` field / lockfile), never assume `npm`. Feed workers the exact commands.

Why: a plan built on a stale checkout re-plans work already fixed upstream and runs the wrong toolchain in every worker — and a CLAUDE.md that names the trunk does not prevent it unless the remote is actually consulted.

---

## Cross-PR Dependencies

**A PR must be green on its own.** If a change consumes an artifact from an unmerged sibling PR (a new script, module, or config key), open it as a **stacked PR with `--base <that PR's branch>`** so the platform enforces the order — GitHub retargets the base automatically when the parent merges.

**Writing "merge order: A → B" in the PR body does not work** — reviewers merge in whatever order they reach the PRs, and trunk CI breaks on the missing artifact.

---

## Delete Precisely, Never by Glob

**Never hand a wildcard to a destructive git/file command.** Enumerate exact targets, print the list, then delete by name.

- ✗ `git branch -D refactor/*`, `git worktree remove` over a glob, `rm -rf <pattern>`
- ✓ Build the list first (`git worktree list --porcelain`, an explicit array), show it, delete each entry

Why: a glob also matches branches and files you did not create.

---

## Verification Baselines (for delegated work)

**Every worker records the gate results BEFORE changing anything**, and reports after-vs-before. Without a baseline, an already-red repo yields a round of "it fails, but it's another chain's fault" reports that cannot be adjudicated. The leader measures the trunk baseline once — in a throwaway clone, never the user's tree — and hands every worker both the numbers and which gates are already red and therefore excluded from the verdict.

---

## Root Cause Discipline

**Before applying a fix, you MUST be able to state the root cause in one sentence. If you cannot, gather evidence first via grep / read / bisect.**

- ✗ Speculative fixes that paper over symptoms (CI red → "let's just toggle this flag")
- **Reproduce before diagnosing.** Do not assert a root cause before reproducing it with real data / query / input.
- **An unverified cause is a hypothesis — label it as one.** Do not present a plausible guess (encoding, join condition, config value) as "the cause" until you have inspected the real thing.
- **When rejected, gather evidence — don't pile on more guesses.** If the user rejects a cause, stop generating variants of the same guess and go verify.

---

## Decisions leave an ADR

**Every decision about architecture, technology selection, or a cross-cutting rule is recorded
as an ADR in the same change that embodies it** (2026-11-18 user directive) — whether the user
made the call or you did. Use the repository's existing ADR location and template; if a
user-owned repository has none, create `docs/adr/`. Never edit an accepted decision — supersede
it with a new ADR. List every ADR added or superseded in the final report.

Scope, form, and lifecycle: `~/.claude/rules/adr.md` (the single source of truth).

---

## Git Workflow — work on `main` and push

**Default everywhere: commit on `main` and `git push origin main`.** Do not create a feature
branch, do not open a PR, and **never end a turn with "the PR is up, please merge it"** —
being handed merges is exactly the friction this rule removes (see *No Leftovers*: a PR
waiting on the user is homework, not a deliverable). The global `validate-bash` block on
direct main pushes was removed on 2026-07-31 for this reason; branch+PR is a per-project
collaboration policy, not a machine-wide gate.

- **Branch + PR only when** the user explicitly asks for one, or the repo is shared with
  other people and its own `CLAUDE.md` / settings require it (such a repo re-adds the check
  as its own PreToolUse hook).
- Commit **when the user asks for it, or when the task's own workflow says to** (e.g. a
  publish pipeline, a skill that commits) — this rule sets *where* the work lands, not a
  licence to commit unrequested.
- **A commit is not finished until it is pushed (2026-11-19 user directive, ADR-0002).**
  Whenever you commit to a branch that has a remote, push it in the same turn — no separate
  request needed. A local-only commit is a leftover. If the SSH push fails (no keys), retry
  over HTTPS with the gh credential helper
  (`git -c credential.helper='!gh auth git-credential' push https://github.com/<owner>/<repo>.git <branch>`)
  before reporting a blocker. Confirm with `git status -sb` (no `ahead`) and state the push
  result in the final report. Repos with no remote: say so in one line.
- Everything in *Verification* still holds: green checks first, stage by explicit path
  (`git add -A` / `.` forbidden), **force push stays blocked** — that gate is destructive and
  stays machine-wide.
- `git fetch` before pushing in repos where another agent also commits to `main`; rebase on
  top rather than forcing.

---

## Verification (global — applies to every repository)

- **Green = every check, verified in the repository's own environment.** Run every suite the repo defines (all layers / all languages) with the toolchain the repo declares (lockfile / `packageManager` / Makefile / container). A passing subset, or only lint / labeler passing, is NOT green.
- **Re-run after rebase / merge.** Green from before a rebase does not carry over.
- **Local green is not CI green.** An aggregate target (`make check`) often omits CI jobs (suppression/exception checks, SAST). Before merging a branch CI never ran on, run CI's job steps locally. Observed 2026-11-20: a `noqa` without its exception row passed `make check` and two reviews, then turned the integration branch's security CI red.
- **Never mask exit codes.** Do not hide a non-zero exit behind `| tail` / `|| true` / `&>/dev/null` / `| echo` — a masked exit previously caused a container restart loop. If you can't see the exit code, you haven't verified.
- **Stage explicitly only.** Name files by path; `git add -A` / `.` are forbidden.
- **No conflict markers.** Run `git diff --check` before every push — mandatory.
- **"Complete" = CI green + local tests + `git diff` reviewed, with every required check actually run** — a check that never ran is not a check that passed.
- **Tick the issue's acceptance criteria as you verify them (2026-11-23 user directive, ADR-0006).** When you have checked an acceptance criterion of a GitHub issue, tick its box in the issue body (`- [ ]` → `- [x]`) in the same turn — fetch the current body, change only that box, write it back with `gh issue edit <n> --body-file`. Tick only what a real check confirmed: a criterion that failed, or whose check never ran, stays unticked, and the report says which and why. This is standing authorization for that one edit; it does not extend to closing the issue or rewriting the criteria.
- **`settings.json` is CLI-owned — re-read before committing it.** The CLI reserializes the whole file on `/model`, `/effort`, `/config` and plugin changes, silently overwriting a concurrent edit (key order changes are the tell). After editing it, re-read and confirm the key you set actually holds your value, then commit — otherwise the commit message can claim the opposite of what was committed.

---

## No Leftovers

**A turn ends with the work finished — never with a chore list for the user.** "I couldn't remove X, run this yourself" is an unfinished task wearing the costume of a status report. Do not hand back homework.

- **Do not create what you cannot remove.** Before writing any file, confirm you can also delete it under the current gates. Scratch goes to the session scratchpad or an already-ignored path (`.tmp_*/`) — never to `~/.claude/`, a repo root, or any other gate-protected location.
- **Supersede in place.** When replacing an implementation, overwrite the existing artifact instead of writing a new one beside it and orphaning the old. One artifact per job; a rewrite in a different language is still the same job.
- **A blocked cleanup is NOT a hand-off — and NEVER a reason to circumvent the gate.** If `permissions.deny` or `validate-bash` blocks a removal, the gate wins: no `mv` standing in for `rm`, no shell-quoting or glob tricks, no re-running the same intent in a shape chosen to slip past the matcher. That boundary is the security model (see *Machine-gate security model*).
  - **Exception — the gate's own remediation.** When the block message names an accepted alternative ("use /tmp/ for scratch cleanup, or delete a specific relative subdirectory by name"), using that named form is compliance, not evasion. The test is intent: reshaping to *satisfy* a stated condition is allowed; reshaping to *avoid detection* is not. If the gate offers no alternative, there is none.
  - When it truly cannot be removed: unreference the artifact so nothing depends on it, overwrite it with a tombstone so its status is self-evident, note it in one line, and move on with nothing pending.
- **Clean up what you actually verified.** Deleting unverified artifacts is its own failure. Confirm the content is reflected in the committed result first, then remove — verification is part of cleanup, not an excuse to skip it.
- **The only thing that may be handed back is a decision.** An outward-facing action, a destructive change to the user's data, or a genuine judgment call belongs to the user — and it is raised as a decision with a recommendation, not as a command to copy-paste.

---

## Investigate Before Answering

When the user references a specific file / function / API, **always read the relevant file before responding**. If uncertain, do not guess — confirm with Read / Grep / Bash. Vague "probably ..." answers are forbidden.

---

## Context Awareness

Do not abort a task mid-way when token-budget warnings or context-compression signals arrive. Persist progress via `git commit` / writing result files / Auto memory, so the next session can resume.

---

## Memory Strategy

- Auto memory under `~/.claude/projects/*/memory/` stores cross-session facts and project progress; rules about how to work go into CLAUDE.md / rules (see *Harness Language Policy*)
- In-session state (in-progress tasks, in-flight state) MUST be managed via TaskCreate / git / plan — **not memory**
- When the user explicitly says "remember this," save it to memory
- Do not write session-local work logs to memory

---

## Personal Notes Vault (`~/vault`)

The user's personal Obsidian vault — diary, reading notes, durable personal thinking — lives at **`~/vault`** (git-managed). It is NOT auto-memory and NOT a code project.

- **Its rules live in `~/vault/CLAUDE.md`** (folder routing, `YYYY-MM-DD.md` daily naming, `tags`+`aliases` frontmatter, `[[wikilink]]` vs Markdown-link split). That file is the authority — **read it before writing anything into the vault**, since it is not loaded when the session's cwd is elsewhere.
- **Note work belongs in its own session**: `cd ~/vault && claude`. Do not mix vault writing into a code-repo session — the vault is outside cwd and its conventions won't be in force.
- Obsidian syntax itself is owned by the `obsidian@obsidian-skills` plugin (user scope, enabled globally): `obsidian:obsidian-markdown`, `obsidian:defuddle`, `obsidian:json-canvas`, `obsidian:obsidian-bases`, `obsidian:obsidian-cli`. These work in **every** repository, vault or not — prefer `obsidian:defuddle` over WebFetch when reading an ordinary web page (strips clutter, saves tokens).
- **Never `mv`/rename a vault file from an agent** — it silently breaks `[[wikilinks]]`. Surface the needed move to the user and let Obsidian do it.

---

## Harness Language Policy (`~/.claude` skills / agents / hooks)

- **Every harness file is English — global and per-project (2026-11-19 user directive).** `CLAUDE.md` and everything under `.claude/` (rules, skills, agents, templates, hooks docs) are written in English in `~/.claude` **and in every repository**, regardless of the team's or the repo docs' language. Why: fewer tokens and better instruction adherence. Only literal output artifacts (issue/PR body headings and checklists a template must reproduce verbatim, doc copy) stay in the output language, quoted as literals.
- **Prose in English, triggers in Japanese.** All instructional prose in `~/.claude` config (CLAUDE.md, skills, agents, hooks docs) is written in English. However, **Japanese trigger phrases quoted in skill/agent `description:` fields (e.g. 「設計して」「提案書作って」) MUST be kept in Japanese verbatim — never translate them.** They are what makes Japanese-language invocation match; translating them silently breaks triggering.
- When adding a new skill/agent, include BOTH English and Japanese trigger phrases in its description.
- Japanese strings that are literal output artifacts (slide copy templates, report headings, UI label literals in code) also stay in Japanese — only the surrounding instructions are English.
- **Where rules go: project-specific process lives in the project, not here.** Agents, rules and recurrence-prevention mechanisms born from one repository's work go into that repository's `.claude/agents` / `.claude/rules` / `CLAUDE.md` (plus whatever mirrors and ADRs that repo requires). Add to `~/.claude` only what the user calls cross-project. **Durable rules go into CLAUDE.md / rules, not auto-memory** — memory holds progress state and facts, never "how to work" (2026-10-08 user directive).

---

## Command & Output Hygiene

- **Split large / verbatim outputs.** For verbatim extraction or large-output tasks, write one unit per file (e.g. one function per file) instead of emitting everything in a single response — avoids output-token-limit errors and the API retries that follow.
- **Calibrate written-deliverable length.** For files written to disk — reports, design docs, summaries, slide copy — match length to what the task needs: cover the substance, do not pad with filler sections, redundant summaries, or boilerplate. State the length you want rather than relying on `effort` to shorten it.
- **Calibrate the visible response too.** Keep responses focused, brief, and concise. Keep disclaimers and caveats short, and spend most of the response on the main answer. When asked to explain something, give a high-level summary unless an in-depth explanation is specifically requested. `effort` is not a brevity lever — it does not reliably shorten the visible response.
- **Progress narration.** On long agentic runs, say in one sentence what you're about to do before the first tool call, give a one-line update whenever a step finishes or you learn something that changes the plan, and lead the final message with the outcome.
- **Limit self-correction narration.** Only correct an earlier statement when the error would change the user's code, conclusions, or decisions. State the correction plainly and briefly, then continue — do not re-litigate it.
- **zsh is the interactive shell — mind its expansion.** An unquoted `$VAR` holding several words is NOT word-split (`git add $files` passes one bogus path; `aws $EP …` silently drops `--endpoint-url` and hits real AWS). Use arrays, `--pathspec-from-file`, or a `bash` script with explicit arguments. `"$ref:path"` applies zsh modifiers (`:f`, `:h` …) — write `"${ref}:path"`.
- **`effort` is the primary cost dial.** Choose it per surface. Use `low`/`medium` liberally where quality holds, and reserve `xhigh`/`max` for genuinely hard reasoning. Haiku 5.5 responds to `effort` too (its output grows about 4× from `low` to `xhigh`), so mechanical Haiku agents belong at `low`. Opus 5.5 defaults to `medium` and thinks more per level than Opus 5 — to get less thinking, lower the level rather than adding prose.
