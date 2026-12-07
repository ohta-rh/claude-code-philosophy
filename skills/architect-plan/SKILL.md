---
name: architect-plan
description: "Research-driven planning for architecture design and technical investigation — parallel technology comparison → design doc → implementation plan under docs/. Triggers: 「設計して」「アーキテクチャ考えて」「技術調査して」「プランニングして」."
argument-hint: "[Description of the feature or technical issue to design]"
allowed-tools: Bash, Read, Write, Edit, Glob, Grep, WebSearch, WebFetch, Agent, TeamCreate, TeamDelete, TaskCreate, TaskUpdate, TaskList, TaskGet, SendMessage, AskUserQuestion
model: opus
effort: high
---

# Architect Plan — Research-Driven Architecture Design

Assemble a researcher team, run technical research in parallel, and generate an architecture design document and an implementation plan as documents under `docs/`.

## Phase 0: Confirming Requirements

### When the arguments are sufficient
- If the feature or issue to design is clear, proceed to Phase 1

### When information is insufficient
Confirm the following via AskUserQuestion (at most 2 questions):
- Overview and purpose of what's being designed
- Technical constraints and assumptions (cloud provider, budget, existing tech stack, etc.)
- Priorities to emphasize (cost minimization, performance, development speed, etc.)

Write the output under `docs/<feature-name>/` and name the path in the final report.

## Phase 1: Drafting the Research Plan

### Step 1: Understand the codebase
**Run in parallel** (independent calls are issued together within a single message):
- Read CLAUDE.md to understand the existing tech stack and architecture
- Use Glob to check the project structure (main directories under `src/`)
- Use Grep to search existing related code and config files

### Step 2: Identify research items
Identify 2-4 independent research themes from the requirements. Split each theme to a granularity that one researcher can handle.

**Examples of research themes:**
- Comparison of Technology A vs. Technology B
- Cloud service pricing and constraints research
- Local development environment configuration research
- Integration pattern research with the existing codebase

### Step 3: Create the output directory

```bash
mkdir -p docs/<feature-name>/
```

### Step 4: Create tasks
Create the following tasks with TaskCreate:

1. **Research tasks (2-4)**: research themes each researcher will own
2. **Create the architecture design document**: a design document synthesizing the research results (blocked by the research tasks)
3. **Create the implementation plan**: a concrete implementation plan based on the design (blocked by the design document)

Set dependencies with TaskUpdate:
- Design document task → blockedBy all research tasks
- Implementation plan → blockedBy the design document

## Phase 2: Assembling the Research Team

### Step 1: Create the team

```
TeamCreate:
  team_name: "architect-research"
  description: "Research team for architecture design"
```

### Step 2: Launch researchers in parallel

**Spawn all researchers in parallel within a single message** (do not launch them sequentially). Issue multiple simultaneous Agent tool calls. **Every researcher Agent call MUST set an explicit `model: "sonnet"`** — subagent `model` defaults to `inherit`, so an omitted value runs each researcher at this skill's `opus` tier (or the session's `fable`), violating the global Leader Orchestration Discipline and multiplying cost per invocation.

Prompt template to hand to researchers (structured with XML tags):

```
<role>
You are a researcher conducting the following technical investigation.
</role>

<investigate_before_answering>
Do not draw conclusions from guesswork. For concrete figures such as pricing, feature specs, or API signatures, always verify against primary sources (official documentation, registries, pricing pages) via WebSearch / WebFetch. Before hiding behind vague hedges like "probably" or "it seems," check the URLs in the search results.
</investigate_before_answering>

<research_theme>
{description of the theme}
</research_theme>

<research_items>
{list of concrete research items}
</research_items>

<output>
Write the research results with the Write tool to the following **absolute path**:
{absolute path}

When done, mark the task as completed with TaskUpdate.
</output>

<rules>
- Use WebSearch to investigate the latest pricing and feature information (avoid outdated information)
- Include concrete USD figures in cost estimates
- Include a comparison table for comparative research
- Run independent WebSearch / WebFetch / Read calls in parallel
- Once primary sources give a clear answer for an item, record it and move to the next item rather than re-researching it
</rules>

<markdown_template>
# {テーマタイトル}
## 調査日: {日付}
---
## 1. {項目1}
...
## N. 推奨・結論
...
## 参考リンク
- [タイトル](URL)
</markdown_template>
```

**Important:**
- Always give researchers the explicit absolute path to write to with the Write tool
- Include an instruction to mark the task completed with TaskUpdate
- Explicitly instruct them to use WebSearch

### Step 3: Monitor the researchers

Wait for the researchers' completion notifications — they arrive automatically; never sleep/poll.

**If a researcher reports completion (or goes idle) but its output file hasn't been generated:**
1. Re-send the absolute path via SendMessage
2. If it's still not generated after 2 re-instructions, shut down the researcher and run the investigation yourself

**Fallback procedure (when a researcher isn't functioning):**
1. Gather the necessary information yourself with WebSearch
2. Write the research document yourself with the Write tool
3. Mark the task as completed with TaskUpdate

## Phase 3: Synthesizing Research Results and Decision-Making

### Step 1: Review the research documents
Once all research tasks are completed:
1. Check `docs/<feature-name>/research-*.md` with Glob
2. Read each research document with Read (issue the reads in parallel)

### Step 2: Technology selection decision
Synthesize the research results and judge the technology selection using the following criteria:

**Judgment criteria (in priority order):**
1. Fit to requirements (explicit requirements take top priority)
2. PoC cost (monthly estimate)
3. Implementation cost (effort estimate)
4. Affinity with the existing tech stack
5. Ease of setting up a local development environment
6. Operational burden
7. Scalability

**When researchers' recommendations diverge:**
- Summarize the rationale for each recommendation in a comparison table
- Make the final call using fit-to-requirements as the top-priority criterion
- Append the reasoning for the decision to the research document (a "Final Decision" section)
- Record the final decision and its reasoning; revisit it only if new information contradicts it

### Step 3: Create the architecture design document

Create `docs/<feature-name>/architecture.md` with the Write tool.

**Required sections:**
```markdown
# {機能名} アーキテクチャ設計書
## 作成日: {日付}
## ステータス: 確定
---
## 1. 概要
（目的、背景、スコープ）

## 2. システム全体構成
（テキストベースの構成図）

## 3. 技術スタック選定
（選定結果と根拠の表）

### コスト見積もり（PoC月額）
（サービス別の月額見積もり表）

## 4. データフロー
（主要フローのシーケンス図）

## 5. FSDアーキテクチャへの統合
（新規ファイル配置先とレイヤー依存方向）
※FSDプロジェクトの場合のみ

## 6. API設計
（エンドポイント一覧、Request/Response例）

## 7. ローカル開発環境構成
（環境変数、起動手順）

## 8. リスクと対策
（リスク、影響度、対策の表）

## 9. 将来の拡張
（PoC後に検討すべき拡張項目）

## 参考リンク
```

### Step 4: Create the implementation plan

Create `docs/<feature-name>/implementation-plan.md` with the Write tool.

**Required sections:**
```markdown
# {機能名} 実装計画書
## 作成日: {日付}
---
## 1. 実装フェーズとマイルストーン
（Phase分割、各Phaseの目安日数）

## 2〜N. Phase別タスク詳細
（各Phaseの具体的なタスク一覧）

## N+1. 新規作成ファイル一覧
（ファイルパス、レイヤー、概要の表）

## N+2. 必要なパッケージ
（dependencies / devDependenciesの分類）

## N+3. 環境変数設定
（追加する環境変数と説明）

## N+4. テスト方針
（ユニットテスト・統合テスト対象）

## N+5. 技術的リスクと回避策
（リスク、回避策の表）

## 参照ドキュメント
（調査書・設計書へのリンク）
```

## Phase 4: Shutting Down the Team

1. Send a shutdown_request to all researchers via SendMessage
2. Confirm the shutdown completed
3. Delete the team with TeamDelete

## Phase 5: Final Report

Report the results in the following format:

```
## 生成ドキュメント一覧

| ドキュメント | 内容 |
|---|---|
| docs/<機能名>/research-{テーマ1}.md | {テーマ1}の調査結果 |
| docs/<機能名>/research-{テーマ2}.md | {テーマ2}の調査結果 |
| docs/<機能名>/architecture.md | アーキテクチャ設計書 |
| docs/<機能名>/implementation-plan.md | 実装計画書 |

## 技術選定サマリー

| コンポーネント | 選定技術 | 選定理由 |
|---|---|---|
| ... | ... | ... |

## コスト見積もり（PoC月額）
合計: $XX/月

## 次のアクション
- （実装開始に必要な手順）
```

## Notes

<important_notes>
- Always write research documents in Markdown format under `docs/<feature-name>/`
- Use **absolute paths** for researchers' file output (relative paths tend to fail)
- If a researcher isn't functioning, switch promptly to the fallback (do it yourself)
- When technology selection recommendations diverge, make the final call and document the reasoning
- For FSD projects, design the file placement to strictly follow the layer dependency direction
- Always include concrete USD figures in cost estimates
</important_notes>
