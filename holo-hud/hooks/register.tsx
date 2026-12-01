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

// Fallback picture, shown where the shader cannot play: a still black and white network.
let seed = 23
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

const NX = 9
const NY = 5
const grid = Array.from({ length: NX * NY }, (_, n) => {
  const ix = n % NX
  const iy = Math.floor(n / NX)
  return { x: 800 + (ix - 4) * 150 + (rand() - 0.5) * 60, y: 450 + (iy - 2) * 135 + (rand() - 0.5) * 50, hub: rand() > 0.82 }
})

const links = grid
  .flatMap((p, n) => {
    const ix = n % NX
    const iy = Math.floor(n / NX)
    const out: string[] = []
    if (ix < NX - 1 && rand() < 0.85) out.push(`<line x1="${p.x.toFixed(0)}" y1="${p.y.toFixed(0)}" x2="${grid[n + 1]!.x.toFixed(0)}" y2="${grid[n + 1]!.y.toFixed(0)}"/>`)
    if (iy < NY - 1 && rand() < 0.85) out.push(`<line x1="${p.x.toFixed(0)}" y1="${p.y.toFixed(0)}" x2="${grid[n + NX]!.x.toFixed(0)}" y2="${grid[n + NX]!.y.toFixed(0)}"/>`)
    if (ix < NX - 1 && iy < NY - 1 && rand() < 0.4) out.push(`<line x1="${p.x.toFixed(0)}" y1="${p.y.toFixed(0)}" x2="${grid[n + NX + 1]!.x.toFixed(0)}" y2="${grid[n + NX + 1]!.y.toFixed(0)}"/>`)
    return out
  })
  .join('')

const dots = grid.map(p => `<circle cx="${p.x.toFixed(0)}" cy="${p.y.toFixed(0)}" r="${p.hub ? 5 : 3}" fill="#ffffff" opacity="${p.hub ? 0.95 : 0.7}"/>`).join('')

const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
<defs>
<radialGradient id="haze" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffffff" stop-opacity="0.06"/><stop offset="1" stop-color="#000000" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="900" fill="#000000"/>
<ellipse cx="800" cy="450" rx="700" ry="380" fill="url(#haze)"/>
<g stroke="#ffffff" stroke-opacity="0.28" stroke-width="1.2">${links}</g>
<g>${dots}</g>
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
        <Svg source={SCENE} alt="A calm black and white network of small points joined by thin lines" />
      </Shader>
    )
  })
}
