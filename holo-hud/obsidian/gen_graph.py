import math, random
random.seed(8)

# Your notes. Home sits in the middle, the four branches and their children are spread through the lattice.
ROOT = "Home"
BRANCHES = [
    ("Projects", ["Vault setup", "Holo HUD theme"]),
    ("Ideas", ["Idea inbox", "Someday ideas", "Build software and sell it", "Make 1k"]),
    ("Roblox game", ["Gameplay loop", "Map design"]),
    ("Claude theme", ["Color palette", "Canvas styling"]),
]
NX, NY, NZ = 9, 5, 4
SX, SY, SZ = 90, 80, 80

def pos(ix, iy, iz):
    return dict(
        x=(ix-(NX-1)/2)*SX + random.uniform(-26, 26),
        y=(iy-(NY-1)/2)*SY + random.uniform(-22, 22),
        z=(iz-(NZ-1)/2)*SZ + random.uniform(-26, 26))

nodes = []
index = {}
for iz in range(NZ):
    for iy in range(NY):
        for ix in range(NX):
            p = pos(ix, iy, iz)
            p.update(s=random.choice([5, 6, 6, 7]), label=None, hub=False)
            index[(ix, iy, iz)] = len(nodes)
            nodes.append(p)

# hubs: the centre for Home, then the notes at spaced-out spots in the front two layers so names stay readable
def mark(key, label, size):
    n = nodes[index[key]]
    n.update(label=label, s=size, hub=True)

mark((4, 2, 2), ROOT, 26)
spots = [(1, 1, 2), (3, 0, 2), (5, 4, 2), (7, 3, 2),                  # branches
         (0, 3, 1), (2, 4, 1),                                         # Projects
         (2, 0, 1), (4, 0, 1), (3, 3, 0), (4, 4, 1),                   # Ideas
         (6, 0, 1), (8, 1, 1),                                         # Roblox game
         (6, 3, 1), (8, 4, 1)]                                         # Claude theme
labels = [b for b, _ in BRANCHES] + [k for _, ks in BRANCHES for k in ks]
# order the children so each sits near its branch: branch i -> children pairs
kids = [k for _, ks in BRANCHES for k in ks]
branch_spots, kid_spots = spots[:4], spots[4:]
for (b, _), sp in zip(BRANCHES, branch_spots):
    mark(sp, b, 19)
for k, sp in zip(kids, kid_spots):
    mark(sp, k, 14)

# the lattice lines
edges = []
for (ix, iy, iz), i in index.items():
    def link(j, keep=0.66):
        if random.random() < keep:
            edges.append((i, j, False))
    if ix < NX-1: link(index[(ix+1, iy, iz)])
    if iy < NY-1: link(index[(ix, iy+1, iz)])
    if iz < NZ-1: link(index[(ix, iy, iz+1)])
    if ix < NX-1 and iy < NY-1: link(index[(ix+1, iy+1, iz)], 0.35)

def hub_index(label):
    return next(i for i, n in enumerate(nodes) if n['label'] == label)

# a few brighter lines show how your notes belong together
root = hub_index(ROOT)
for b, ks in BRANCHES:
    edges.append((root, hub_index(b), True))
    for k in ks:
        edges.append((hub_index(b), hub_index(k), True))

def r1(v): return f"{v:.1f}".rstrip('0').rstrip('.')

out = ['<div class="hg-wrap"><div class="hg-scene">']
for (i, j, hi) in edges:
    a, b = nodes[i], nodes[j]
    dx, dy, dz = b['x']-a['x'], b['y']-a['y'], b['z']-a['z']
    L = math.sqrt(dx*dx+dy*dy+dz*dz)
    h = math.hypot(dx, dz)
    ya = math.degrees(math.atan2(-dz, dx))
    pa = math.degrees(math.atan2(dy, h))
    cls = "hg-e hg-hi" if hi else "hg-e"
    out.append(f'<i class="{cls}" style="--x1:{r1(a["x"])};--y1:{r1(a["y"])};--z1:{r1(a["z"])};--l:{r1(L)};--ya:{r1(ya)}deg;--pa:{r1(pa)}deg"></i>')
for n in nodes:
    label = f'<span class="hg-t">{n["label"]}</span>' if n['label'] else ''
    hub = " hg-hub" if n['hub'] else ""
    out.append(f'<i class="hg-p" style="--x:{r1(n["x"])};--y:{r1(n["y"])};--z:{r1(n["z"])};--s:{n["s"]}"><i class="hg-f"><i class="hg-b{hub}"></i>{label}</i></i>')
out.append('</div></div>')
html = "".join(out)
open("graph.html.part", "w").write(html)
open("Notes Graph.md", "w").write("---\ncssclasses: hg-page\n---\n" + html + "\n")
print(len(html), len(nodes), len(edges))
