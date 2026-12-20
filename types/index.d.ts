export type Flag = 'green' | 'chequered' | 'red' | 'yellow'
export type Lap = { n: number; ms: number; flag: Flag }
export type Phase = 'idle' | 'typing' | 'processing' | 'streaming' | 'done'

declare module 'claude-code' {
  interface PluginState {
    'midnight-circuit': { lap: Lap | null; phase: Phase }
  }
}
