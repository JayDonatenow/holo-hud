import math, random, base64, json
random.seed(11)
W, H = 1600, 900
CX, CY = 800, 450
T0 = 10.4

def f(v): return f"{v:.1f}"

# ---- the pixels: scattered -> sphere -> explosion
N = 340
squares = []
for i in range(N):
    x0, y0 = random.uniform(40, W-40), random.uniform(30, H-30)
    dx, dy = random.uniform(-22, 22), random.uniform(-22, 22)
    th = random.uniform(0, 2*math.pi); cp = random.uniform(-1, 1); sp = math.sqrt(1-cp*cp)
    R = 150
    bx, by, bz = sp*math.cos(th)*R, cp*R, sp*math.sin(th)*R
    x1, y1 = CX + bx, CY + by
    depth = (bz/R)*0.5+0.5
    o1 = 0.35 + 0.65*depth
    d = math.hypot(bx, by, bz) or 1
    speed = random.uniform(120, 760)
    x2 = x1 + bx/d*speed*1.5 + random.uniform(-14, 14)
    y2 = y1 + by/d*speed + random.uniform(-14, 14)
    s = random.choice([3, 4, 4, 5]) * (0.7 + 0.5*depth)
    shade = random.choice(["#ffffff", "#ffffff", "#d2d2d2", "#9c9c9c"])
    delay = random.uniform(0, 1.8)
    squares.append((x0, y0, dx, dy, x1, y1, o1, x2, y2, s, shade, delay))

sq = "".join(
    f'<rect class="p" width="{s:.1f}" height="{s:.1f}" fill="{c}" style="--x0:{f(x0)};--y0:{f(y0)};--dx:{f(dx)};--dy:{f(dy)};--x1:{f(x1)};--y1:{f(y1)};--o:{o1:.2f};--x2:{f(x2)};--y2:{f(y2)};animation-delay:{dl:.2f}s"/>'
    for (x0, y0, dx, dy, x1, y1, o1, x2, y2, s, c, dl) in squares
)

# ---- the network: dots pop in from the centre outward, then each line draws itself
NX, NY = 9, 5
grid = []
for n in range(NX*NY):
    ix, iy = n % NX, n // NX
    depth = random.random()
    grid.append(dict(
        x=CX + (ix-4)*158 + random.uniform(-34, 34),
        y=CY + (iy-2)*140 + random.uniform(-30, 30),
        hub=random.random() > 0.82, depth=depth))

def edge(p, q):
    ln = math.hypot(q['x']-p['x'], q['y']-p['y'])
    mid = math.hypot((p['x']+q['x'])/2-CX, (p['y']+q['y'])/2-CY)
    delay = T0 + 4 + mid/110 + random.random()
    op = 0.18 + 0.2*(p['depth']+q['depth'])/2
    return (f'<line class="l" x1="{f(p["x"])}" y1="{f(p["y"])}" x2="{f(q["x"])}" y2="{f(q["y"])}" '
            f'stroke-dasharray="{ln:.0f}" style="--len:{ln:.0f};animation-delay:{delay:.2f}s" stroke-opacity="{op:.2f}"/>')

lines = []
for n, p in enumerate(grid):
    ix, iy = n % NX, n // NX
    if ix < NX-1 and random.random() < 0.85: lines.append(edge(p, grid[n+1]))
    if iy < NY-1 and random.random() < 0.85: lines.append(edge(p, grid[n+NX]))
    if ix < NX-1 and iy < NY-1 and random.random() < 0.4: lines.append(edge(p, grid[n+NX+1]))

dots = "".join(
    f'<circle class="d" cx="{f(p["x"])}" cy="{f(p["y"])}" r="{(5.5 if p["hub"] else 3.2)*(0.7+0.5*p["depth"]):.1f}" fill="#fff" opacity="{0.45+0.5*p["depth"]:.2f}" '
    f'style="animation-delay:{T0+0.8+math.hypot(p["x"]-CX,p["y"]-CY)/160:.2f}s"/>'
    for p in grid)

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice">
<defs>
<radialGradient id="g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<style>
.p{{opacity:0;animation:px 24s linear both;transform-box:fill-box}}
@keyframes px{{
0%{{opacity:0;transform:translate(calc(var(--x0)*1px),calc(var(--y0)*1px))}}
8%{{opacity:.85}}
16%{{transform:translate(calc((var(--x0) + var(--dx))*1px),calc((var(--y0) + var(--dy))*1px))}}
38%{{opacity:var(--o);transform:translate(calc(var(--x1)*1px),calc(var(--y1)*1px));animation-timing-function:ease-out}}
43%{{opacity:var(--o);transform:translate(calc(var(--x1)*1px),calc(var(--y1)*1px));animation-timing-function:cubic-bezier(.1,.7,.2,1)}}
62%{{opacity:.8;transform:translate(calc(var(--x2)*1px),calc(var(--y2)*1px))}}
80%{{opacity:0;transform:translate(calc(var(--x2)*1px),calc(var(--y2)*1px))}}
100%{{opacity:0;transform:translate(calc(var(--x2)*1px),calc(var(--y2)*1px))}}}}
.glow{{opacity:0;animation:glow {T0}s ease-in forwards}}
@keyframes glow{{0%,45%{{opacity:0}}95%{{opacity:.9}}100%{{opacity:0}}}}
.flash{{opacity:0;animation:flash 1.6s ease-out {T0}s forwards}}
@keyframes flash{{0%{{opacity:1}}100%{{opacity:0}}}}
.ring{{opacity:0;fill:none;stroke:#fff;stroke-width:2;transform-box:fill-box;transform-origin:center;animation:ring 5s ease-out {T0}s forwards}}
@keyframes ring{{0%{{opacity:.55;transform:scale(.1)}}100%{{opacity:0;transform:scale(1)}}}}
.d{{animation:dot .7s ease-out both;transform-box:fill-box;transform-origin:center}}
@keyframes dot{{from{{opacity:0;transform:scale(.2)}}}}
.l{{stroke:#fff;stroke-width:1.1;animation:draw 1.6s ease-out both}}
@keyframes draw{{from{{stroke-dashoffset:var(--len)}}to{{stroke-dashoffset:0}}}}
@media (prefers-reduced-motion:reduce){{.p,.glow,.flash,.ring{{animation:none;opacity:0}}.d,.l{{animation:none}}}}
</style>
</defs>
<rect width="{W}" height="{H}" fill="#000"/>
<circle class="glow" cx="{CX}" cy="{CY}" r="330" fill="url(#g)"/>
<g>{sq}</g>
<circle class="flash" cx="{CX}" cy="{CY}" r="300" fill="url(#g)"/>
<circle class="ring" cx="{CX}" cy="{CY}" r="760"/>
<g>{"".join(lines)}</g>
<g>{dots}</g>
</svg>'''
open("intro-bg.svg", "w").write(svg)
print(len(svg))
