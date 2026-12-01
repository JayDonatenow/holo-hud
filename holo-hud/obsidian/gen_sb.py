import math, random
random.seed(8)

# The second brain, business only. (label, note it opens)
ROOT = ("Second Brain", "Second Brain")
HUBS = {
    "Inbox":     [("Build software and sell it", "Build software and sell it"), ("Make 1k", "Make 1k")],
    "Ideas":     [],
    "Projects":  [("Roblox game", "Roblox game"), ("Holo HUD theme", "Holo HUD theme")],
    "Areas":     [("Marketing", "Marketing"), ("Money", "Money")],
    "Resources": [("Research", "Research")],
    "Archive":   [],
}
NX, NY, NZ = 9, 5, 4
SX, SY, SZ = 90, 80, 80

nodes, index = [], {}
for iz in range(NZ):
    for iy in range(NY):
        for ix in range(NX):
            nodes.append(dict(
                x=(ix-(NX-1)/2)*SX + random.uniform(-26, 26),
                y=(iy-(NY-1)/2)*SY + random.uniform(-22, 22),
                z=(iz-(NZ-1)/2)*SZ + random.uniform(-26, 26),
                s=random.choice([5, 6, 6, 7]), label=None, link=None, hub=False))
            index[(ix, iy, iz)] = len(nodes)-1

def mark(key, label, link, size):
    nodes[index[key]].update(label=label, link=link, s=size, hub=True)

# hand-placed so the names never overlap
mark((3, 2, 2), ROOT[0], ROOT[1], 28)
hub_spots = {"Inbox": (0, 1, 2), "Ideas": (2, 0, 2), "Projects": (5, 0, 2),
             "Areas": (6, 3, 2), "Resources": (2, 3, 2), "Archive": (0, 3, 2)}
kid_spots = {"Build software and sell it": (0, 0, 1), "Make 1k": (0, 2, 1),
             "Roblox game": (6, 1, 1), "Holo HUD theme": (4, 1, 1),
             "Marketing": (4, 4, 1), "Money": (6, 4, 1), "Research": (3, 4, 1)}
for h, kids in HUBS.items():
    mark(hub_spots[h], h, h, 20)
    for k, link in kids:
        mark(kid_spots[k], k, link, 14)

edges = []
for (ix, iy, iz), i in index.items():
    def link(j, keep=0.66):
        if random.random() < keep: edges.append((i, j, False))
    if ix < NX-1: link(index[(ix+1, iy, iz)])
    if iy < NY-1: link(index[(ix, iy+1, iz)])
    if iz < NZ-1: link(index[(ix, iy, iz+1)])
    if ix < NX-1 and iy < NY-1: link(index[(ix+1, iy+1, iz)], 0.35)

def hub_index(label):
    return next(i for i, n in enumerate(nodes) if n['label'] == label)

root = hub_index(ROOT[0])
for h, kids in HUBS.items():
    edges.append((root, hub_index(h), True))
    for k, _ in kids:
        edges.append((hub_index(h), hub_index(k), True))

def r1(v): return f"{v:.1f}".rstrip('0').rstrip('.')
out = ['<div class="hg-wrap"><div class="hg-scene">']
for (i, j, hi) in edges:
    a, b = nodes[i], nodes[j]
    dx, dy, dz = b['x']-a['x'], b['y']-a['y'], b['z']-a['z']
    L = math.sqrt(dx*dx+dy*dy+dz*dz); h = math.hypot(dx, dz)
    ya = math.degrees(math.atan2(-dz, dx)); pa = math.degrees(math.atan2(dy, h))
    cls = "hg-e hg-hi" if hi else "hg-e"
    out.append(f'<i class="{cls}" style="--x1:{r1(a["x"])};--y1:{r1(a["y"])};--z1:{r1(a["z"])};--l:{r1(L)};--ya:{r1(ya)}deg;--pa:{r1(pa)}deg"></i>')
for n in nodes:
    label = ''
    if n['label']:
        label = f'<a class="hg-t internal-link" data-href="{n["link"]}" href="{n["link"]}" target="_blank" rel="noopener">{n["label"]}</a>'
    hub = " hg-hub" if n['hub'] else ""
    out.append(f'<i class="hg-p" style="--x:{r1(n["x"])};--y:{r1(n["y"])};--z:{r1(n["z"])};--s:{n["s"]}"><i class="hg-f"><i class="hg-b{hub}"></i>{label}</i></i>')
out.append('</div></div>')
html = "".join(out)
open("sb.html.part", "w").write(html)
open("Second Brain.md", "w").write("---\ncssclasses: hg-page sb-home\n---\n" + html + "\n")
print(len(html), len(nodes), len(edges))
