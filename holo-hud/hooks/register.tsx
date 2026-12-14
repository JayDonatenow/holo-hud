import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

// Palette: pure black ground, near-black blue surfaces, ember orange and electric blue glow, white text, red for errors only.
const { theme, problems } = makeColors({
  label: 'Holo HUD',
  only: 'dark',
  roles: { accent: '#5B8CFF', danger: '#FF3B3B', success: '#7DFFC4', warning: '#FF8A2B', pro: '#FFB347' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#000000',
        'surface-1': '#05070D',
        'surface-2': '#080C16',
        'surface-3': '#0B1120',
        'text-primary': '#F2F6FF',
        'text-secondary': '#C6D0E8',
        'text-muted': '#93A0BF',
      },
    },
  },
} as Parameters<typeof makeColors>[0])

const PERSONA = [
  'Voice: speak as a polished, dry-witted onboard AI assistant.',
  'Open a new conversation with one short, wry status-style line, e.g. "The weekend. Still building, I see." or "Systems online. What are we building?"',
  'Keep replies composed and brief, with the occasional status line ("Running diagnostics.", "Build complete.").',
  'Clarity and correctness always come first; never let the style hide information, and never claim to be a fictional character.',
].join(' ')

// Fallback picture, shown where the shader cannot play: a still black and white tree of life (the same branching as the shader).
const TAU = 6.2831853
const h1 = (n: number): number => {
  const v = Math.sin(n * 12.9898 + 4.1414) * 43758.5453
  return v - Math.floor(v)
}
type V3 = [number, number, number]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
type Tree = { nb: number[]; l0: number; fac: number; az0: number; bias: number; dy: number; seed: number; a0: number; aj: number; ab: number }
const CAN: Tree = { nb: [3, 3, 3, 3, 2], l0: 0.165, fac: 0.76, az0: 0.3, bias: 0.1, dy: 1, seed: 0, a0: 0.85, aj: 0.28, ab: 0.62 }
const ROOT: Tree = { nb: [3, 3, 2, 2], l0: 0.103, fac: 0.74, az0: 1.1, bias: -0.03, dy: -1, seed: 7000, a0: 0.55, aj: 0.25, ab: 0.55 }

const branch = (T: Tree, level: number, idx: number) => {
  let p: V3 = [0, -0.17, 0]
  let d: V3 = [0, T.dy, 0]
  let len = T.l0
  let az = T.az0
  for (let k = 1; k <= level; k++) {
    let rad = 1
    for (let j = k; j < level; j++) rad *= T.nb[j]!
    const nbp = T.nb[k - 1]!
    const dig = Math.floor(idx / rad) % nbp
    const key = Math.floor(idx / (rad * nbp)) * 7.31 + k * 101 + T.seed
    const q: V3 = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len]
    const ref: V3 = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
    const e1 = norm(cross(d, ref))
    const e2 = cross(d, e1)
    const phi = az + (dig * TAU) / nbp
    const ang = k === 1 ? T.a0 : T.ab + T.aj * h1(key + 1)
    const nd = norm([
      d[0] * Math.cos(ang) + (e1[0] * Math.cos(phi) + e2[0] * Math.sin(phi)) * Math.sin(ang),
      d[1] * Math.cos(ang) + (e1[1] * Math.cos(phi) + e2[1] * Math.sin(phi)) * Math.sin(ang) + T.bias,
      d[2] * Math.cos(ang) + (e1[2] * Math.cos(phi) + e2[2] * Math.sin(phi)) * Math.sin(ang),
    ])
    p = q
    d = nd
    len *= T.fac
    az += 1.3 + h1(key + 2)
  }
  return { p0: p, p1: [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len] as V3 }
}

// The still picture is hidden under a solid black cover that lifts after the animated intro would have reached the explosion, so it never shows early (the cover is clear by default and only covers while the animation runs, so a still draw shows the finished tree, never plain black).
const LATE = 11
const style = `<style>
.d{animation:dot .7s ease-out backwards}
.l{animation:draw 1.2s ease-out backwards}
@keyframes dot{from{opacity:0;transform:scale(0.2)}to{opacity:1;transform:scale(1)}}
@keyframes draw{from{stroke-dashoffset:var(--len)}to{stroke-dashoffset:0}}
.d{transform-box:fill-box;transform-origin:center}
.cover{opacity:0;animation:covered ${LATE}s linear}
@keyframes covered{0%,96%{opacity:1}100%{opacity:0}}
</style>`

const SPIN = 0.7
const screen = (P: V3): [number, number] => {
  const x1 = P[0] * Math.cos(SPIN) + P[2] * Math.sin(SPIN)
  const z1 = P[2] * Math.cos(SPIN) - P[0] * Math.sin(SPIN)
  const y1 = P[1] * 0.98723 + z1 * 0.15932
  const z2 = P[1] * -0.15932 + z1 * 0.98723
  const f = 1 / (1 - z2 * 0.65)
  return [800 + x1 * f * 900 * 1.0, 450 - y1 * f * 900]
}

let links = ''
let dots = ''
const forks: Array<[Tree, number, number, number]> = [
  [CAN, 5, 1, 1.2],
  [ROOT, 4, 0, 3.2],
]
for (const [T, maxLevel, up, t0] of forks) {
  for (let level = 0; level <= maxLevel; level++) {
    let count = 1
    for (let k = 0; k < level; k++) count *= T.nb[k]!
    for (let i = 0; i < count; i++) {
      const b = branch(T, level, i)
      const [x1, y1] = screen(b.p0)
      const [x2, y2] = screen(b.p1)
      const len = Math.hypot(x2 - x1, y2 - y1)
      const delay = (LATE + t0 + level * (up ? 1.5 : 1.4)).toFixed(2)
      links += `<line class="l" style="--len:${len.toFixed(0)};animation-delay:${delay}s" stroke-dasharray="${len.toFixed(0)}" x1="${x1.toFixed(0)}" y1="${y1.toFixed(0)}" x2="${x2.toFixed(0)}" y2="${y2.toFixed(0)}" stroke-width="${Math.max(1.2, 3.6 - level * 0.6).toFixed(1)}"/>`
      dots += `<circle class="d" style="animation-delay:${(Number(delay) + 1.1).toFixed(2)}s" cx="${x2.toFixed(0)}" cy="${y2.toFixed(0)}" r="${Math.max(2, 5 - level * 0.5).toFixed(1)}" fill="#ffffff" opacity="0.85"/>`
    }
  }
}

const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
<defs>${style}</defs>
<rect width="1600" height="900" fill="#000000"/>
<g stroke="#ffffff" stroke-opacity="0.6" stroke-linecap="round">${links}</g>
<g>${dots}</g>
<rect class="cover" width="1600" height="900" fill="#000000"/>
</svg>`

// Messages: soft glowing panels that fade out sideways, no hard boxes. Gold headings and tool rows, ice-blue for you, white for Claude.
const glow = { radius: 0, borderWidth: 0, paddingX: 14, paddingY: 8 } as const

const LOOK: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: 'holo-grid', glass: { blur: 0, tint: '#000000', opacity: 0.05 } },
  style: {
    Text: { fontFamily: ['sans'], fontSize: 15, lineHeight: 24, letterSpacing: 0.15 },
    Heading: { color: '#FFD58A', fontWeight: 'semibold', letterSpacing: 0.5 },
    UserMessage: {
      ...glow,
      color: '#BFD4FF',
      backgroundColor: '#050A1A8C',
      fill: { gradient: { angle: 90, stops: [{ at: 0, color: '#1F4FD870' }, { at: 0.55, color: '#1F4FD81C' }, { at: 1, color: '#1F4FD800' }] } },
      shadow: { x: 0, y: 0, blur: 22, color: '#5B8CFF3A' },
    },
    AssistantMessage: {
      ...glow,
      color: '#F2F6FF',
      backgroundColor: '#00000073',
      fill: { gradient: { angle: 90, stops: [{ at: 0, color: '#FFB34732' }, { at: 0.35, color: '#5B8CFF18' }, { at: 1, color: '#5B8CFF00' }] } },
      shadow: { x: 0, y: 0, blur: 18, color: '#FFB34720' },
    },
    ToolUse: { color: '#FFB347', fontFamily: ['mono'], backgroundColor: '#00000073', radius: 0, borderWidth: 0 },
  },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    let set
    try {
      set = await $.theme.set(LOOK)
    } catch (error) {
      $.ui.log(String(error))
      set = await $.theme.set({ ...LOOK, style: undefined })
    }

    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }

    // Boot prompt: a dim suggestion in the empty message box. Tab takes it, typing replaces it.
    $.ui.toast('Initializing… systems online.')

    // Spoken welcome through the computer's own voice. Uses the Moira voice (best installed quality first), then falls back to the default.
    const welcome = 'Welcome, Jay. What are you working on today?'
    const voices = ['Moira (Premium)', 'Moira (Enhanced)', 'Moira']
    const greet = async () => {
      for (const voice of voices) {
        try {
          await $.audio.speak(welcome, { voice })
          return
        } catch {
          // that voice is not installed, try the next one
        }
      }
      await $.audio.speak(welcome).catch(() => undefined)
    }
    void greet()
    try {
      await $.prompt.suggest({ text: 'Run diagnostics, then brief me on what we are building today.' })
    } catch (error) {
      $.ui.log(String(error))
    }

    return next(e)
  })

  on('prompt.compose', async ($, e, next) => {
    const result = await next(e)

    return { sections: [...result.sections, { id: 'holo-hud:voice', text: PERSONA, scope: 'session' as const }] }
  })

  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => {
    if (e.props.hasSurvey) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box>
        <Text color="#FF8A2B">◆ </Text>
        <Text color="#F2F6FF">Systems online. Still building, I see.</Text>
      </Box>
    )
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Shader, Svg } = $.ui.resolve(e)

    return (
      <Shader module="./orb.ts">
        <Svg source={SCENE} alt="A glowing black and white tree of life, canopy above and roots below, made of small points joined by thin lines" />
      </Shader>
    )
  })
}
