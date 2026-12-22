#!/bin/bash
# Runs after an edit by Claude Code. Formats Swift and lints Markdown.
# Exit 2 sends the lint findings back to the agent. A missing tool is not an error.
file=$(node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).tool_input.file_path??"")}catch{}})')
[ -f "$file" ] || exit 0
root="${CLAUDE_PROJECT_DIR:-$(pwd)}"

case "$file" in
"$root"/Vendor/*) ;;
*.swift)
    command -v xcrun >/dev/null && xcrun swift-format format --in-place "$file" 2>/dev/null
    ;;
*.md)
    lint="$root/../ste-humanize-skill/scripts/lint.py"
    if [ -f "$lint" ] && ! findings=$(python3 "$lint" "$file" 2>&1); then
        echo "$findings" | grep -i 'hard' >&2
        exit 2
    fi
    ;;
esac
exit 0
