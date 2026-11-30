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

// Fallback picture, shown where the shader cannot play: a still orb in a field of stars.
let seed = 23
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

const PALETTE = ['#FFFFFF', '#FFFFFF', '#A8C4FF', '#FFFFFF', '#FFE2A8', '#C9DBFF', '#FFFFFF', '#FFC48A']

const dots = Array.from({ length: 140 }, (_, i) => {
  const depth = rand()
  return `<circle cx="${Math.round(rand() * 1600)}" cy="${Math.round(rand() * 900)}" r="${(0.5 + depth * 1.6).toFixed(1)}" fill="${PALETTE[i % PALETTE.length]}" opacity="${(0.3 + depth * 0.65).toFixed(2)}"/>`
}).join('')

const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
<defs>
<radialGradient id="orb" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.5" stop-color="#E4E9F2"/><stop offset="1" stop-color="#6E7686"/></radialGradient>
<radialGradient id="halo" cx="50%" cy="50%" r="50%"><stop offset="0.4" stop-color="#FFFFFF" stop-opacity="0.28"/><stop offset="1" stop-color="#000000" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="900" fill="#000000"/>
<g>${dots}</g>
<circle cx="800" cy="390" r="300" fill="url(#halo)"/>
<circle cx="800" cy="390" r="130" fill="url(#orb)"/>
</svg>`

// Messages: soft glowing panels that fade out sideways, no hard boxes. Gold headings and tool rows, ice-blue for you, white for Claude.
const glow = { radius: 0, borderWidth: 0, paddingX: 14, paddingY: 8 } as const

const LOOK: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: 'holo-grid', glass: { blur: 6, tint: '#000000', opacity: 0.25 } },
  style: {
    Text: { fontFamily: ['sans'], fontSize: 15, lineHeight: 24, letterSpacing: 0.15 },
    Heading: { color: '#FFD58A', fontWeight: 'semibold', letterSpacing: 0.5 },
    UserMessage: {
      ...glow,
      color: '#BFD4FF',
      backgroundColor: '#050A1ACC',
      fill: { gradient: { angle: 90, stops: [{ at: 0, color: '#1F4FD870' }, { at: 0.55, color: '#1F4FD81C' }, { at: 1, color: '#1F4FD800' }] } },
      shadow: { x: 0, y: 0, blur: 22, color: '#5B8CFF3A' },
    },
    AssistantMessage: {
      ...glow,
      color: '#F2F6FF',
      backgroundColor: '#000000B3',
      fill: { gradient: { angle: 90, stops: [{ at: 0, color: '#FFB34732' }, { at: 0.35, color: '#5B8CFF18' }, { at: 1, color: '#5B8CFF00' }] } },
      shadow: { x: 0, y: 0, blur: 18, color: '#FFB34720' },
    },
    ToolUse: { color: '#FFB347', fontFamily: ['mono'], backgroundColor: '#000000B3', radius: 0, borderWidth: 0 },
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
        <Svg source={SCENE} alt="A white orb floating in the dark, leading to a field of a field of stars" />
      </Shader>
    )
  })
}
