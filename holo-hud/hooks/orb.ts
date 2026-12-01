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
const NX = 9
const NY = 5
const NZ = 4
const NODES = NX * NY * NZ
const LINKS = NODES * 4

const h1 = (n: number): number => fract(sin(n * 12.9898 + 4.1414) * 43758.5453)

// where node n sits: a jittered 3D lattice that sways gently
const nodeAt = (n: number, t: number): vec3 => {
  const ix = mod(n, NX)
  const iy = mod(floor(n / NX), NY)
  const iz = floor(n / (NX * NY))
  const jx = (h1(n * 3.1 + 1) - 0.5) * 0.09
  const jy = (h1(n * 3.1 + 2) - 0.5) * 0.09
  const jz = (h1(n * 3.1 + 3) - 0.5) * 0.12
  const x0 = (ix - (NX - 1) / 2) * 0.19 + jx + 0.012 * sin(t * 0.31 + n)
  const y0 = (iy - (NY - 1) / 2) * 0.19 + jy + 0.012 * cos(t * 0.27 + n * 1.3)
  const z0 = (iz - (NZ - 1) / 2) * 0.2 + jz + 0.015 * sin(t * 0.23 + n * 0.7)
  const a = 0.35 * sin(t * 0.09) + 0.1
  const x1 = x0 * cos(a) + z0 * sin(a)
  const z1 = z0 * cos(a) - x0 * sin(a)
  return vec3(x1, y0, z1)
}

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


// thin lines between neighbouring nodes, with faint pulses of light travelling along them
const lines = shapes(
  { count: 2, instances: LINKS, cover: 1, draw: 'lines', into: dust, blend: 'add' },
  (vertex, e) => {
    const t = max(time - DELAY, 0)
    const asp = size.x / size.y
    const dir = mod(e, 4)
    const n = floor(e / 4)
    const ix = mod(n, NX)
    const iy = mod(floor(n / NX), NY)
    const iz = floor(n / (NX * NY))
    let m = n + 1
    let ok = step(ix, NX - 2)
    if (dir > 0.5) {
      m = n + NX
      ok = step(iy, NY - 2)
    }
    if (dir > 1.5) {
      m = n + NX * NY
      ok = step(iz, NZ - 2)
    }
    if (dir > 2.5) {
      m = n + NX + 1
      ok = step(ix, NX - 2) * step(iy, NY - 2)
    }
    const keep = step(h1(e * 1.7 + 0.3), 0.8)
    const pa = nodeAt(n, t)
    const pb = nodeAt(m, t)
    const mid = length(vec2((pa.x + pb.x) * 0.5, (pa.y + pb.y) * 0.5))
    const startAt = T0 + 4 + mid * 7 + 1.2 * h1(e * 2.9)
    const prog = smoothstep(startAt, startAt + 1.6, t)
    if (ok * keep < 0.5 || prog < 0.002) {
      return { hide: true }
    }
    const reach = mix(pa, pb, mix(0, prog, step(0.5, vertex)))
    const w = clamp(1.8 - reach.z * 0.9, 0.5, 4)
    const depth = clamp(0.55 + reach.z * 1.1, 0.15, 1)
    return {
      at: vec4((reach.x * 2) / asp, reach.y * 2, 0.5 * w, w),
      size: 1.5,
      a: vec4(vertex, depth, h1(e * 5.3), 0.12 + 0.12 * h1(e * 9.1)),
      b: vec4(1, 0, 0, 0),
    }
  },
  spot => {
    const along = spot.a.x
    const phase = fract(time * spot.a.w + spot.a.z)
    const d = abs(along - phase)
    const pulse = exp(d * d * -160)
    const level = spot.a.y * (0.2 + 0.95 * pulse)
    return vec4(level, level, level, level)
  },
)

// the nodes: soft round points, a few larger hubs
const nodesPass = shapes(
  { count: 1, instances: NODES, cover: 1, draw: 'points', into: dust, blend: 'add' },
  (_vertex, n) => {
    const t = max(time - DELAY, 0)
    const asp = size.x / size.y
    const p = nodeAt(n, t)
    const startN = T0 + 0.8 + length(vec2(p.x, p.y)) * 4.5 + 0.5 * h1(n * 4.7)
    const grow = smoothstep(startN, startN + 0.7, t)
    if (grow < 0.01) {
      return { hide: true }
    }
    const w = clamp(1.8 - p.z * 0.9, 0.5, 4)
    const depth = clamp(0.55 + p.z * 1.1, 0.15, 1)
    const hub = step(0.82, h1(n * 2.3 + 0.7))
    const twinkle = 0.75 + 0.25 * sin(t * 0.8 + n * 1.9)
    return {
      at: vec4((p.x * 2) / asp, p.y * 2, 0.5 * w, w),
      size: clamp(((4 + 5 * hub) * depth + 1) * grow, 1, 14),
      a: vec4(grow * depth * twinkle * (0.8 + 0.5 * hub), 0, 0, 0),
      b: vec4(0, 0, 0, 0),
    }
  },
  spot => {
    const d = length(vec2(spot.coord.x - 0.5, spot.coord.y - 0.5)) * 2
    const dot = (1 - smoothstep(0.35, 1, d)) * spot.a.x
    return vec4(dot, dot, dot, dot)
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

export default shader({ fps: 30, passes: [dust, pixels, lines, nodesPass, sky] })
