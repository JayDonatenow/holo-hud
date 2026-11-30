import math, random

W, H = 1600, 980
root = ("HOME", 800, 150)
branches = [
    ("PROJECTS", ["VAULT SETUP", "HOLO HUD THEME"]),
    ("IDEAS", ["IDEA INBOX", "SOMEDAY IDEAS"]),
    ("ROBLOX GAME", ["GAMEPLAY LOOP", "MAP DESIGN"]),
    ("CLAUDE THEME", ["COLOR PALETTE", "CANVAS STYLING"]),
]
leaf_y, branch_y = 790, 470
leaf_gap = 176
leaf_x0 = 800 - leaf_gap * 3.5

nodes = []   # (label, x, y, r, kind)
edges = []   # (x1,y1,x2,y2,kind)
branch_pos = []
li = 0
for name, kids in branches:
    kx = []
    for k in kids:
        x = leaf_x0 + li * leaf_gap
        li += 1
        kx.append(x)
        nodes.append((k, x, leaf_y, 26, "leaf"))
    bx = sum(kx) / len(kx)
    branch_pos.append(bx)
    nodes.append((name, bx, branch_y, 38, "branch"))
    for x in kx:
        edges.append((bx, branch_y + 38, x, leaf_y - 26, "leaf"))
rx = sum(branch_pos) / len(branch_pos)
nodes.append((root[0], rx, root[2], 56, "root"))
for bx in branch_pos:
    edges.append((rx, root[2] + 56, bx, branch_y - 38, "branch"))

def path(x1, y1, x2, y2):
    dy = (y2 - y1) * 0.55
    return f"M{x1:.1f} {y1:.1f} C{x1:.1f} {y1+dy:.1f} {x2:.1f} {y2-dy:.1f} {x2:.1f} {y2:.1f}"

random.seed(5)
out = []
out.append(f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {W} {H}" width="{W}" height="{H}">')
out.append('''<defs>
<radialGradient id="gRoot" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset="0.28" stop-color="#ffe3b0"/><stop offset="0.62" stop-color="#ffb347"/><stop offset="1" stop-color="#7a3d05"/></radialGradient>
<radialGradient id="gBranch" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset="0.3" stop-color="#bcd2ff"/><stop offset="0.68" stop-color="#4f84ff"/><stop offset="1" stop-color="#0c2a8a"/></radialGradient>
<radialGradient id="gLeaf" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="#d7e5ff"/><stop offset="0.75" stop-color="#7fa6ff"/><stop offset="1" stop-color="#1f3f9e"/></radialGradient>
<radialGradient id="hRoot" cx="50%" cy="50%" r="50%"><stop offset="0.25" stop-color="#ffb347" stop-opacity="0.55"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
<radialGradient id="hBlue" cx="50%" cy="50%" r="50%"><stop offset="0.25" stop-color="#5b8cff" stop-opacity="0.5"/><stop offset="1" stop-color="#5b8cff" stop-opacity="0"/></radialGradient>
<linearGradient id="gLine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd58a"/><stop offset="0.5" stop-color="#9dbbff"/><stop offset="1" stop-color="#5b8cff"/></linearGradient>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
<style>
.line{fill:none;stroke:url(#gLine);stroke-width:1.6;stroke-linecap:round;opacity:.9}
.flow{fill:none;stroke:#ffffff;stroke-width:2.2;stroke-linecap:round;stroke-dasharray:3 120;opacity:.9;animation:flow 5s linear infinite}
@keyframes flow{to{stroke-dashoffset:-123}}
.label{font-family:"Futura","Avenir Next","Helvetica Neue",Arial,sans-serif;fill:#eaf2ff;letter-spacing:3px;text-anchor:middle}
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 5s ease-in-out infinite alternate}
@keyframes pulse{from{opacity:.65;transform:scale(.94)}to{opacity:1;transform:scale(1.06)}}
.orbit{transform-box:fill-box;transform-origin:center;animation:orbit 38s linear infinite}
@keyframes orbit{to{transform:rotate(360deg)}}
</style>
</defs>''')

# faint core glow behind the root
out.append(f'<ellipse cx="{rx:.0f}" cy="{root[2]}" rx="420" ry="190" fill="url(#hRoot)" opacity="0.28"/>')

# lines first: a wide soft copy for glow, then the crisp line, then a travelling light
for i, (x1, y1, x2, y2, kind) in enumerate(edges):
    d = path(x1, y1, x2, y2)
    out.append(f'<path d="{d}" fill="none" stroke="#5b8cff" stroke-width="7" opacity="0.22" filter="url(#soft)"/>')
    out.append(f'<path d="{d}" class="line"/>')
    out.append(f'<path d="{d}" class="flow" style="animation-delay:{-(i*0.63):.2f}s" filter="url(#glow)"/>')
    out.append(f'<circle r="3.2" fill="#ffffff" filter="url(#glow)"><animateMotion dur="{4.2 + (i % 4) * 0.7:.1f}s" begin="{-(i*0.9):.1f}s" repeatCount="indefinite" path="{d}"/></circle>')

# orbit rings around the root
out.append(f'<g class="orbit"><ellipse cx="{rx:.0f}" cy="{root[2]}" rx="104" ry="30" fill="none" stroke="#ffd58a" stroke-width="1.1" stroke-dasharray="2 9" opacity="0.8" transform="rotate(-18 {rx:.0f} {root[2]})"/></g>')
out.append(f'<g class="orbit" style="animation-duration:60s;animation-direction:reverse"><ellipse cx="{rx:.0f}" cy="{root[2]}" rx="132" ry="44" fill="none" stroke="#9dbbff" stroke-width="1" stroke-dasharray="1 12" opacity="0.7" transform="rotate(14 {rx:.0f} {root[2]})"/></g>')

# nodes: halo, ball, specular, label
for label, x, y, r, kind in nodes:
    grad = {"root": "gRoot", "branch": "gBranch", "leaf": "gLeaf"}[kind]
    halo = "hRoot" if kind == "root" else "hBlue"
    out.append(f'<circle cx="{x:.1f}" cy="{y}" r="{r*2.6:.0f}" fill="url(#{halo})" class="pulse"/>')
    out.append(f'<circle cx="{x:.1f}" cy="{y}" r="{r}" fill="url(#{grad})" filter="url(#glow)"/>')
    out.append(f'<circle cx="{x:.1f}" cy="{y}" r="{r}" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1"/>')
    out.append(f'<ellipse cx="{x - r*0.3:.1f}" cy="{y - r*0.38:.1f}" rx="{r*0.34:.1f}" ry="{r*0.2:.1f}" fill="#ffffff" opacity="0.85" transform="rotate(-28 {x - r*0.3:.1f} {y - r*0.38:.1f})"/>')
    fs = {"root": 25, "branch": 19, "leaf": 13}[kind]
    if kind == "leaf":
        out.append(f'<text x="{x:.1f}" y="{y + r + 30:.1f}" class="label" font-size="{fs}" filter="url(#glow)">{label}</text>')
    else:
        out.append(f'<text x="{x + r + 20:.1f}" y="{y + fs*0.35:.1f}" class="label" style="text-anchor:start" font-size="{fs}" filter="url(#glow)">{label}</text>')

# a few floating pixel squares around the tree, echoing the intro
for i in range(46):
    px, py = random.randint(40, W - 40), random.randint(40, H - 40)
    s = random.choice([2, 2, 3, 4])
    col = random.choice(["#ffffff", "#9dbbff", "#ffd58a", "#5b8cff"])
    op = random.choice([0.25, 0.4, 0.55])
    dur = random.randint(7, 15)
    out.append(f'<rect x="{px}" y="{py}" width="{s}" height="{s}" fill="{col}" opacity="{op}"><animate attributeName="opacity" values="{op};{min(op+0.4,1):.2f};{op}" dur="{dur}s" repeatCount="indefinite" begin="-{random.randint(0,dur)}s"/></rect>')

out.append('</svg>')
svg = "\n".join(out)
open("notes-tree.svg", "w").write(svg)
print(len(svg))
