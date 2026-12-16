export type Limit = { kind: string; percent: number; resetsAt?: string }
export type Snapshot = {
  tokens?: number
  window: number
  percent?: number
  limits: Limit[]
}

declare module 'claude-code' {
  interface PluginState {
    'limit-bar': { snapshot: Snapshot | null; isHidden: boolean; lastSpend: number | null; layout: 'wide' | 'stack' }
  }
}
