#!/usr/bin/env bash
# validate-bash.sh — Pre-tool hook: blocks unsafe Bash commands before execution.
#
# Claude Code calls this script before running any Bash tool.
# Exit 0 = allow, Exit 1 = block (Claude will not execute the command).
#
# Input: the command string is passed as the first argument ($1).

COMMAND="$1"

# ── Blocked patterns ──────────────────────────────────────────────────────────

BLOCKED_PATTERNS=(
  "rm -rf /"
  "rm -rf ~"
  "rm -rf \*"
  "git push --force origin master"
  "git push --force origin main"
  "git reset --hard"
  "chmod -R 777"
  "dd if="
  "> /dev/sd"
  "mkfs"
  ":(){ :|:& };:"
)

for pattern in "${BLOCKED_PATTERNS[@]}"; do
  if echo "$COMMAND" | grep -qF "$pattern"; then
    echo "[hook] BLOCKED: unsafe command detected — '$pattern'"
    exit 1
  fi
done

# ── Warn-only patterns (log but allow) ───────────────────────────────────────

WARN_PATTERNS=(
  "git push"
  "npm publish"
  "cargo publish"
  "docker push"
)

for pattern in "${WARN_PATTERNS[@]}"; do
  if echo "$COMMAND" | grep -qF "$pattern"; then
    echo "[hook] WARNING: potentially irreversible command — '$pattern'"
  fi
done

exit 0
