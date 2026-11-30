# holo-hud

A futuristic look for Claude Code (the desktop and mobile apps' Code tab). When a session starts, the screen is black, a white 3D orb fades in and floats, and then you follow it away as a vast field of stars in natural star colors rushes past and settles into a slow drift. It speaks a welcome through your Mac's own voice, gives Claude a dry, onboard-assistant tone, a "systems online" line above the message box and a suggested first prompt.

It also includes a matching Obsidian theme in `holo-hud/obsidian/holo-hud.css`: a drifting star field, navy glass panels, electric-blue lines and a gold core glow. Copy it into your vault's `.obsidian/snippets` folder and switch it on under Settings, Appearance, CSS snippets. `holo-hud/obsidian/notes-tree.svg` is a drawn notes tree (glowing balls joined by thin lines); embed it in a note with `![[notes-tree.svg]]`. `gen_tree.py` redraws it from a list of notes.

The plugin restyles Claude Code only. Regular Claude chat on claude.ai does not support mods.

## Install

In the desktop app: click + next to the prompt box, then Plugins, Add marketplace with `JayDonatenow/holo-hud`, then Add plugin and choose `holo-hud`.

At the prompt of a terminal session:

```
/plugin install holo-hud --marketplace JayDonatenow/holo-hud
```

From a shell:

```
claude plugin install holo-hud --marketplace JayDonatenow/holo-hud
```
