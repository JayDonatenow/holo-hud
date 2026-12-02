# holo-hud

A futuristic look for Claude Code (the desktop and mobile apps' Code tab). When a session starts, the screen is black, a tiny square pixels float together into a turning 3D sphere, explode, and grow into a glowing black and white tree of life (canopy above, roots below, a pulsing hologram base). It speaks a welcome through your Mac's own voice, gives Claude a dry, onboard-assistant tone, a "systems online" line above the message box and a suggested first prompt.

It also includes a matching Obsidian theme in `holo-hud/obsidian/holo-hud.css`: the animated intro (pixels gather into a sphere, explode, and become a calm black and white network) behind navy glass panels, with electric-blue lines. Copy it into your vault's `.obsidian/snippets` folder and switch it on under Settings, Appearance, CSS snippets. `holo-hud/obsidian/Notes Graph.md` is a 3D holographic graph of your notes (a swaying white network with your notes as the labelled hubs). Copy it into your vault and open it; `gen_graph.py` redraws it from a list of notes.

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
