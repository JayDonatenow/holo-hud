import {
  atan,
  buffer,
  clamp,
  cos,
  dot,
  exp,
  floor,
  fract,
  length,
  log,
  max,
  mix,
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

// Boot sequence, about 28 seconds:
//   0-4s     black; tiny square pixels fade in and float
//   4-9s     the pixels drift together into a turning 3D sphere
//   9-10.4s  the sphere hangs, glowing
//   10.4s    it explodes; a soft flash and one ring
//   10-18s   the pixels thin out as a vast tilted galaxy fades up, with deep star layers rushing past
//   after    a slow, calm drift

const T0 = 10.4
// Seconds of black before the intro begins (0 starts it right away).
const DELAY = 0
const PIXELS = 720

const hash = (p: vec2): number => fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453)
const h1 = (n: number): number => fract(sin(n * 12.9898 + 4.1414) * 43758.5453)

const vnoise = (p: vec2): number => {
  const i = floor(p)
  const f = vec2(fract(p.x), fract(p.y))
  const u = vec2(f.x * f.x * (3 - 2 * f.x), f.y * f.y * (3 - 2 * f.y))
  const a = hash(i)
  const b = hash(vec2(i.x + 1, i.y))
  const c = hash(vec2(i.x, i.y + 1))
  const d = hash(vec2(i.x + 1, i.y + 1))
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y)
}

// Deep layers of stars flying out of the center, in natural star colors.
const starfield = (q: vec2, travel: number, density: number): vec3 => {
  let acc = vec3(0, 0, 0)

  for (let i = 0; i < 5; i++) {
    const z = fract(i / 5 + travel)
    const cyc = floor(i / 5 + travel)
    const sc = mix(32, 3.2, z)
    const g = vec2(q.x * sc + cyc * 7.7 + i * 13.1, q.y * sc + cyc * 3.1 + i * 5.7)
    const id = floor(g)
    const f = vec2(fract(g.x) - 0.5, fract(g.y) - 0.5)
    const o = vec2((hash(id) - 0.5) * 0.7, (hash(vec2(id + 7.3)) - 0.5) * 0.7)
    const dd = length(vec2(f - o))
    const present = step(1 - density, hash(vec2(id + 1.7)))
    const mag = 0.35 + 0.65 * pow(hash(vec2(id + 3.1)), 3)
    const fade = smoothstep(0, 0.15, z) * (1 - smoothstep(0.75, 1, z))
    const tw = 0.75 + 0.25 * sin(time * (1 + 3 * hash(vec2(id + 5.5))) + hash(id) * 40)
    const core = smoothstep(0.09, 0, dd) + 0.0025 / (dd * dd + 0.002)
    const hue = hash(vec2(id + 9.1))
    const cool = vec3(mix(0.62, 1, smoothstep(0, 0.4, hue)), mix(0.76, 1, smoothstep(0, 0.4, hue)), 1)
    const warm = vec3(1, mix(1, 0.8, smoothstep(0.4, 0.85, hue)), mix(1, 0.55, smoothstep(0.4, 0.85, hue)))
    const tint = vec3(mix(cool, warm, smoothstep(0.35, 0.6, hue)))
    acc = vec3(acc + tint * (core * mag * present * fade * tw))
  }

  return acc
}

// A tilted spiral galaxy: bright gold core, blue-white arms, dust lanes, fine star grain.
const galaxy = (q: vec2, t: number, zoom: number): vec3 => {
  const s = vec2(q.x / zoom, q.y / zoom)
  const ca = cos(0.45)
  const sa = sin(0.45)
  const rx = s.x * ca + s.y * sa
  const ry = (s.y * ca - s.x * sa) / 0.42
  const r = length(vec2(rx, ry))
  const th = atan(ry, rx) - t * 0.03
  const wind = 2 * (th - 1.7 * log(r + 0.06))
  const arms = 0.5 + 0.5 * cos(wind)
  const lanes = smoothstep(0.55, 0.98, 0.5 + 0.5 * cos(wind - 0.9))
  const disc = exp(r * -4.2)
  const bulge = exp(r * r * -70) * 1.5 + exp(r * -9) * 0.5
  const dust = vnoise(vec2(rx * 11 + 3, ry * 11)) * 0.6 + vnoise(vec2(rx * 27, ry * 27 + 5)) * 0.4
  const veil = 1 - 0.75 * lanes * dust * smoothstep(0.02, 0.22, r)
  const grain = hash(floor(vec2(rx * 130, ry * 130)))
  const sparkle = smoothstep(0.972, 1, grain) * (0.2 + arms) * disc * 3.2
  const knots = pow(vnoise(vec2(rx * 19 + 8, ry * 19)), 3) * arms * disc * 1.1
  const core = vec3(1.0, 0.82, 0.52)
  const outer = vec3(0.55, 0.72, 1.0)
  const tint = vec3(mix(core, outer, smoothstep(0.03, 0.34, r)))
  const body = vec3(tint * (bulge + disc * arms * 0.7) * veil + vec3(0.9, 0.95, 1) * (sparkle + knots * 0.5))
  const halo = exp(length(vec2(s.x * 0.8, s.y * 1.3)) * -2.4) * 0.07
  return vec3(body + vec3(0.4, 0.55, 0.9) * halo)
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

const sky = picture(p => {
  const asp = size.x / size.y
  const q = vec2((p.uv.x - 0.5) * asp, p.uv.y - 0.5)
  const t = max(time - DELAY, 0)
  const te = max(t - T0, 0)
  const live = step(T0, t)

  // deep stars: faint and still while it builds, rushing out after the burst
  const burst = smoothstep(T0, T0 + 7, t)
  const travel = 0.01 * t + 1.8 * burst * burst
  const density = 0.3 + 0.45 * smoothstep(T0, T0 + 8, t)
  const starGain = 0.08 * smoothstep(1.5, 5, t) + 0.92 * smoothstep(T0, T0 + 8, t)
  const stars = vec3(starfield(q, travel, density) * starGain)

  // the galaxy fades up from a small, distant shape and settles
  const gGain = smoothstep(T0 + 0.6, T0 + 8, t)
  const zoom = mix(0.16, 1, smoothstep(T0, T0 + 10, t)) * (1 + 0.002 * t)
  const gal = vec3(galaxy(q, t, zoom) * gGain * 1.15)

  // the glow while the sphere hangs, then the flash and one ring
  const rr = length(q)
  const build = smoothstep(5.5, 9.5, t) * (1 - live)
  const glow = vec3(vec3(0.95, 0.9, 0.8) * (exp(rr * -8) * build * 0.55))
  const flash = exp(te * -4) * live * exp(rr * rr * -9) * 1.1
  const ringR = 0.9 * (1 - exp(te * -0.9))
  const ring = exp(pow((rr - ringR) / 0.014, 2) * -1) * exp(te * -0.7) * live * 0.45
  const bang = vec3(vec3(1, 0.92, 0.8) * (flash + ring))

  // the pixels, from the shape pass
  const specks = dust.sample(p.uv)
  const pix = vec3(specks.x, specks.y, specks.z)

  const lit = vec3(stars + gal + glow + bang + pix)

  const vig = 1 - 0.55 * smoothstep(0.45, 1.1, length(q))
  const graded = vec3(lit * vig)
  const mapped = vec3(1 - exp(graded.x * -1.4), 1 - exp(graded.y * -1.4), 1 - exp(graded.z * -1.4))
  const safe = vec3(clamp(mapped, 0, 1))

  return vec4(safe.x, safe.y, safe.z, 1)
})

export default shader({ fps: 30, passes: [dust, pixels, sky] })
