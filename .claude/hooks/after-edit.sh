#!/bin/bash
# Runs after an edit by Claude Code. Formats Swift, lints Markdown and checks the project rules.
# Exit 2 sends the findings back to the agent. A missing tool is not an error, because CI runs the same checks.
file=$(node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).tool_input.file_path??"")}catch{}})')
[ -f "$file" ] || exit 0
root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
problems=""

case "$file" in
"$root"/Vendor/*) exit 0 ;;
*.swift)
    command -v xcrun >/dev/null && xcrun swift-format format --in-place "$file" 2>/dev/null
    ;;
*.md)
    lint="$root/../ste-humanize-skill/scripts/lint.py"
    if [ -f "$lint" ] && ! output=$(python3 "$lint" "$file" 2>&1); then
        problems=$(echo "$output" | grep -F '[hard]')
    fi
    ;;
esac

if ! output=$(cd "$root" && node scripts/lint-rules.mjs "$file" 2>&1 >/dev/null); then
    problems="$problems"$'\n'"$output"
fi
[ -z "$problems" ] && exit 0
echo "$problems" >&2
exit 2
