---
name: insights-ja
description: Use when the user wants the Claude Code /insights usage report explained in Japanese — right after /insights ran, or when asked 「インサイト解説して」「insightsを日本語で」「使用状況レポートの解説」.
model: haiku
disable-model-invocation: true
---

# Insights Report — Japanese Explanation

Explain the latest /insights usage report in Japanese. Be concrete: keep numbers, session counts, and tool-call stats from the report.

## Data source (strict priority — do NOT search anywhere else)

1. **Insights JSON already in this conversation** (when /insights just ran) — use it directly. Skip all file reads.
2. `~/.claude/usage-data/report.html` — always a copy of the latest report. Read it directly with the Read tool; the report text is inside the HTML body. Ignore CSS/JS blocks.
3. If `report.html` is missing: pick the newest `~/.claude/usage-data/report-*.html` by filename timestamp.

Never explore `~/.claude/cache`, project directories, or `facets/` — everything needed is in the report itself.

## Output structure (Japanese, markdown headings)

1. **全体像** — Period, session count, commit count, one-line summary of how the user works
2. **主な作業領域** — Bullet list by area, with session counts
3. **使い方の特徴** — The essence of the interaction style (e.g. balance between delegation and auditing)
4. **うまくいっていること** — 2-3 points drawn from impressive workflows
5. **摩擦・改善点** — Friction categories with concrete examples. Most frequent first
6. **提案** — Suggested CLAUDE.md additions / skill-ification / hooks. Note if something is already addressed by existing CLAUDE.md or rules
7. **締め** — Close lightly in 2-3 sentences drawn from fun_ending or at_a_glance

## Style

- Japanese. Keep technical terms, tool names, and file names as-is in the original. Do not mix in English general vocabulary otherwise (translate them, e.g. "dozen" → 「十数件」, "strength" → 「強み」)
- Keep each section a length that can be read in one sitting (rule of thumb: a few lines to about 10 lines). Do not produce a verbatim translation of the entire report
- Don't omit numbers (write "90セッション" instead of "多くの")
- If the session has a tone/style setting (output style) configured, follow it
