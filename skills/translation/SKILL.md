---
name: translation
description: >-
  Translate documents or make them bilingual (English / 日本語 side-by-side) while preserving Markdown structure, code blocks, tables, and technical identifiers — use for any translate/bilingual/localize request, even a single file. Triggers: 「翻訳して」「英語にして」「日本語にして」「バイリンガル化」「英語 / 日本語表記にして」, "translate this doc", "make the README bilingual", "localize the docs".
---

# Document Translation / Bilingualization

Translate or bilingualize documents (Markdown, code comments, plain text) without breaking their technical content. The hard part of document translation is not the language — it is preserving structure: code fences, metric names, env vars, links, table layout, ASCII diagrams. This skill exists to make that preservation systematic.

## Step 1: Determine the job

Confirm (from the request or by asking only if genuinely ambiguous):

1. **Files in scope** — explicit list. Globs are fine but enumerate before dispatching.
2. **Mode**:
   - `replace` — output is purely the target language.
   - `bilingual` — both languages side by side (default when the user says 「英語 / 日本語表記」 or "bilingual"). Default order: English first, then the original language.
3. **Language pair** — e.g. ja → en+ja bilingual.

## Step 2: Formatting rules (pass these to every translation agent verbatim)

1. Headings: `# English Title / 日本語タイトル` (target language first, original second).
2. Body paragraphs: target-language paragraph first, then the original paragraph immediately after, as two separate paragraphs.
3. Short list items: one line `- English / 日本語`. Long items: target language line, original on the next line of the same bullet.
4. Tables: header cells `English / 日本語`. Data cells: `English / 日本語` if short (≤ ~6 words), otherwise `English<br>日本語`.
5. Code blocks, shell commands, JSON/YAML, queries (PromQL/SQL/etc.), env var names, metric/event names, file paths, URLs: keep byte-identical. Translate only comments inside code blocks as `# English / 日本語`.
6. ASCII art / box-drawing diagrams: keep unchanged — translating labels breaks alignment.
7. Never duplicate identical strings: if the original is already in the target language (e.g. a product name or `- Claude Code CLI`), write it once, not `X / X`.
8. Do not change meaning, structure, section order, section numbering, or relative links.
9. Orthography of both languages must be exact — no mojibake, no ASCII substitution of accented characters.

For `replace` mode, use rules 5, 6, 8, 9 only and translate everything else fully.

## Step 3: Dispatch translation agents

- One agent per file, **all dispatched in parallel in a single message** (files are independent).
- **Model: default `sonnet`.** Long structured technical documents (tables, code blocks, metric names) need high instruction fidelity, and sonnet preserves structure 1:1 on 300+ line bilingual conversions. `haiku` is a reasonable speed/cost choice for short (< ~100 lines) plain-prose files with no tables or code. When in doubt, sonnet.
- Agents must **write to the session scratchpad** (e.g. `<scratchpad>/translation-out/<filename>`), never edit the originals — the orchestrator applies results after verification. This also keeps parallel agents out of the working tree.
- Each agent's final message: output path + line count only.

## Step 4: Verify before applying

Run these checks on every output (script them, don't eyeball):

```bash
# Code fence count must match the original
grep -c '^```' original.md output.md
# Spot-check that technical identifiers survived verbatim (pick 2-3 from the original)
grep -n 'some_metric_name_total' output.md
```

Also spot-read the head of each file for rule-7 duplications and natural phrasing. Line count of a bilingual output should be roughly 1.5–2× the original — if it is ≈1× the agent likely dropped content; if the fence count differs, reject and re-run that file.

## Step 5: Apply and report

Copy verified outputs over the originals, then `git diff --stat` (and `git diff --check`). Report: files converted, model used, any rejected/re-run files. Commit only if the user asked.
