---
name: plan-to-issues
description: Automatically generates GitHub Issues from a plan or design document, and verifies technical accuracy with a research team. Triggered by phrases like 「issueにして」「issue化して」「タスクに落として」.
argument-hint: "[Path to the plan document, or a description of the content to turn into issues]"
allowed-tools: Bash, Read, Glob, Grep, Agent, TeamCreate, TeamDelete, TaskCreate, TaskUpdate, TaskList, TaskGet, SendMessage, AskUserQuestion
model: opus
effort: high
disable-model-invocation: true
---

# Plan-to-Issues — Generate GitHub Issues from a Plan + Technical Verification

Reads a plan or design document, structures it into GitHub Issues, and verifies technical accuracy with a research team.

## Issue body standard

Every issue body this skill generates follows the global standard in the `write-pbi` skill
(`~/.claude/skills/write-pbi/SKILL.md`, ADR-0005): PBI and EPIC templates, root cause with
evidence, Given/When/Then AC with named checks, decided implementation approach, touch sets,
waves, first failing test, the project's DoR / DoD. Load it before Phase 2. It replaces the
former five-slot brief; where this file still says "5-slot brief", read "the `write-pbi` PBI body".

## Phase 0: Confirm the Input

### When the argument is a file path
- Read the file with the Read tool
- Understand the structure of the plan document

### When the argument is a description
- Analyze the content and, if needed, search for related files

### When information is insufficient
Use AskUserQuestion to confirm the following:
- The file path of the plan document
- The title of the parent issue
- The granularity of the issues (coarse/fine)
- Which labels to specify

## Phase 1: Check Repository State

**Run in parallel** (issue independent commands together within a single message):

```bash
# Repository info
gh repo view --json nameWithOwner,url

# Existing labels
gh label list --limit 50 --json name --jq '.[].name'

# Recent issues (to check numbering)
gh issue list --limit 5 --json number,title
```

## Phase 2: Design the Issue Structure

Analyze the plan document and design the following structure:

### Parent Issue
- Title: The subject of the plan document
- Labels: `parent-task`, `enhancement` (or other appropriate labels)
- body:
  - Overview / background
  - Overall structure (a table listing Phases/steps)
  - Sub-Issues section (links added later)
  - Completion criteria

### Sub-Issues
One issue per Phase/section/task group in the plan document. Each issue follows the **5-slot brief**:

- **Goal**: Link to the parent issue + the objective to achieve
- **Constraints**: Scope limits, dependencies forbidden to add, refactor scope
- **Acceptance Criteria**: A Given/When/Then checklist
- **Context**: Referenced files, dependent sub-issues, related ADRs / links
- **Validation**: Verification commands (test / lint / build) and expected output

### Granularity Criteria
- **Coarse**: Per Phase (5-10 issues)
- **Medium**: Per feature (10-20 issues)
- **Fine**: Per task (20+ issues)

## Phase 3: Create Issues

### Step 1: Create the Parent Issue
```bash
gh issue create --title "タイトル" --label "parent-task,enhancement" --body "$(cat <<'EOF'
...
EOF
)"
```

### Step 2: Create Sub-Issues in Parallel
Create independent issues in parallel wherever possible (**multiple Bash calls within a single message**).
Pass each issue's body via the `$(cat <<'EOF' ... EOF)` heredoc.

### Step 3: Link the Sub-Issues
Use the GitHub Sub-Issues API:
```bash
for issue_num in <sub-issue番号リスト>; do
  issue_id=$(gh api repos/{owner}/{repo}/issues/$issue_num --jq '.id')
  gh api repos/{owner}/{repo}/issues/{親issue番号}/sub_issues --method POST --input - <<JSON
{"sub_issue_id": $issue_id}
JSON
done
```

### Step 4: Add Sub-Issue Links to the Parent Issue Body
```bash
gh issue edit {親issue番号} --body "$(cat <<'EOF'
... Add links to the Sub-Issues section ...
EOF
)"
```

## Phase 4: Assemble the Technical Verification Team

### Step 1: Create the Team
```
TeamCreate:
  team_name: "issue-verification"
  description: "Research team to verify the technical accuracy of issue content"
```

### Step 2: Create Tasks
Create 2-4 research tasks depending on the issue content. Each task:
- Investigates the actual state of the codebase
- Verifies whether versions, file paths, and numbers stated in the issue are accurate
- Checks for any missing items

### Step 3: Launch Researchers in Parallel

**Spawn all researchers in parallel within a single message.** Since this is a read-only fan-out, do not let it inherit this skill's `opus` tier by default — subagent `model` defaults to `inherit`: use `subagent_type: Explore` with `model:"sonnet"` set explicitly in the `Agent` call (or a sonnet-pinned read-only `code-researcher` agent if the current repo defines one). Structure the prompt to the agent with XML tags:

```
<role>
You are a researcher verifying the technical accuracy of the issue content (read-only, no edits).
</role>

<investigate_before_answering>
Do not draw conclusions from speculation. If the issue references a specific file / function / API, Read that file before answering. Always cross-check versions, paths, and function signatures against the real thing.
</investigate_before_answering>

<verification_targets>
{list of concrete verification items}
</verification_targets>

<rules>
- Run independent Read / Grep / Bash calls in parallel
- Confirm that anything described as "existing" actually exists
- Verify against `origin/<trunk>` ({verified base}); read with `git show origin/<trunk>:<path>` when the local checkout is behind
- Avoid over-exploring: once the verification target is settled, commit to a conclusion
</rules>

<report_format>
- Match: ...
- Mismatch: Issue says "X" → actually "Y" (evidence: file:line)
- Should be added: ...
</report_format>
```

**Notes:**
- Launch researchers as the `Explore` type with `model:"sonnet"` explicitly set (or the repo's own sonnet-pinned `code-researcher`, if defined). Letting it inherit the leader tier by default is excessive for a read-only fan-out.
- Always launch them in parallel to maximize efficiency.

### Step 4: Collect Results
Wait to receive reports from all researchers.

## Phase 5: Update Issue Bodies

Based on the verification results from the research team:

1. **Correct inaccurate information**: Update versions, file counts, paths, etc. to their actual values
2. **Add missing items**: Add additional tasks/notes discovered during investigation
3. **Adjust the risk assessment**: Revise risk up or down based on the actual situation
4. **Add a codebase investigation results section**: Record facts uncovered during verification in each issue

Update directly via `gh issue edit {番号} --body "..."` (not a comment).

## Phase 6: Shut Down the Team

1. Send a shutdown_request to all researchers
2. Confirm the shutdown is complete
3. Delete the team with TeamDelete

## Phase 7: Final Report

Report the results in the following format:

```
## 作成したIssue一覧

### 親Issue
- **#{番号}** [タイトル](URL)

### Sub-Issues（{N}件）

| Phase | Issue | タイトル |
|-------|-------|---------|
| ... | **#{番号}** | タイトル |

## 技術検証で発見された修正点
（主要な修正点のサマリー）
```

## Notes

<important_notes>
- Always pass the issue body via a HEREDOC (`$(cat <<'EOF' ... EOF)`) (to handle line breaks and special characters)
- Use `repos/{owner}/{repo}/issues/{親番号}/sub_issues` for the Sub-Issues API
- Use the issue's REST API `id` for `sub_issue_id` (not the issue `number`)
- Reflect verification results directly in the issue body, not as a comment
- Launch researchers as `Explore` + `model:"sonnet"` (or the repo's own `code-researcher`, if defined), without letting them inherit the leader tier by default, and without modifying the codebase
- **Apply the 5-slot brief to every issue**: fill in all 5 slots — Goal / Constraints / Acceptance / Context / Validation. If there are no constraints, explicitly write 「特になし」.
</important_notes>
