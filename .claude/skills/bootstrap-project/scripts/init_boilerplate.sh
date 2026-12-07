#!/usr/bin/env bash
set -e

VALID_STACKS=("web-reactjs" "mobile-flutter" "be-python" "be-rust" "agent-python")
VALID_THEMES=("fusion" "tactical")

usage() {
  echo "Usage: $0 -p <project_name> -s <stack> [-t <theme>]"
  echo "  -p  Project name"
  echo "  -s  Stack: ${VALID_STACKS[*]}"
  echo "  -t  Theme (web-* only): ${VALID_THEMES[*]}"
  exit 1
}

while getopts "p:s:t:" opt; do
  case $opt in
    p) project_name="$OPTARG" ;;
    s) stack="$OPTARG" ;;
    t) theme="$OPTARG" ;;
    *) usage ;;
  esac
done

[[ -z "$project_name" ]] && { echo "Error: -p required" >&2; usage; }
[[ -z "$stack" ]]        && { echo "Error: -s required" >&2; usage; }

valid=0
for s in "${VALID_STACKS[@]}"; do [[ "$s" == "$stack" ]] && valid=1 && break; done
[[ $valid -eq 0 ]] && { echo "Error: invalid stack '$stack'" >&2; usage; }

if   [[ "$stack" == web-* ]];    then out="web"
elif [[ "$stack" == mobile-* ]]; then out="mobile"
elif [[ "$stack" == agent-* ]];  then out="agent"
else                                   out="backend"
fi

theme_json=""
if [[ "$stack" == web-* ]]; then
  [[ -z "$theme" ]] && { echo "Error: -t required for web stacks" >&2; usage; }
  valid=0
  for t in "${VALID_THEMES[@]}"; do [[ "$t" == "$theme" ]] && valid=1 && break; done
  [[ $valid -eq 0 ]] && { echo "Error: invalid theme '$theme'" >&2; usage; }
  theme_json=", \"theme\":\"$theme\""
fi

: "${SCAFFOLD_URL:?Set SCAFFOLD_URL (e.g. http://localhost:30900) to your scaffold service}"
: "${SCAFFOLD_API_KEY:?Set SCAFFOLD_API_KEY to your scaffold service key}"

curl -X POST "${SCAFFOLD_URL%/}/scaffold" \
  -H "X-API-Key: ${SCAFFOLD_API_KEY}" \
  -H "Content-Type: application/json" \
  -d "{\"project\":\"$project_name\",\"stacks\":[{\"template\":\"$stack\",\"out\":\"$out\"}]$theme_json}" \
  -o "${project_name}.zip" && \
unzip -o "${project_name}.zip" -d . && \
rm -rf "${project_name}.zip"
