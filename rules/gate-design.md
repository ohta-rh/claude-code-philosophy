---
paths:
  - "**/hooks/**"
  - "**/scripts/harness/**"
  - "**/*gate*.py"
  - "**/*gate*.sh"
  - "**/test_*gate*"
  - "**/.claude/settings.json"
  - ".github/workflows/**"
  - "**/*.sh"
---

# Writing gates, hooks and shell test drivers

**Audience:** anyone writing or reviewing a PreToolUse/Stop hook, a CI gate, a check script, or a shell script that judges pass/fail.
**Source:** ADR-0003 in `~/.claude/docs/adr/`. Promoted from a project harness after one secret-scanning hook needed three review rounds for the same class of hole (2026-11-20).

## Gates and hooks

- **Fail closed.** Anything the gate cannot classify — required tool missing, unexpected exit code, unparsable input, API failure, an exception — blocks. Allow-on-error only for a documented case with a named authoritative backstop (e.g. CI), and it prints a warning. Remember Claude Code treats hook exit 1 as non-blocking: catch exceptions and exit 2.
- **Parse commands the way the shell does, then fall back.** A Bash hook that looks for a command (`git commit`, `git merge`) must handle: newline and `;`/`&&`/`||`/`|` separators, subshells `( … )`, `cd`/`pushd` before it, `git -C`/`-c`/`--git-dir`/`--work-tree` and other global options, `VAR=value`/`env`/`command`/`time`/`exec` prefixes, a full path to the binary, `bash -c '…'` payloads, heredoc bodies (both as messages and as scripts fed to a shell). When parsing fails, or a regex finds the command on the original text but nothing resolved, **act on the current directory — never allow**.
- **Enumerate files with NUL separators** (`git ls-files -z`, `git diff -z --name-only`), never newline-split or pass paths through a shell. Test a name with spaces, a newline and non-ASCII.
- **Isolate from project config.** Never read a config, ignore file or allowlist the change under test can edit, unless it is the documented, reviewed exception list. Run tools with an out-of-tree config; refuse a repo-level ignore file.
- **Cover every suppression form** of the tool (inline comments, config sections, ignore files, CLI flags).
- **Reject path traversal** in any path argument: absolute paths, `..`, symlinks, anything resolving outside the intended root.
- **Self-test against a real temp repository** (`git init` in a temp dir) besides mocked unit tests; skip only when the external tool is absent.
- **Never print secret values** — file, line and rule only.
- **Register it.** A hook that is not in `settings.json` guards nothing; do not describe it as active until the entry exists and a re-read of the file confirms it.
- The first security review of a new gate lists every bypass considered and the test that closes it. Re-review each fix diff by re-running the previous round's probes — a fix can reopen an earlier hole.

## Shell test drivers

- Start with `set -euo pipefail`.
- Assert the exact expected failure (exit code **and** message or case ID), not merely "non-zero".
- Never mask an exit code: `cmd > "$LOG" 2>&1; rc=$?` — never `| tail`, `|| true`, `&>/dev/null` on a judged step.
- Key each result line by case ID; a missing line counts as a failure.
