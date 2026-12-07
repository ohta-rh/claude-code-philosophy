---
name: write-pbi
description: The single standard for writing GitHub issues as PBIs and EPICs in any repository — user story, root cause with evidence, Given/When/Then acceptance criteria each with a named check, decided implementation approach (data, interfaces, errors), concrete touch sets, dependency waves, the first failing test, and the project's DoR/DoD — plus filing, linking and refining them. Use before any `gh issue create` / `gh issue edit` of planned work, when breaking a plan or design into issues, and when rewriting weak issues. Triggers - "file PBIs", "break this into issues", "write the EPIC", "rewrite these issues", 「PBI を起票して」「issue に切って」「EPIC を切って」「バックログに起こして」「チケット化して」「PBI を書き直して」「PBI が弱い」.
---

# write-pbi — the issue-writing standard

Global standard (ADR-0005 in `~/.claude/docs/adr/`). Bar set by the PBIs of `x-modoki-v2` and
`cuon/isuzu`. A project's own rule supplies **specifics** — labels, hierarchy (milestones or
not), the verbatim DoR / DoD checklists, the verify command, test locations. It may add sections;
it never removes one or lowers the bar below this file.

**The test of a PBI:** an implementer who has never seen the conversation, the plan, or the
author can start from the issue alone, make no design decision on their own, and know exactly
which test to write first and how "done" is judged.

## 1. Before writing anything

1. Ground truth: `git fetch`; read `origin/<trunk>`, not a stale checkout. Read the project's
   `CLAUDE.md`, its issue / delivery rules, the ADRs, and the design docs the work touches.
2. Search for existing code and open issues that already cover part of the work
   (`gh issue list --state open --json number,title,labels`). Convert or extend; never duplicate.
3. **Root cause first.** For the EPIC and every PBI, state the underlying problem in one
   sentence with evidence. A requested solution ("add a button") is not a root cause.
   - Defect: reproduce with real input first; evidence = reproduction steps + `file:line` +
     the failing output. "Probably X" is a hypothesis — verify before filing.
   - Feature: who is blocked, by what, and why the current system does not cover it; evidence
     = the requirement source (document + page/section), the `file:line` showing the gap, an
     ADR, or a measurement.
   - Cannot establish it → file an **investigation PBI** whose AC is "root cause identified
     with evidence", never an implementation PBI built on a guess.
4. **Decide before filing.** Every design decision the implementer would otherwise make — data
   shape, public names, input validation, error behaviour, limits, migration, URL — is made and
   written in the issue (or in a design doc the issue links). A decision that is genuinely the
   user's is asked before filing. An architecture decision gets its ADR.

## 2. Splitting

- **EPIC** = one outcome a user can name; its AC are user-facing and judged end to end.
- **PBI** = one vertical slice that delivers observable behaviour on its own, 1–2 days, one
  concern. Split by behaviour, never by layer. Several symptoms with one cause = one PBI; one
  symptom with several causes = several PBIs.
- **Raise parallelism.** Interface-defining work (schema, contracts, shared UI shell, test
  harness) goes first and small, so later PBIs depend only on it. Concentrate edits to shared
  files in one PBI. Two PBIs whose touch sets overlap are ordered, merged, or the shared part is
  extracted.
- An assumption nobody has run yet (a library on a new runtime, an emulator, a free-tier limit)
  becomes an investigation / spike PBI before anything is built on it.

## 3. The PBI body (Japanese; headings are literal — copy verbatim)

Every section is required. "なし" is an allowed value where stated; an empty section is not.

```markdown
> 親: #<EPIC> ／ マイルストーン: <name> ／ Wave: <N>

## ユーザーストーリー
<役割> として、<したいこと>。なぜなら <理由>。

## 背景と根本原因
- 現象・要望: <what was observed or requested, with its source>
- 根本原因: <one sentence>
- 根拠: <requirement doc + page/section / `file:line` / command output / measurement / ADR>
- 再現手順（不具合のとき）: <numbered steps with the real output>

## 受け入れ条件
- [ ] AC-1: Given <前提> / When <操作> / Then <観測できる結果> — 確認方法: <`test/file.spec.ts` › `test name` | command + expected output>
- [ ] AC-n: …（失敗の経路・境界値・権限・アクセシビリティを含む）
- [ ] AC-n: verify と CI が緑（カバレッジの基準を下回らない） — 確認方法: CI の実行

## スコープ
- 含む: <bullet list>
- 含まない: <bullet list, each with where it goes: #N or "対象外（理由）">

## 実装方針（決定済み）
- データ: <tables / columns / types / constraints / indexes / migration file>
- 入出力: <route or URL; server action / API name, input schema with limits, output shape, error codes and the message shown>
- 振る舞い: <state transitions, optimistic update and rollback, pagination keys, caching, idempotency>
- 再利用する既存のコード: <`file:line` or design doc section> | なし
- 守るルール・ADR: <links>

## 未確定事項
なし
<!-- or, only for PBIs in a later wave: - <item> — #N で決まる。決まったら Director がこの本文を更新する -->

## 依存と並列化
- blocked by: #N, … | なし
- blocks: #N, … | なし
- 触るファイル: `path/to/file.ts`, `path/to/dir/`（ディレクトリは / で終える）
- Wave: <N>（同じ Wave の PBI と触るファイルが重ならない）

## 検証
- 最初に書いて落とすテスト: `<file>` › `<test name>`（期待する落ち方: <assertion message>）
- 単体・結合: `<files>` — `<command>`
- E2E: `<spec>` › `<scenario>`（画面で観測できる AC の全部）
- 実ブラウザで見るもの: <screens, widths, failure path, console/network clean>

## 準備完了の定義（DoR）
<the project's DoR checklist, verbatim>

## 完了の定義（DoD）
<the project's DoD checklist, verbatim>
```

### Section rules

- **ユーザーストーリー**: a real role (利用者 / 投稿者 / 管理者 / 開発する人 / Director), a want,
  a reason that is not the want restated.
- **受け入れ条件**:
  - Given / When / Then; one AC judges one outcome; no unjudgeable words (適切に, 正しく,
    問題なく, 改善される, works correctly).
  - Every AC names its check: a test file › test name, or a command with its expected output.
    Run each command against the current code before filing and confirm it would catch the gap.
  - Cover, where they apply: the happy path; each **limit at the limit and one past it**; the
    failure path the user sees (message text); **authorization** (another user's resource is
    refused) for anything that reads private data or mutates; idempotency of retried writes;
    accessibility (keyboard, accessible name, contrast) for UI; the "CI green" criterion.
  - Never depend on an issue's open/closed state.
- **実装方針（決定済み）**: concrete names, not "a suitable table". If it lives in a design doc,
  link the exact section. The implementer may refine internals, never change a contract.
- **未確定事項**: allowed only on PBIs in a later wave whose design genuinely depends on an
  earlier decision PBI, and each item names that PBI. A PBI with any entry is **not ready**;
  the Director refines it when the deciding PBI closes (§6). The next wave has none.
- **触るファイル**: concrete paths from the project's structure. "the auth module" is not a path.
- **検証 › 最初に書いて落とすテスト**: one test, by file and name, with the expected failure.

## 4. The EPIC body

```markdown
> マイルストーン: <name>

## ゴール
<the outcome a user can name, 1–2 sentences>

## 背景と根本原因
- 現象・要望: … ／ 根本原因: <one sentence> ／ 根拠: …

## スコープ
- 含む: … ／ 含まない: …（行き先つき）

## 受け入れ条件
- [ ] AC-1: Given / When / Then（利用者の視点。EPIC の総合試験で判定） — 確認方法: <scenario>

## PBI（着手順）
- [ ] #N

## 依存関係と並列レーン
<mermaid graph of blocked-by edges> + | Wave | 並列に進める PBI | EPIC の外の前提 |

## 準備完了の定義（DoR） / ## 完了の定義（DoD）
<the project's EPIC checklists, verbatim>
```

## 5. Filing

- Write each body to a file in the scratchpad; file with `--body-file`. Never inline long bodies.
- Order: milestone (if used) → EPIC (placeholder body) → PBIs in wave order → rewrite the EPIC
  body with real numbers → register sub-issues and blocked-by:
  - `gh api -X POST repos/{o}/{r}/issues/<epic>/sub_issues -F sub_issue_id=<child .id>`
  - `gh api -X POST repos/{o}/{r}/issues/<pbi>/dependencies/blocked_by -F issue_id=<blocker .id>`
  (`.id` from `gh api repos/{o}/{r}/issues/<n> --jq .id`, not the number). The body text stays
  the source of truth.
- Retry GitHub 5xx with backoff; make the filing script resumable (record created numbers).
- **`#N` means an issue on GitHub.** Never write `#N` for anything else (a feature number in a
  plan, a step number); write `機能 N` / `手順 N`.
- In task lists reference children by number only (`- [ ] #12`); GitHub expands the title.
- Filing is an outward write to a shared repository: do it when the request is to file or
  rewrite. When asked only to plan, show the drafts and the wave table first.

## 6. Refinement (just-in-time)

- When a decision PBI closes, before dispatching its dependants, the Director rewrites each
  dependant's 未確定事項 into 実装方針 / 触るファイル / 検証 and re-checks §7.
- When implementation reveals the issue was wrong, edit the body, put a dated note at the top
  saying what changed and why, and keep the number.

## 7. Checklist before an issue is filed or marked ready

- [ ] Every required section is present with the literal heading; nothing is a placeholder.
- [ ] Root cause in one sentence, with evidence that a reader can open.
- [ ] Every AC is Given / When / Then with a named check; limits, failure path, authorization
      and accessibility are covered where they apply.
- [ ] 実装方針 names data, interfaces, errors and limits; no decision is left to the implementer.
- [ ] 触るファイル are concrete; no overlap with another PBI in the same wave.
- [ ] The first failing test is named.
- [ ] The project's DoR / DoD are copied verbatim.
- [ ] No `#N` that is not an issue.
- [ ] After filing: re-read every issue (`gh issue view`), run a heading check over all bodies,
      and open one PBI and one EPIC in a browser to read them as rendered.
