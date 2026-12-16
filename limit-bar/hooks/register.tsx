import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionUsage } from 'claude-code'

import type { Limit, Snapshot } from '../types'

const snapshot = atom({ plugin: 'limit-bar', key: 'snapshot' } as const, null)
const isHidden = atom({ plugin: 'limit-bar', key: 'isHidden' } as const, false)
// How many points of the 5h limit the last answered prompt used; null when unknown.
const lastSpend = atom({ plugin: 'limit-bar', key: 'lastSpend' } as const, null)
// 'wide': everything on one row; 'stack': one row per item, longer bars, pace and projection.
const layout = atom({ plugin: 'limit-bar', key: 'layout' } as const, 'wide')

const LABELS: Record<string, string> = { five_hour: '5h', seven_day: 'Week' }

function toSnapshot(u: Pick<SessionUsage, 'context' | 'rateLimits'>): Snapshot {
  return {
    tokens: u.context.tokens,
    window: u.context.window,
    percent: u.context.percent,
    limits: u.rateLimits
      .filter(r => r.kind in LABELS)
      .map((r): Limit => ({ kind: r.kind, percent: r.percentUsed, resetsAt: r.resetsAt })),
  }
}

function k(n: number): string {
  if (n >= 1_000_000) return `${(Math.round(n / 100_000) / 10).toString()}M`
  return `${Math.round(n / 1000)}k`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

function resetText(kind: string, iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return kind === 'five_hour'
    ? `↻ ${pad(d.getHours())}:${pad(d.getMinutes())}`
    : `↻ ${MONTHS[d.getMonth()]} ${d.getDate()}`
}

// Fill in the app's own orange (the colour of the send button), track muted.
const FILL = 'claude'
const TRACK = 'inactive'
const MARK = 'suggestion' // the theme's blue

const CONTEXT_ALERT = 80 // % of the context window used
const LIMIT_ALERT = 90 // % of a plan limit used
const RESET_SOON_MS = 30 * 60 * 1000
const BAR_CELLS = 10
// 35 cells = 5 hours x 7 cells = 7 days x 5 cells, so every tick segment is exactly equal.
const STACK_CELLS: Record<string, { cells: number; ticks: number }> = {
  ctx: { cells: 35, ticks: 0 },
  five_hour: { cells: 35, ticks: 5 }, // a tick per hour
  seven_day: { cells: 35, ticks: 7 }, // a tick per day
}
const WINDOW_MS: Record<string, number> = { five_hour: 5 * 3600_000, seven_day: 7 * 86_400_000 }

// Share of the window's time still left, 0–100: where the "now" mark sits on a bar of what is left.
function timeLeft(kind: string, resetsAt: string | undefined, now: number): number | undefined {
  const span = WINDOW_MS[kind]
  const t = resetsAt ? new Date(resetsAt).getTime() : NaN
  if (!span || !Number.isFinite(t)) return undefined
  return clamp(((t - now) / span) * 100)
}

function clamp(p: number): number {
  return Math.max(0, Math.min(100, p))
}

function limitAlert(used: number, resetsAt: string | undefined, now: number): boolean {
  if (used >= LIMIT_ALERT) return true
  const t = resetsAt ? new Date(resetsAt).getTime() : NaN
  return Number.isFinite(t) && t > now && t - now <= RESET_SOON_MS
}

async function refresh($: EngineInterface): Promise<void> {
  const u = await $.session.usage()
  await update($, snapshot, () => toSnapshot(u))
}

function fiveHourUsed(u: Pick<SessionUsage, 'rateLimits'>): number | undefined {
  return u.rateLimits.find(r => r.kind === 'five_hour')?.percentUsed
}

// Resets already announced (by window and reset time), so each one toasts once.
const announced = new Set<string>()
const RESET_TEXT: Record<string, string> = {
  five_hour: 'The 5h limit has just reset. Full speed ahead.',
  seven_day: 'The weekly limit has just reset.',
}

// Toast when a window's reset time has just passed (within the last 2 minutes).
async function announceResets($: EngineInterface): Promise<void> {
  const s = await read($, snapshot)
  if (!s) return
  const now = await $.clock.now()
  for (const l of s.limits) {
    const t = l.resetsAt ? new Date(l.resetsAt).getTime() : NaN
    const id = `${l.kind}@${l.resetsAt}`
    if (Number.isFinite(t) && now >= t && now - t < 2 * 60_000 && !announced.has(id)) {
      announced.add(id)
      $.ui.toast(RESET_TEXT[l.kind] ?? 'Limit reset.')
    }
  }
}

// Hours:minutes, plus the date for windows longer than a day.
function clock(kind: string, t: number): string {
  const d = new Date(t)
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  return kind === 'five_hour' ? hm : `${MONTHS[d.getMonth()]} ${d.getDate()}, ${hm}`
}

// When the limit runs out at the pace so far, if that is before the reset; else undefined.
function projection(l: Limit, now: number): number | undefined {
  const span = WINDOW_MS[l.kind]
  const reset = l.resetsAt ? new Date(l.resetsAt).getTime() : NaN
  if (!span || !Number.isFinite(reset) || reset <= now) return undefined
  const elapsed = span - (reset - now)
  if (elapsed < span * 0.05 || l.percent < 1) return undefined
  const runsOut = now + ((100 - l.percent) / (l.percent / elapsed))
  return runsOut < reset ? runsOut : undefined
}

// LIMIT_BAR_TERMINAL=hide hides the bar in the terminal (CLI) but keeps it in the desktop app.
async function hiddenHere($: EngineInterface): Promise<boolean> {
  try {
    if ((await $.env.get('LIMIT_BAR_TERMINAL')) !== 'hide') return false
    return (await $.env.get('CLAUDE_CODE_ENTRYPOINT')) !== 'claude-desktop'
  } catch {
    return false
  }
}

function fmtPct(p: number): string {
  return (Math.round(p * 10) / 10).toString()
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    await refresh($)
    await $.command.register({ name: 'bar', description: 'Context and limits bar: wide → stacked → hidden' })
    // Redraw once a minute so "reset within 30 minutes" lights up while idle too.
    $.clock.every(60_000, () => void refresh($).then(() => announceResets($)))
    return result
  })

  // 5h limit before the prompt, compared with after its answer.
  let usedAtSubmit: number | undefined
  on('prompt.submit', async ($, e, next) => {
    usedAtSubmit = fiveHourUsed(await $.session.usage())
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    const after = fiveHourUsed(await $.session.usage())
    const spent = usedAtSubmit !== undefined && after !== undefined && after >= usedAtSubmit ? after - usedAtSubmit : null
    await update($, lastSpend, () => spent)
    return result
  })

  on('session.measure', async ($, e, next) => {
    await update($, snapshot, () => toSnapshot(e))
    return next(e)
  })

  on('command.run', { command: 'bar' }, async $ => {
    // Cycle: wide -> stacked -> hidden -> wide.
    const hiddenNow = await read($, isHidden)
    const mode = await read($, layout)
    let text: string
    if (hiddenNow) {
      await update($, isHidden, () => false)
      await update($, layout, () => 'wide')
      text = 'Limit bar: wide layout.'
    } else if (mode === 'wide') {
      await update($, layout, () => 'stack')
      text = 'Limit bar: stacked layout.'
    } else {
      await update($, isHidden, () => true)
      text = 'Limit bar hidden. /bar brings it back.'
    }
    await refresh($)
    return { text }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const s = await read($, snapshot)
    if (e.props.hasSurvey || s === null || (await read($, isHidden)) || (await hiddenHere($))) return next(e)

    const { Box, Text, Button } = $.ui.resolve(e)

    const now = await $.clock.now()
    const spent = await read($, lastSpend)

    const stacked = (await read($, layout)) === 'stack'

    // A thin bar drawn with line glyphs: orange fill, muted track, blue "now" mark.
    // `zones` (stacked): the stretch between the end of the fill and the mark (spending ahead
    // of pace) is drawn dashed in blue; `ticks` splits the window into hours or days.
    const bar = (key: string, p: number, mark?: number, cells = BAR_CELLS, ticks = 0) => {
      const filled = Math.round((clamp(p) / 100) * cells)
      const at = mark === undefined ? -1 : Math.min(cells - 1, Math.floor((clamp(mark) / 100) * cells))
      const tickAt = new Set<number>()
      for (let k = 1; k < ticks; k++) tickAt.add(Math.round((k * cells) / ticks))
      const runs: { kind: 'fill' | 'track' | 'mark' | 'gap'; text: string }[] = []
      for (let i = 0; i < cells; i++) {
        const kind = i === at ? 'mark' : i < filled ? 'fill' : ticks && i < at ? 'gap' : 'track'
        const isTick = tickAt.has(i)
        const ch = kind === 'mark' ? '┃' : kind === 'gap' ? (isTick ? '┿' : '┄') : isTick ? '┿' : '━'
        const last = runs[runs.length - 1]
        if (last && last.kind === kind) last.text += ch
        else runs.push({ kind, text: ch })
      }
      return (
        <Box key={`bar-${key}`} flexDirection="row" flexShrink={0}>
          {runs.map((r, i) => (
            <Text key={`${key}-${i}`} color={r.kind === 'fill' ? FILL : r.kind === 'track' ? TRACK : MARK}>{r.text}</Text>
          ))}
        </Box>
      )
    }

    // `shown` fills the bar. `tone`: 'alert' paints the figure in the app's orange,
    // 'over' in the theme's blue (less of the limit left than of the window's time: spending ahead of pace).
    type Tone = 'alert' | 'over' | undefined
    // `peek`: a chip laid over the item while the pointer rests on it (no reflow).
    const item = (key: string, label: string, shown: number | undefined, figure: string, tone: Tone, detail: string, mark?: number, peek?: { label: string; value: string }) => (
      <Box key={key} position="relative" flexDirection="row" gap={1} alignItems="center">
        <Text dimColor>{label}</Text>
        {shown === undefined ? null : bar(key, shown, mark)}
        <Text tabular color={tone === 'alert' ? FILL : tone === 'over' ? MARK : undefined} bold={tone === 'alert'}>{figure}</Text>
        {detail ? <Text dimColor tabular>{detail}</Text> : null}
        {peek ? (
          <Box position="absolute" top={0} left={0} right={0} display="none" hover={{ display: 'flex' }}
            flexDirection="row" gap={1} paddingX={1} justifyContent="center">
            <Text>{peek.label}</Text>
            <Text color={FILL} bold tabular>{peek.value}</Text>
          </Box>
        ) : null}
      </Box>
    )

    const ctxDetail = s.tokens === undefined ? `of ${k(s.window)}` : `${k(s.tokens)}/${k(s.window)}`
    const ctxFigure = s.percent === undefined ? '–' : `${Math.round(s.percent)}%`
    const ctxTone: Tone = s.percent !== undefined && s.percent > CONTEXT_ALERT ? 'alert' : undefined

    const buttons = (
      <Box flexShrink={0} flexDirection="row" gap={1}>
        <Button key="layout" label={stacked ? '⇄' : '⇅'} plain dimColor onPress={() => update($, layout, v => (v === 'wide' ? 'stack' : 'wide'))} />
        <Button key="hide" label="✕" plain dimColor onPress={() => update($, isHidden, () => true)} />
      </Box>
    )

    if (stacked) {
      const row = (key: string, label: string, shown: number | undefined, figure: string, tone: Tone,
        detail: string, mark: number | undefined, extra: string, extraTone: Tone) => {
        const cfg = STACK_CELLS[key] ?? STACK_CELLS.ctx
        return (
          <Box key={key} position="relative" flexDirection="row" gap={2} alignItems="center">
            <Box width={9} flexShrink={0}><Text dimColor>{label}</Text></Box>
            {shown === undefined ? null : bar(key, shown, mark, cfg.cells, cfg.ticks)}
            <Box width={12} flexShrink={0}>
              <Text tabular color={tone === 'alert' ? FILL : tone === 'over' ? MARK : undefined} bold={tone === 'alert'}>{figure}</Text>
            </Box>
            <Box width={11} flexShrink={0}><Text dimColor tabular>{detail}</Text></Box>
            {extra ? <Box flexShrink={1}><Text tabular color={extraTone === 'over' ? MARK : undefined} dimColor={extraTone === undefined}>{extra}</Text></Box> : null}
          </Box>
        )
      }
      return (
        <Box flexDirection="row" flexWrap="nowrap" alignItems="flex-start" justifyContent="space-between" gap={2}>
          <Box flexDirection="column" flexShrink={1}>
            {row('ctx', 'Context', s.percent, ctxFigure, ctxTone, ctxDetail, undefined, '', undefined)}
            {s.limits.map(l => {
              const left = clamp(100 - l.percent)
              const mark = timeLeft(l.kind, l.resetsAt, now)
              const tone: Tone = limitAlert(l.percent, l.resetsAt, now) ? 'alert' : mark !== undefined && left < mark ? 'over' : undefined
              const diff = mark === undefined ? undefined : Math.round(left - mark)
              const runsOut = projection(l, now)
              let extra = diff === undefined ? '' : diff >= 0 ? `+${diff}% under pace` : `−${-diff}% over pace`
              if (runsOut !== undefined) extra += ` · runs out ${clock(l.kind, runsOut)}`
              return row(l.kind, LABELS[l.kind] ?? l.kind, left, `${Math.round(left)}% left`,
                tone, resetText(l.kind, l.resetsAt), mark, extra, diff !== undefined && diff < 0 ? 'over' : undefined)
            })}
          </Box>
          {buttons}
        </Box>
      )
    }

    return (
      // The items wrap inside their own Box; the buttons stay pinned top right.
      <Box flexDirection="row" flexWrap="nowrap" alignItems="flex-start" justifyContent="space-between" gap={2}>
        <Box flexDirection="row" flexWrap="wrap" width="100%" flexShrink={1} columnGap={2} alignItems="center">
          {item('ctx', 'Context', s.percent, ctxFigure, ctxTone, ctxDetail)}
          {s.limits.map(l => {
            const left = clamp(100 - l.percent)
            const mark = timeLeft(l.kind, l.resetsAt, now)
            const tone: Tone = limitAlert(l.percent, l.resetsAt, now) ? 'alert' : mark !== undefined && left < mark ? 'over' : undefined
            // Last answer's share of the 5h limit, shown only on hover over the 5h item.
            const peek = l.kind !== 'five_hour' || spent === null ? undefined
              : { label: 'Last answer:', value: spent < 0.05 ? 'less than 0.1%' : `−${fmtPct(spent)}%` }
            return item(l.kind, LABELS[l.kind] ?? l.kind, left, `${Math.round(left)}% left`,
              tone, resetText(l.kind, l.resetsAt), mark, peek)
          })}
        </Box>
        {buttons}
      </Box>
    )
  })
}
