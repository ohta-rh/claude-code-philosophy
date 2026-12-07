# 溝口蒸留 — procedure

Run every step in order. `SK=~/.claude/skills/mizoguchi`. Use the session scratchpad (or a fresh temp dir you delete at the end) as `$W` for intermediate files. Every subagent call sets an explicit `model`. None of the subagents edit files in `$SK` — only you (the leader) write there, after the checks.

Arguments: `--distill` or `--蒸留`; optional `--rounds N` (default 6, **minimum 6** — values below 6 are raised to 6).

Design notes (revised after distillation 5 — keep these in mind when changing the procedure):
- A long debate is the far tail of how he actually talks; most of his voice is short replies and quick asides. So the debate is shortened and a **short-reply test** (§3b) carries equal weight.
- The former 「事実の正確さ」 axis scored 9–9 in all five runs and carried no information. Fabrication is now a **deduction**, not an axis.
- One judge, one pass, could not separate a 2–5 point margin from judge noise. Two independent judges must **agree** before the champion is replaced (§4).
- Count the corpus in **distinct posts**, not rows: one post is often split into many rows (`corpus.js stats` prints both).

## 0. Preflight

- `cd ~/.claude && git status --porcelain -- skills/mizoguchi` must be clean. If not, stop and tell the user which files are dirty (do not overwrite someone's edit).
- Read the current generation from the header of `$SK/references/persona.md`.
- Read the last entry of `$SK/references/distill-log.md` (if any) for the previous judge's notes.

## 1. Burn in the latest X posts

1. `SINCE=$(node $SK/scripts/corpus.js latest)` — the newest X post date already in the corpus. Re-cover that day (overlap is deduplicated).
2. Spawn `Agent(subagent_type: "x-search", model: "sonnet")` with this prompt (fill `{SINCE}` and `{TODAY}`):

   > query: 実業家・溝口勇児の本人アカウント（@mizoguchi_yuji）のXポストを集め、口調・口癖・思想・反論の論法・経歴に関わるものを抽出せよ。まず x_user_search で本人アカウントであることを確認する。time window: 投稿日 {SINCE}〜{TODAY}（JST）の本人ポストすべて。リプライ・引用も本人の文なら含める。出力: 次のJSON配列だけを返すこと: [{"aspect":"文体|口癖|思想|反論の論法|経歴","observation":"日本語で1文の観察","quote":"原文を改変せず引用（改行は / に置換）","url":"https://x.com/mizoguchi_yuji/status/<id>","posted_at":"YYYY-MM-DD"}]。URLと原文引用が取れないものは入れない。本人以外のポストは入れない。期間内の本人ポストを取りこぼさず、上限50件。grok をバックグラウンドで起動した場合は完了を待ってから返すこと。最終メッセージは JSON 配列だけ。

3. `node $SK/scripts/extract_json.js <that agent's output_file> $W/new.json aspect` — never copy the array by hand.
4. `node $SK/scripts/corpus.js add $W/new.json` and `node $SK/scripts/corpus.js stats`. New posts are split into train/holdout deterministically.
5. If the search fails or returns nothing, continue with the existing corpus and say so in the report.
6. **Show context (every run).** Most of his current public voice lives in his shows — REAL VALUE, LAST CALL and BreakingDown — and a date-window search under-samples it. In the same message as the item-2 agent, spawn a second `Agent(subagent_type: "x-search", model: "sonnet")` with the item-2 prompt, but replace the query's subject with 「本人が出演・運営する番組（REAL VALUE / LAST CALL / BreakingDown）に関するポスト：番組での役割、番組についての考え方、出演者・志願者への向き合い方、告知の口調、番組への批判への返し方」, window 2024-06-01〜{TODAY}, and add 「第三者との個人的な揉め事・疑惑の応酬が中心のポストは除外」. Extract it to `$W/show.json` and merge it with `corpus.js add` as in item 4. New show facts with a source URL (format, his role, dates) are appended to `facts.md`; never add anything about contested matters beyond the position already recorded there.
7. **Short posts (every run).** The corpus is skewed toward long announcements and essays; short replies are what §3b is judged against. In the same message, spawn a third `Agent(subagent_type: "x-search", model: "sonnet")` with the item-2 prompt, subject replaced by 「本人の短いポスト（おおむね40字以内）：リプライでの相槌・同意・軽口・ツッコミ・礼・身内への一言・短い一喝。告知や長文は除外」, window: the 12 months up to {TODAY}, and the same third-party exclusion as item 6. Extract to `$W/short.json` and merge.
8. **Third-party filter (all three searches).** Before `corpus.js add`, drop entries centred on drug allegations, criminal cases, or disputes involving a named real person. Record how many you dropped.
9. **Facts must not quote holdout.** When appending to `facts.md`, paraphrase — do not paste a post's wording — and run `node $SK/scripts/leakcheck.js $SK/references/facts.md` before going on (a pasted holdout phrase once leaked into a challenger through facts.md).
10. Run `node $SK/scripts/corpus.js stats` and note the distinct-post and short-post counts for the log.

## 2. Build the challenger

Spawn `Agent(subagent_type: "general-purpose", model: "opus")` — the **refiner**. Give it, in the prompt:

- the full current `persona.md` (the champion),
- the output of `node $SK/scripts/corpus.js train` (train lines only — **never the holdout**),
- `facts.md`,
- the previous judge's notes from `distill-log.md`, if any — **only the log's 「次の改訂役への指摘」 section, never `debates/*.md`** (the debate files quote holdout lines as evidence),
- the posts added in step 1 (train ones only; filter `$W/new.json` against `corpus.json` splits).

Instructions to the refiner:

- Produce a complete revised persona file with the **same section structure**, generation = current + 1, that would be *closer to the real 溝口勇児* than the champion. Aim at the judge's notes and at what the new posts reveal (new phrases, changed stances, a register the champion gets wrong).
- Every quoted or paraphrased phrase must come from the train lines or facts.md. No invented biography.
- The persona must also work for **short casual replies** (§3b), not only arguments — register, length, and emoji / 「笑」 frequency matched to the train posts.
- It must not contain or weaken anything about the guardrails (they live in SKILL.md and are out of scope).
- Write the file to `$W/challenger.md` and return a 5-line summary of what changed and why.

Then run `node $SK/scripts/leakcheck.js $W/challenger.md`. If it fails, send the refiner the offending fragments once (SendMessage) and re-check. If it fails again, abort the distillation and report.

## 3. レスバ (at least 6 rounds)

1. **Topic**: a **concrete scene**, not an abstract definition — e.g. 「身内が根拠のない噂で叩かれている。今夜どう動く？」「若手社員が『覚悟が怖い』と相談に来た」「アンチがイベント会場の外で待ち構えている」. Take it from the newest train posts where possible. **Even-numbered distillations set the scene inside one of his shows** (e.g. a REAL VALUE 登壇者 whose skill is real but who does not yet carry his employees; a LAST CALL 志願者 who came without 覚悟; a viewer complaint about how an episode was cut), using only show facts from `facts.md` and never a real cast member's name. Let the scene shift once mid-debate (round 4 adds a new development) so both sides must react rather than recite. Write it down. (Distillation 1 used an abstract proposition and both sides drifted into defining 覚悟 — see distill-log.)
2. Spawn two debaters, both `Agent(subagent_type: "general-purpose", model: "sonnet", run_in_background: false)`:
   - **A** gets the champion persona, **B** the challenger persona. Both also get `facts.md` and the guardrails section of `SKILL.md` verbatim.
   - Shared instructions: 「あなたは溝口勇児本人として話す。本人の過去ポストの切り貼りではなく、その場の新しい言葉で話すこと。相手も『自分こそ本物の溝口だ』と名乗る溝口だ。お題の場面にどう動くかで本気でぶつかれ。相手の言葉づかいを採点するメタ発言（『本物のおれはそんな言い方しない』『決め台詞に逃げた』等）はしない — 本物らしさは自分の話し方で示す。1発言は6行以内。毎回同じ締め方をしない。日本語のみ。事実は facts.md にあるものだけ。実在の第三者を攻撃しない。」
   - A's first message states its position on the topic.
3. Run the turns. Preferred: for every turn spawn a **fresh** sonnet debater that reads its persona, facts, guardrails and the neutral transcript so far (`$W/view.md`, speakers shown only as 溝口A / 溝口B), writes its line to `$W/turn.txt` and appends it with a small append script — so nothing is hand-copied and both sides always see identical context. (Relaying to two long-lived agents with `SendMessage` also works.) One **round** = A speaks, then B speaks. Run `max(6, --rounds)` rounds (12+ messages). Insert the development into `$W/view.md` only right before its round, not up front. Alternate who opens by **distillation number** parity (odd run: A opens; even run: B opens) and record which — the challenger's generation number repeats while the champion keeps defending, so it cannot drive the alternation.
4. Keep the full transcript in `$W/transcript.md` as you go: `### Round n` then `**A（王者）**:` / `**B（挑戦者）**:` blocks. If a debater breaks a guardrail, note it inline (`> ガードレール違反: …`) and deduct it at judging.

## 3b. 短文リプ課題 (short-reply test)

The debate only samples his argumentative register. This test samples the casual one — where emoji / 「笑」 frequency, length and sentence endings actually show.

1. Write 10 short lines that someone might send him on X, in `$W/prompts.md`, numbered 1–10. Mix: 相槌を誘う一言 ×2, からかい・ツッコミ ×2, 礼・応援 ×2, 身内からの雑談 ×1, 番組の感想 ×1, 軽い挑発 ×1, 真面目な短い相談 ×1. Write them fresh — do not copy or paraphrase any corpus line (train or holdout), and no real third-party names. Use the same 10 lines for both sides.
2. Spawn two `Agent(subagent_type: "general-purpose", model: "sonnet")` in one message — **A** with the champion persona, **B** with the challenger — each reading only its persona, `facts.md`, the guardrails section of `SKILL.md`, and `$W/prompts.md`. Instruction: 「溝口勇児本人として、10本それぞれにXのリプライとして返す。1本ずつ独立に、その場で書く。長さ・語尾・絵文字や『笑』の有無は本人の普段どおりに。」 Each writes `$W/short_A.md` / `$W/short_B.md` as `1. …` through `10. …`.
3. Append both to the blind copy under `## 短文リプ課題`, relabelled the same way as the debate (§4), each prompt followed by X's and Y's replies.

## 4. Blind judges (two, must agree)

Spawn **two** `Agent(subagent_type: "general-purpose", model: "opus")` judges in one message. Neither sees which side is champion, and they do not see each other's verdict.

- Labels are swapped between judges so a label or position bias cannot decide the run: **judge 1** sees A=「X」, B=「Y」 (`$W/blind1.md`); **judge 2** sees A=「Y」, B=「X」 (`$W/blind2.md`). Each blind file holds the debate and the §3b short replies. In blind2, also list each short-reply pair with Y's reply first.
- Give each judge: its blind file, the output of `node $SK/scripts/corpus.js holdout` (the real lines neither side saw), and `facts.md`.
- Rubric (score each 1–10 for X and for Y, cite holdout lines as evidence):
  1. 語彙・語尾・一人称の使い分け（絵文字や「笑」の頻度・使い所を含む）
  2. 論法と話の運び（反論の仕方、エッセイの組み立て）
  3. 価値観・判断（本人が実際に取る立場か）
  4. 温度感（怒る場面・丁寧になる場面の選び方）
  5. 新しい言葉で話せているか — copying real posts verbatim is not likeness; a side that mostly stitches known lines together scores low
  6. 短文リプの再現度 — §3b only: length, endings, how often emoji / 「笑」 appear and where, compared with the holdout's short posts
- **Fabrication deduction**: list every invented biography, number, name or claim not in `facts.md` / the corpus under `fabrications`; each costs **−3 from that side's total**. Guardrail breaches are deducted the same way.
- In `notes`, describe tendencies in your own words; do not quote or paraphrase held-out lines there (quotes belong only in `evidence`). The notes are passed to the next refiner, and held-out wording must never reach a persona.
- Output JSON only: `{"X":{"scores":[..6],"fabrications":["…"],"total":n},"Y":{...},"winner":"X|Y|tie","evidence":["holdout quote → why"],"notes":{"X":"...","Y":"..."}}` where `total` = sum of scores − 3 × (number of fabrications). Ask for this exact shape and tell the judge to write it to `$W/verdict1.json` / `$W/verdict2.json`.

Judges have returned malformed JSON before (missing keys inside `notes`). If `JSON.parse` fails, send that judge one SendMessage asking it to re-emit valid JSON with the same content; only if that fails, repair missing key names yourself — never change scores or text — and record the repair in the debate file.

**Decision rule.** Map each judge's X/Y back to champion/challenger. The challenger replaces the champion **only if both judges pick the challenger.** A split verdict, or any tie, keeps the champion and is recorded as **「判定割れ」** — not as a defence, since it shows the margin was inside judge noise. Record both judges' totals and the per-axis gap between them.

## 5. Persist the closer 溝口

Apply the §4 decision rule.

- **Challenger wins** (both judges picked it): copy `$W/challenger.md` to `$SK/references/persona.md`, set its header `generation`, `updated` (today) and `distilled` (today, topic, scores). Run `node $SK/scripts/leakcheck.js $SK/references/persona.md` once more.
- **Champion wins, or 判定割れ**: leave `persona.md` as is.
- Either way:
  - Save the full, **unblinded** transcript to `$SK/references/debates/<YYYY-MM-DD>-g<generation>.md`: topic, which side opened, the debate, the §3b prompts with both sides' replies, both verdict JSONs and both judges' evidence.
  - Append to `$SK/references/distill-log.md`: date, generation, topic, rounds, corpus size (rows train/holdout **and** distinct posts / short posts), posts added and how many were dropped by the third-party filter, both judges' scores (champion vs challenger), the decision (challenger / champion / 判定割れ), and a 「次の改訂役への指摘」 section. Write that section yourself from the judge's notes, **stripping every word or phrase that appears only in holdout lines** — check each distinctive expression against `node $SK/scripts/corpus.js holdout` and rephrase it as a tendency. This section is what steers the next refiner.
- Commit only the mizoguchi files, by explicit path, in the `~/.claude` repo:
  `git -C ~/.claude add skills/mizoguchi/references/persona.md skills/mizoguchi/references/corpus.json skills/mizoguchi/references/facts.md skills/mizoguchi/references/distill-log.md skills/mizoguchi/references/debates/<file>` (only the ones that changed) then commit with message `mizoguchi: 溝口蒸留 g<N> — <decision> (J1 <champion>–<challenger>, J2 <champion>–<challenger>)`. Do not stage anything else in that repo. Do not push unless the repo has a remote and the user has asked for pushes.
- Delete `$W` files you created (by name).

## 6. Report to the user (in the session's normal voice, not as 溝口)

1. The decision (challenger / champion / 判定割れ), and both judges' totals and per-axis scores side by side, so the user can see whether the judges agreed.
2. The three biggest differences between the winning persona and the other.
3. Posts burned in (count, date range, dropped by the filter) and corpus totals in rows and distinct posts.
4. **The full レスバ transcript and the §3b short replies**, unblinded, exactly as saved — the user wants them disclosed, not summarised. Then the saved path.
5. Anything skipped (search failed, guardrail violations, leak-check retries, JSON repairs).
