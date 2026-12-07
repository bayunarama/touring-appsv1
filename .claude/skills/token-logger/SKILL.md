---
name: token-logger
description: Log estimated token usage after meaningful development work. Only log when files are changed, code is generated, or bugs are fixed. Skip for pure Q&A or short explanations.
---

# Token Logger

Log estimated token usage to `.claude/logs/token-usage.jsonl` (JSONL format) after meaningful development work.

## When to Run

Only log when:
- Files written/edited → log
- Code generated → log
- Fix bug → log
- **Pure Q&A / short explanation → skip**

## Steps

1. **Estimate tokens** — estimate based on session context:
   - `input_tokens`: total prompt + file context sent (rough estimate)
   - `output_tokens`: total response generated (rough estimate)
   - `total_tokens`: sum of both

2. **Capture user metadata**:
   - `user_id`: take from user context if available; otherwise use `null`.
   - `model`: use the model name for this session (e.g. `claude-opus-4-7`); otherwise use `null`.

3. **Summarize the task** — use the user's first message in this session, trimmed to ≤ 10 words.

4. **List changed files** — include every file created or edited during this task.

5. **Append** a new line (JSONL format) to `.claude/logs/token-usage.jsonl`:

```json
{"timestamp":"2026-05-08T13:00:00+07:00","user_id":null,"model":"claude-opus-4-7","task":"task summary ≤ 10 words","input_tokens":18500,"output_tokens":3200,"total_tokens":21700,"files_changed":["src/components/Foo.tsx"]}
```

## Rules

- JSONL format: each line is a complete JSON object (no wrapping array, no comma between lines).
- Always append — never read or overwrite existing entries. Fast append-only.
- `timestamp` must use ISO 8601 format with timezone offset (e.g. `+07:00`).
- `user_id` required if available from user context; otherwise use `null`.
- `model` set with model name if available; otherwise use `null`.
- `task` is a short summary from the user's first message, not a list of files changed.
- Token values are estimates — precision is not required, ballpark is fine.
- `files_changed` should be relative paths from the project root.
- **Skip log** for pure Q&A or short explanation without file changes/code generation.
