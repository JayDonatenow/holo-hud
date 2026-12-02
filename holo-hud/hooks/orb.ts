import {
  abs,
  buffer,
  clamp,
  cos,
  exp,
  floor,
  fract,
  length,
  max,
  min,
  mix,
  mod,
  normalize,
  picture,
  pow,
  shader,
  shapes,
  sin,
  size,
  smoothstep,
  sqrt,
  step,
  time,
  vec2,
  vec3,
  vec4,
} from 'claude-code/shader'

// Boot sequence, black and white, about 25 seconds:
//   0-4s     black; tiny square pixels fade in and float
//   4-9s     the pixels drift together into a turning 3D sphere
//   9-10.4s  the sphere hangs, glowing
//   10.4s    it explodes; a soft flash and one ring
//   10-18s   white dots pop in spreading outward from the centre, then each thin line grows from one dot to the next
//   after    a calm network that sways slowly in 3D, with faint pulses of light along the lines

const T0 = 10.4
const DELAY = 0
const PIXELS = 720

const h1 = (n: number): number => fract(sin(n * 12.9898 + 4.1414) * 43758.5453)

// 720 square pixels. Scattered, then drawn into a turning sphere, then thrown outward in 3D.
const dust = buffer({})

const pixels = shapes(
  { count: 1, instances: PIXELS, cover: 1, draw: 'points', into: dust, blend: 'add', clear: true },
  (_vertex, i) => {
    const t = max(time - DELAY, 0)
    const asp = size.x / size.y
    const k = i * 7.13

    const x0 = (h1(k + 1) - 0.5) * asp * 1.3
    const y0 = (h1(k + 2) - 0.5) * 1.3
    const z0 = (h1(k + 3) - 0.5) * 0.8
    const sway = 0.03 * (0.6 + h1(k + 4))
    const fx = x0 + sway * sin(t * (0.35 + h1(k + 5)) + h1(k + 15) * 6.28)
    const fy = y0 + sway * cos(t * (0.3 + h1(k + 6)) + h1(k + 16) * 6.28)
    const fz = z0 + sway * sin(t * (0.25 + h1(k + 7)) + h1(k + 17) * 6.28)

    const ang = h1(k + 8) * 6.2832
    const cp = h1(k + 9) * 2 - 1
    const sp = sqrt(max(1 - cp * cp, 0))
    const radius = 0.17 * (1 + 0.025 * sin(t * 2.2))
    const bx = sp * cos(ang) * radius
    const by = cp * radius
    const bz = sp * sin(ang) * radius
    const spin = t * 0.55
    const tx = bx * cos(spin) + bz * sin(spin)
    const tz = bz * cos(spin) - bx * sin(spin)
    const ty = by

    const start = 3.8 + 1.8 * h1(k + 10)
    const c = smoothstep(start, start + 3.6, t)
    const px = mix(fx, tx, c)
    const py = mix(fy, ty, c)
    const pz = mix(fz, tz, c)

    const te = max(t - T0, 0)
    const dir = normalize(vec3(tx + 0.0001, ty, tz))
    const speed = 0.3 + 1.5 * h1(k + 11)
    const dist = speed * (1 - exp(te * -0.8)) + 0.035 * te
    const ex = px + dir.x * dist * 1.5
    const ey = py + dir.y * dist
    const ez = pz + dir.z * dist

    const appear = smoothstep(0.4 + h1(k + 12) * 1.8, 2.6 + h1(k + 12) * 1.8, t)
    const gone = 1 - smoothstep(T0 + 2.5 + 4 * h1(k + 13), T0 + 9 + 5 * h1(k + 13), t)
    const alpha = appear * gone

    if (alpha < 0.01) {
      return { hide: true }
    }

    const w = clamp(1.7 - ez * 1.4, 0.3, 4)
    const depth = clamp(tz / radius, -1, 1) * 0.5 + 0.5
    const bright = mix(0.85, 0.4 + 0.6 * depth, c)

    const pick = h1(k + 14)
    let col = vec3(0.66, 0.85, 1)
    if (pick > 0.34) {
      col = vec3(1, 1, 1)
    }
    if (pick > 0.64) {
      col = vec3(1, 0.8, 0.46)
    }
    if (pick > 0.88) {
      col = vec3(0.4, 0.6, 1)
    }

    return {
      at: vec4((ex * 2) / asp, ey * 2, 0.5 * w, w),
      size: clamp((2.4 + 2.4 * h1(k + 18)) / w, 1.5, 14),
      a: vec4(col.x, col.y, col.z, alpha),
      b: vec4(bright, 0, 0, 0),
    }
  },
  spot => vec4(spot.a.x * spot.a.w * spot.b.x * 1.8, spot.a.y * spot.a.w * spot.b.x * 1.8, spot.a.z * spot.a.w * spot.b.x * 1.8, spot.a.w * spot.b.x),
)



// ---- the tree of life -----------------------------------------------------
// A procedural tree: every branch is found from its number alone (its path of left/right/middle choices),
// so the whole thing is a few lines of maths. The canopy grows up, mirrored roots grow down, and a pulsing
// hologram base sits at ground level. The canopy has 5 forks, the roots 4.
const TAU = 6.2831853
const BASEY = -0.17

const CAN = { nb: [3, 3, 3, 2, 2] as [number, number, number, number, number], l0: 0.145, fac: 0.8, az0: 0.3, bias: 0.18, dy: 1, seed: 0, a0: 0.62, aj: 0.22, ab: 0.5, th: [1, 4, 13, 40, 94] as [number, number, number, number, number], cn: [1, 3, 9, 27, 54] as [number, number, number, number, number] }
const ROOT = { nb: [3, 3, 2, 2, 1] as [number, number, number, number, number], l0: 0.103, fac: 0.74, az0: 1.1, bias: -0.03, dy: -1, seed: 7000, a0: 0.55, aj: 0.25, ab: 0.55, th: [1, 4, 13, 31, 999] as [number, number, number, number, number], cn: [1, 3, 9, 18, 0] as [number, number, number, number, number] }

const cross3 = (a: vec3, b: vec3): vec3 => vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)

// one branch: where it starts and ends. The level is read while drawing, so one pass covers every fork level.
const branch = (T: typeof CAN, level: number, idx: number) => {
  let p = vec3(0, BASEY, 0)
  let d = vec3(0, T.dy, 0)
  let len = T.l0
  let az = T.az0
  for (let k = 1; k <= 5; k++) {
    const act = step(k, level)
    let rad = 1
    for (let j = 1; j < 5; j++) {
      rad = rad * mix(1, T.nb[j], step(k, j) * step(j + 1, level))
    }
    const nbp = T.nb[k - 1]
    const dig = mod(floor(idx / rad), nbp)
    const pre = floor(idx / (rad * nbp))
    const key = pre * 7.31 + k * 101 + T.seed
    const q = vec3(p + d * len)
    const s = step(0.9, abs(d.y))
    const e1 = normalize(cross3(d, vec3(s, 1 - s, 0)))
    const e2 = cross3(d, e1)
    const phi = az + (dig * TAU) / nbp
    let ang = T.ab + T.aj * h1(key + 1)
    if (k == 1) {
      ang = T.a0
    }
    const side = vec3(e1 * cos(phi) + e2 * sin(phi))
    const nd = normalize(vec3(d * cos(ang) + side * sin(ang) + vec3(0, T.bias, 0)))
    p = vec3(mix(p, q, act))
    d = vec3(mix(d, nd, act))
    len = len * mix(1, T.fac, act)
    az = az + act * (1.3 + h1(key + 2))
  }
  const p1 = vec3(p + d * len)
  const s2 = step(0.9, abs(d.y))
  const b1 = normalize(cross3(d, vec3(s2, 1 - s2, 0)))
  const key2 = idx * 3.7 + level * 55 + T.seed
  const mid = vec3((p + p1) * 0.5 + b1 * ((h1(key2 + 9) - 0.5) * 0.22 * len))
  return { p0: p, mid: mid, p1: p1, key: key2 }
}

// a running number over all the branches of a tree -> its fork level, and its number within that level
const levelOf = (T: typeof CAN, n: number): number =>
  step(T.th[0], n) + step(T.th[1], n) + step(T.th[2], n) + step(T.th[3], n) + step(T.th[4], n)
const offsetOf = (T: typeof CAN, n: number): number =>
  step(T.th[0], n) * T.cn[0] + step(T.th[1], n) * T.cn[1] + step(T.th[2], n) * T.cn[2] + step(T.th[3], n) * T.cn[3] + step(T.th[4], n) * T.cn[4]

// slow turn about the trunk, a slight look from above, a little perspective: returns screen x, y and depth
const view = (P: vec3, t: number): vec3 => {
  const a = t * 0.3927
  const x1 = P.x * cos(a) + P.z * sin(a)
  const z1 = P.z * cos(a) - P.x * sin(a)
  const y1 = P.y * 0.98723 + z1 * 0.15932
  const z2 = P.y * -0.15932 + z1 * 0.98723
  const f = 1 / (1 - z2 * 0.65)
  return vec3(x1 * f, y1 * f, z2)
}
const fogOf = (z: number): number => clamp(0.62 + z * 1.9, 0.12, 1)
const waveOf = (y: number, t: number): number => {
  const lvl = (y + 0.47) / 0.92
  const wv = fract(t / 4)
  const d = (lvl - wv * 1.15 + 0.08) / 0.07
  return exp(d * d * -1)
}
const beatOf = (t: number): number => {
  const ph = fract(t / 2)
  const a = (ph - 0.08) / 0.07
  const b = (ph - 0.27) / 0.09
  return exp(a * a * -1) + 0.55 * exp(b * b * -1)
}

const GROW = 1.4
// when each fork starts to grow: trunk first, then outward fork by fork; the roots a little later
const startOf = (up: number, level: number, key: number): number => {
  if (up > 0.5) {
    return T0 + 1.2 + level * 1.5 + 0.7 * h1(key)
  }
  return T0 + 3.2 + level * 1.4 + 0.7 * h1(key)
}

// lines for a whole tree: each branch is two straight pieces with a slight bend, and grows outward
const treeLines = (T: typeof CAN, up: number, total: number) =>
  shapes(
    { count: 2, instances: total * 2, cover: 1, draw: 'lines', into: dust, blend: 'add' },
    (vertex, e) => {
      const t = max(time - DELAY, 0)
      const asp = size.x / size.y
      const n = floor(e / 2)
      const half = mod(e, 2)
      const level = levelOf(T, n)
      const b = branch(T, level, n - offsetOf(T, n))
      const ts = startOf(up, level, b.key)
      const prog = smoothstep(ts, ts + GROW, t)
      if (prog < 0.002) {
        return { hide: true }
      }
      const u = (half + vertex) / 2
      const uu = min(u, prog)
      const pos = vec3(mix(mix(b.p0, b.mid, clamp(uu * 2, 0, 1)), mix(b.mid, b.p1, clamp(uu * 2 - 1, 0, 1)), step(0.5, uu)))
      const v = view(pos, t)
      const fog = fogOf(v.z)
      const w = waveOf(pos.y, t)
      return {
        at: vec4((v.x * 2) / asp, v.y * 2, 0.5, 1),
        size: clamp(2.4 - 0.25 * level - 0.4 * (1 - up), 1.1, 2.4),
        a: vec4(u, fog, h1(b.key + 5.3), 0.1 + 0.1 * h1(b.key + 9.1)),
        b: vec4(w, (0.55 + 0.15 * up) - 0.05 * level, 0, 0),
      }
    },
    spot => {
      const phase = fract(time * spot.a.w + spot.a.z)
      const d = abs(spot.a.x - phase)
      const pulse = exp(d * d * -160)
      const level = spot.a.y * (spot.b.y + 0.55 * pulse + 0.7 * spot.b.x)
      return vec4(level, level, level, level)
    },
  )

// a node where each branch ends
const treeNodes = (T: typeof CAN, up: number, total: number) =>
  shapes(
    { count: 1, instances: total, cover: 1, draw: 'points', into: dust, blend: 'add' },
    (_vertex, n) => {
      const t = max(time - DELAY, 0)
      const asp = size.x / size.y
      const level = levelOf(T, n)
      const b = branch(T, level, n - offsetOf(T, n))
      const ts = startOf(up, level, b.key)
      const grow = smoothstep(ts + GROW * 0.8, ts + GROW + 0.5, t)
      if (grow < 0.01) {
        return { hide: true }
      }
      const v = view(b.p1, t)
      const hubLevel = 3 - 1 * (1 - up)
      const hub = step(0.7, h1(b.key + 3.3)) * step(abs(level - hubLevel), 0.5)
      const tw = 0.8 + 0.2 * sin(t * 0.9 + b.key)
      const w = waveOf(b.p1.y, t)
      return {
        at: vec4((v.x * 2) / asp, v.y * 2, 0.5, 1),
        size: clamp((5 - 0.45 * level + 5 * hub) * (0.7 + 0.5 * fogOf(v.z)) * grow + 1, 1, 22),
        a: vec4(grow * fogOf(v.z) * tw * (0.85 + 0.5 * hub + 0.9 * w), 0, 0, 0),
        b: vec4(0, 0, 0, 0),
      }
    },
    spot => {
      const d = length(vec2(spot.coord.x - 0.5, spot.coord.y - 0.5)) * 2
      const dot = (1 - smoothstep(0.35, 1, d)) * spot.a.x
      return vec4(dot, dot, dot, dot)
    },
  )

const canLines = treeLines(CAN, 1, 202)
const rootLines = treeLines(ROOT, 0, 67)
const canNodes = treeNodes(CAN, 1, 202)
const rootNodes = treeNodes(ROOT, 0, 67)

// the trunk is a braid of three strands: two extra strands wind around it
const braid = shapes(
  { count: 2, instances: 16, cover: 1, draw: 'lines', into: dust, blend: 'add' },
  (vertex, e) => {
    const t = max(time - DELAY, 0)
    const asp = size.x / size.y
    const k = floor(e / 8) + 1
    const i = mod(e, 8)
    const u = (i + vertex) / 8
    const ts = T0 + 1.2
    const prog = smoothstep(ts, ts + GROW, t)
    if (prog < 0.002 || u > prog) {
      return { hide: true }
    }
    const ang = (k * TAU) / 3 + u * 5.5
    const r = 0.0097 * (1 - u) + 0.002
    const pos = vec3(r * cos(ang), BASEY + u * CAN.l0, r * sin(ang))
    const v = view(pos, t)
    return {
      at: vec4((v.x * 2) / asp, v.y * 2, 0.5, 1),
      size: 1.1,
      a: vec4(fogOf(v.z) * (0.45 + 0.7 * waveOf(pos.y, t)), 0, 0, 0),
      b: vec4(0, 0, 0, 0),
    }
  },
  spot => vec4(spot.a.x, spot.a.x, spot.a.x, spot.a.x),
)

// leaves: two small lights near each canopy tip, joined to it by a faint line
const leafAt = (tip: number, k: number) => {
  const b = branch(CAN, 5, tip)
  const hh = h1(tip * 5.7 + k * 31.1)
  const a = h1(tip * 3.3 + k * 17.7) * TAU
  const cb = h1(tip * 8.1 + k * 4.4) * 2 - 1
  const sb = sqrt(max(1 - cb * cb, 0))
  const r = 0.014 + 0.019 * hh
  const pos = vec3(b.p1 + vec3(sb * cos(a) * r, cb * r * 0.8 + 0.008, sb * sin(a) * r))
  return { tip: b.p1, pos: pos, key: b.key }
}

const leafLines = shapes(
  { count: 2, instances: 216, cover: 1, draw: 'lines', into: dust, blend: 'add' },
  (vertex, i) => {
    const t = max(time - DELAY, 0)
    const asp = size.x / size.y
    const l = leafAt(floor(i / 2), mod(i, 2))
    const ts = startOf(1, 5, l.key) + GROW + 0.4
    const prog = smoothstep(ts, ts + 0.8, t)
    if (prog < 0.002) {
      return { hide: true }
    }
    const pos = vec3(mix(l.tip, l.pos, vertex * prog))
    const v = view(pos, t)
    return {
      at: vec4((v.x * 2) / asp, v.y * 2, 0.5, 1),
      size: 1,
      a: vec4(fogOf(v.z) * 0.32, 0, 0, 0),
      b: vec4(0, 0, 0, 0),
    }
  },
  spot => vec4(spot.a.x, spot.a.x, spot.a.x, spot.a.x),
)

const leafNodes = shapes(
  { count: 1, instances: 216, cover: 1, draw: 'points', into: dust, blend: 'add' },
  (_vertex, i) => {
    const t = max(time - DELAY, 0)
    const asp = size.x / size.y
    const l = leafAt(floor(i / 2), mod(i, 2))
    const ts = startOf(1, 5, l.key) + GROW + 0.9
    const grow = smoothstep(ts, ts + 0.7, t)
    if (grow < 0.01) {
      return { hide: true }
    }
    const v = view(l.pos, t)
    const tw = 0.7 + 0.3 * sin(t * 1.1 + i)
    return {
      at: vec4((v.x * 2) / asp, v.y * 2, 0.5, 1),
      size: clamp((1.8 + 1.2 * h1(i * 2.2)) * grow, 1, 6),
      a: vec4(grow * fogOf(v.z) * tw * 0.8, 0, 0, 0),
      b: vec4(0, 0, 0, 0),
    }
  },
  spot => {
    const d = length(vec2(spot.coord.x - 0.5, spot.coord.y - 0.5)) * 2
    const dot = (1 - smoothstep(0.3, 1, d)) * spot.a.x
    return vec4(dot, dot, dot, dot)
  },
)

// the hologram base: four rings at ground level that swell with a heartbeat
const baseRings = shapes(
  { count: 2, instances: 192, cover: 1, draw: 'lines', into: dust, blend: 'add' },
  (vertex, e) => {
    const t = max(time - DELAY, 0)
    const asp = size.x / size.y
    const ring = floor(e / 48)
    const j = mod(e, 48)
    const ts = T0 + 1.0 + ring * 0.25
    const on = smoothstep(ts, ts + 1.2, t)
    if (on < 0.01) {
      return { hide: true }
    }
    const beat = beatOf(t)
    const radius = (0.11 + ring * 0.07 + 0.0 * ring) * (1 + 0.05 * beat)
    const a = ((j + vertex) / 48) * TAU
    const pos = vec3(cos(a) * radius, BASEY, sin(a) * radius)
    const v = view(pos, t)
    return {
      at: vec4((v.x * 2) / asp, v.y * 2, 0.5, 1),
      size: 1.2,
      a: vec4(on * fogOf(v.z) * (0.26 + 0.34 * beat), 0, 0, 0),
      b: vec4(0, 0, 0, 0),
    }
  },
  spot => vec4(spot.a.x, spot.a.x, spot.a.x, spot.a.x),
)

// a soft glow at the base, beating with the rings
const baseGlow = shapes(
  { count: 1, instances: 1, cover: 1, draw: 'points', into: dust, blend: 'add' },
  () => {
    const t = max(time - DELAY, 0)
    const asp = size.x / size.y
    const on = smoothstep(T0 + 1.0, T0 + 2.5, t)
    if (on < 0.01) {
      return { hide: true }
    }
    const v = view(vec3(0, BASEY, 0), t)
    return {
      at: vec4((v.x * 2) / asp, v.y * 2, 0.5, 1),
      size: 150 + 40 * beatOf(t),
      a: vec4(on * (0.13 + 0.12 * beatOf(t)), 0, 0, 0),
      b: vec4(0, 0, 0, 0),
    }
  },
  spot => {
    const d = length(vec2(spot.coord.x - 0.5, spot.coord.y - 0.5)) * 2
    const g = (1 - smoothstep(0, 1, d)) * spot.a.x
    return vec4(g, g, g, g)
  },
)

// a thin orbit ring around the canopy, with two lights travelling round it
const orbit = shapes(
  { count: 2, instances: 72, cover: 1, draw: 'lines', into: dust, blend: 'add' },
  (vertex, j) => {
    const t = max(time - DELAY, 0)
    const asp = size.x / size.y
    const on = smoothstep(T0 + 6, T0 + 8, t)
    if (on < 0.01) {
      return { hide: true }
    }
    const a = ((j + vertex) / 72) * TAU
    const pos = vec3(cos(a) * 0.43, 0.14 + sin(a) * 0.047, sin(a) * 0.43)
    const v = view(pos, t)
    return {
      at: vec4((v.x * 2) / asp, v.y * 2, 0.5, 1),
      size: 1,
      a: vec4(on * fogOf(v.z) * 0.2, 0, 0, 0),
      b: vec4(0, 0, 0, 0),
    }
  },
  spot => vec4(spot.a.x, spot.a.x, spot.a.x, spot.a.x),
)

const orbitLights = shapes(
  { count: 1, instances: 2, cover: 1, draw: 'points', into: dust, blend: 'add' },
  (_vertex, k) => {
    const t = max(time - DELAY, 0)
    const asp = size.x / size.y
    const on = smoothstep(T0 + 6, T0 + 8, t)
    if (on < 0.01) {
      return { hide: true }
    }
    const a = TAU * (t / 8 + k * 0.5)
    const v = view(vec3(cos(a) * 0.43, 0.14 + sin(a) * 0.047, sin(a) * 0.43), t)
    return {
      at: vec4((v.x * 2) / asp, v.y * 2, 0.5, 1),
      size: 16,
      a: vec4(on * fogOf(v.z) * 0.9, 0, 0, 0),
      b: vec4(0, 0, 0, 0),
    }
  },
  spot => {
    const d = length(vec2(spot.coord.x - 0.5, spot.coord.y - 0.5)) * 2
    const g = (1 - smoothstep(0, 1, d)) * spot.a.x
    return vec4(g, g, g, g)
  },
)

// small square pixels drifting up from the roots to the canopy
const rising = shapes(
  { count: 1, instances: 60, cover: 1, draw: 'points', into: dust, blend: 'add' },
  (_vertex, i) => {
    const t = max(time - DELAY, 0)
    const asp = size.x / size.y
    const on = smoothstep(T0 + 4, T0 + 7, t)
    if (on < 0.01) {
      return { hide: true }
    }
    const k = i * 5.77
    const q = fract((t / 16) * 2 * (0.4 + 0.6 * h1(k + 1)) + h1(k + 2))
    const ang = h1(k + 3) * TAU + t * 0.35 * (0.4 + 0.6 * h1(k + 4))
    const rad = (0.014 + 0.2 * h1(k + 5)) * (0.5 + 0.5 * q)
    const pos = vec3(cos(ang) * rad, BASEY - 0.13 + q * 0.84, sin(ang) * rad)
    const v = view(pos, t)
    return {
      at: vec4((v.x * 2) / asp, v.y * 2, 0.5, 1),
      size: 2.4 + 1.8 * h1(k + 6),
      a: vec4(on * sin(q * 3.1416) * fogOf(v.z) * 0.8, 0, 0, 0),
      b: vec4(0, 0, 0, 0),
    }
  },
  spot => vec4(spot.a.x, spot.a.x, spot.a.x, spot.a.x),
)

// sparks: now and then a branch tip flashes with a small expanding ring
const sparks = shapes(
  { count: 1, instances: 16, cover: 1, draw: 'points', into: dust, blend: 'add' },
  (_vertex, i) => {
    const t = max(time - DELAY, 0)
    const asp = size.x / size.y
    const on = smoothstep(T0 + 9, T0 + 11, t)
    const ph = fract(t / 4 + h1(i * 6.1))
    if (on < 0.01 || ph > 0.16) {
      return { hide: true }
    }
    const q = ph / 0.16
    const b = branch(CAN, 5, floor(h1(i * 9.1) * 108))
    const v = view(b.p1, t)
    return {
      at: vec4((v.x * 2) / asp, v.y * 2, 0.5, 1),
      size: 8 + q * 30,
      a: vec4(on * (1 - q) * fogOf(v.z), 0, 0, 0),
      b: vec4(0, 0, 0, 0),
    }
  },
  spot => {
    const d = length(vec2(spot.coord.x - 0.5, spot.coord.y - 0.5)) * 2
    const ring = exp(((d - 0.8) / 0.12) * ((d - 0.8) / 0.12) * -1) * 0.8 + (1 - smoothstep(0, 0.4, d)) * 0.6
    const g = ring * spot.a.x
    return vec4(g, g, g, g)
  },
)

const sky = picture(p => {
  const asp = size.x / size.y
  const q = vec2((p.uv.x - 0.5) * asp, p.uv.y - 0.5)
  const t = max(time - DELAY, 0)
  const te = max(t - T0, 0)
  const live = step(T0, t)

  // the glow while the sphere hangs, then the flash and one ring
  const rr = length(q)
  const build = smoothstep(5.5, 9.5, t) * (1 - live)
  const glow = vec3(vec3(1, 1, 1) * (exp(rr * -8) * build * 0.5))
  const flash = exp(te * -4) * live * exp(rr * rr * -9) * 1.1
  const ringR = 0.9 * (1 - exp(te * -0.9))
  const ring = exp(pow((rr - ringR) / 0.014, 2) * -1) * exp(te * -0.7) * live * 0.45
  const bang = vec3(vec3(1, 1, 1) * (flash + ring))

  // a very faint cool haze behind the network
  const haze = 0
  const mist = vec3(haze * 0.9, haze, haze * 1.08)

  // the pixels and the network, from the shape passes
  const specks = dust.sample(p.uv)
  const pix = vec3(specks.x, specks.y, specks.z)

  const lit = vec3(glow + bang + mist + pix)

  const vig = 1 - 0.5 * smoothstep(0.45, 1.1, length(q))
  const graded = vec3(lit * vig)
  const mapped = vec3(1 - exp(graded.x * -1.4), 1 - exp(graded.y * -1.4), 1 - exp(graded.z * -1.4))
  const safe = vec3(clamp(mapped, 0, 1))

  return vec4(safe.x, safe.y, safe.z, 1)
})

export default shader({ fps: 30, passes: [dust, pixels, canLines, rootLines, braid, leafLines, baseRings, orbit, canNodes, rootNodes, leafNodes, baseGlow, orbitLights, rising, sparks, sky] })
