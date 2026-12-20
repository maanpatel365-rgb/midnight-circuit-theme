import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs, ThemeMessageRule } from 'claude-code'

import type { Lap, Phase } from '../types'
import { makeColors } from './make-colors.js'
import { scene } from './scene'

const RED = '#E10600'
const AMBER = '#E8BB78'
const CARD = '#141826'

const lap = atom({ plugin: 'midnight-circuit', key: 'lap' } as const, null)
const phase = atom({ plugin: 'midnight-circuit', key: 'phase' } as const, 'idle')

// Dark-only: the idea is a circuit at midnight.
const { theme, problems } = makeColors({
  label: 'Midnight Circuit',
  only: 'dark',
  roles: { accent: RED, danger: '#FF5A4F', success: '#00D26A', warning: '#FFD700', pro: '#9D8CFF' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#15151E',
        'surface-1': '#191B26',
        'surface-2': '#1E212D',
        'surface-3': '#232633',
        'text-primary': '#F5F5F7',
        'text-secondary': '#B5B8C4',
        'text-muted': '#A2A6B4',
      },
    },
  },
})

// A solid card over the scene, with a slim team-colour stripe on its left edge.
const car = (stripe: NonNullable<ThemeMessageRule['color']>): ThemeMessageRule => ({
  color: '#F5F5F7',
  backgroundColor: CARD,
  paddingLeft: 16,
  paddingRight: 14,
  paddingY: 10,
  shadow: { y: 4, blur: 14, color: '#0008' },
  fill: {
    vector: {
      viewBox: 32,
      slice: [4, 4, 4, 8],
      paths: [
        { d: 'M0 0H32V32H0Z', color: CARD },
        { d: 'M0 0H3V32H0Z', color: stripe },
      ],
    },
  },
})

const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'midnight-circuit' },
  style: {
    Heading: { fontWeight: 'bold', italic: true, letterSpacing: 1 },
    UserMessage: car(RED),
    AssistantMessage: car(AMBER),
    ToolUse: { fontFamily: ['mono'], color: '#B5B8C4', backgroundColor: '#141826', radius: 2, paddingX: 8 },
  },
}

const lapTime = (ms: number) => {
  const m = Math.floor(ms / 60000)
  const s = ((ms % 60000) / 1000).toFixed(3).padStart(6, '0')

  return `${m}:${s}`
}

// Mirror of the phase, so keystrokes only write state on a real change.
let current: Phase = 'idle'

async function go($: EngineInterface, next: Phase) {
  if (current !== next) {
    current = next
    await update($, phase, () => next)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    current = await read($, phase)
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.log(unpainted)
    }
    try {
      const set = await $.theme.set(LOOK)

      if (!set.isDrawn) {
        $.ui.log(set.reason)
      }
    } catch (error) {
      // Older builds refuse `style`: keep the colours and scene.
      $.ui.log(String(error))
      await $.theme.set({ colors: theme, backdrop: LOOK.backdrop })
    }

    return next(e)
  })

  on('prompt.change', async ($, e, next) => {
    const hasText = e.text.trim() !== ''

    if (hasText && (current === 'idle' || current === 'done')) {
      await go($, 'typing')
    } else if (!hasText && current === 'typing') {
      await go($, 'idle')
    }

    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      await go($, 'processing')
    }

    return next(e)
  })

  // The first piece of the reply moves processing to streaming; later steps
  // of the same turn change nothing, so the car never restarts mid-reply.
  on('turn.step', async function* ($, e, next) {
    const stream = next(e)

    while (true) {
      const piece = await stream.next()

      if (piece.done) {
        return piece.value
      }
      if (e.agentId === undefined && current === 'processing') {
        await go($, 'streaming').catch(() => undefined)
      }
      yield piece.value
    }
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      const flag = e.reason === 'answer' ? 'chequered' : e.reason === 'aborted' ? 'yellow' : 'red'
      await update($, lap, prev => ({ n: (prev?.n ?? 0) + 1, ms: e.durationMs, flag }) satisfies Lap)
      await go($, 'done')
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    return (
      <Svg
        source={scene(await read($, phase), await $.clock.now())}
        alt="A floodlit street circuit at midnight, seen from the grandstand, with the city skyline beyond"
      />
    )
  })

  // The pit-lane board above the message box: lap count, last lap time, flag.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const last = await read($, lap)
    const now = await read($, phase)
    const { Box, Text } = $.ui.resolve(e)

    const flag = now === 'processing' || now === 'streaming'
      ? <Text color="success">● GREEN · ON TRACK</Text>
      : last === null
        ? <Text dimColor>● LIGHTS OUT</Text>
        : last.flag === 'chequered'
          ? <Text bold>🏁 CHEQUERED</Text>
          : last.flag === 'yellow'
            ? <Text color="warning">⚑ YELLOW · STOPPED</Text>
            : <Text color="error">🚩 RED FLAG</Text>

    return (
      <Box gap="sm">
        <Text bold italic>PIT LANE</Text>
        <Box mono>
          <Text dimColor>
            {last === null ? 'LAP 0 · -:--.---' : `LAP ${last.n} · ${lapTime(last.ms)}`}
          </Text>
        </Box>
        {flag}
      </Box>
    )
  })
}
