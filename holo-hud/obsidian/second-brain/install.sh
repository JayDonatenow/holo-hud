#!/bin/bash
# Adds the holo-hud second brain to your Obsidian vault named "notes".
# It never overwrites a note you already have; it only refreshes the graph page and the style.
# Usage: install.sh <commit>
SHA="${1:-main}"
RAW="https://raw.githubusercontent.com/JayDonatenow/holo-hud/$SHA/holo-hud/obsidian"
v="$(dirname "$(find ~/Downloads ~/Documents -type d -path '*/notes/.obsidian' -print -quit 2>/dev/null)")"
if [ ! -d "$v/.obsidian" ]; then echo "Could not find your notes vault."; exit 1; fi
mkdir -p "$v/Templates" "$v/.obsidian/snippets"
get() {
  local dest="$v/$1"
  local url="$RAW/second-brain/$(printf '%s' "$1" | sed 's/ /%20/g')"
  if [ -e "$dest" ] && [ "$2" != "force" ]; then echo "kept   $1"; return; fi
  if curl -fsSL "$url" -o "$dest"; then echo "added  $1"; else echo "FAILED $1"; fi
}
get "Second Brain.md" force
get "second-brain.webp" force
for f in "Inbox.md" "Areas.md" "Resources.md" "Archive.md" "Marketing.md" "Money.md" "Research.md" \
         "Build software and sell it.md" "Make 1k.md" "How this works.md" \
         "Templates/Business idea.md" "Templates/Project.md" "Templates/Daily note.md"; do
  get "$f"
done
curl -fsSL "$RAW/holo-hud.css" -o "$v/.obsidian/snippets/holo-hud.css" && echo "style updated"
echo "Second brain installed. Open the note called Second Brain."
