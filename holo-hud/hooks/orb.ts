import {
  atan,
  clamp,
  dot,
  exp,
  floor,
  fract,
  length,
  max,
  mix,
  normalize,
  picture,
  pow,
  shader,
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

// Boot sequence: pure black, a white orb fades in and floats, then you follow it into the distance as a vast field of stars in real star colors rushes past and settles to a slow drift.

const hash = (p: vec2): number => fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453)

// Six depth layers of stars flying out of the center. travel moves them toward you.
const starfield = (q: vec2, travel: number, density: number): vec3 => {
  let acc = vec3(0, 0, 0)

  for (let i = 0; i < 6; i++) {
    const z = fract(i / 6 + travel)
    const cyc = floor(i / 6 + travel)
    const sc = mix(30, 3, z)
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
    // Real star colors: blue-white, white, pale yellow, soft orange.
    const cool = vec3(mix(vec3(0.62, 0.76, 1.0), vec3(1, 1, 1), smoothstep(0, 0.4, hue)))
    const warm = vec3(mix(vec3(1, 1, 1), vec3(1.0, 0.82, 0.55), smoothstep(0.4, 0.8, hue)))
    const tint = vec3(mix(cool, warm, smoothstep(0.35, 0.6, hue)) * mix(1, 0.85, smoothstep(0.85, 1, hue)))
    acc = vec3(acc + tint * (core * mag * present * fade * tw))
  }

  return acc
}

const sky = picture(p => {
  const asp = size.x / size.y
  const q = vec2((p.uv.x - 0.5) * asp, p.uv.y - 0.5)
  const t = time

  // 0-2s black, 2-5s the orb appears, 5-15s you follow it away, 14-18s it becomes one more light.
  const appear = smoothstep(1.5, 4.5, t)
  const away = smoothstep(5, 15, t)
  const fly = smoothstep(5, 14, t)
  const travel = 0.012 * t + 2.4 * fly * fly
  const density = 0.3 + 0.45 * smoothstep(3, 12, t)
  const starGain = smoothstep(4, 9, t)
  const stars = vec3(starfield(q, travel, density) * starGain)

  // The orb: a white lit sphere with soft marbling, a bright rim and a halo.
  const R = mix(0.17, 0.014, away)
  const c = vec2(0, (0.04 + 0.012 * sin(t * 0.9)) * (1 - away))
  const d = vec2(q.x - c.x, q.y - c.y)
  const rr = length(d) / R
  const inside = 1 - smoothstep(0.985, 1, rr)
  const z = sqrt(max(1 - rr * rr, 0))
  const n = vec3(d.x / R, d.y / R, z)
  const L = normalize(vec3(-0.45, 0.55, 0.7))
  const diff = max(dot(n, L), 0)
  const fres = pow(1 - z, 3)
  const lon = atan(n.x, n.z) + t * 0.25
  const bands = 0.5 + 0.5 * sin(n.y * 9 + sin(lon * 3 + t * 0.6) * 1.4 + t * 0.2)
  const albedo = vec3(mix(0.72, 1.0, bands), mix(0.76, 1.0, bands), mix(0.82, 1.0, bands))
  const spec = pow(max(dot(n, normalize(vec3(L + vec3(0, 0, 1)))), 0), 48)
  const body = vec3(albedo * (0.22 + 0.95 * diff) + vec3(1, 1, 1) * (fres * 1.2 + spec * 0.9))
  const hr = max(rr - 1, 0)
  const halo = exp(hr * -4.5) * 0.45 * (1 - inside)
  const lead = 0.003 / (dot(d, d) + 0.0004) * smoothstep(4, 9, t)
  const orbGain = appear * (1 - smoothstep(14, 18, t))
  const orb = vec3(vec3(1, 1, 1) * (body * inside + halo * 0.8 + lead * 0.5))

  const base = vec3(stars)
  const lit = vec3(base * (1 - inside * orbGain) + orb * orbGain)

  const vig = 1 - 0.55 * smoothstep(0.45, 1.1, length(q))
  const graded = vec3(lit * vig)
  const mapped = vec3(1 - exp(graded.x * -1.4), 1 - exp(graded.y * -1.4), 1 - exp(graded.z * -1.4))
  const safe = vec3(clamp(mapped, 0, 1))

  return vec4(safe.x, safe.y, safe.z, 1)
})

export default shader({ fps: 30, passes: [sky] })
