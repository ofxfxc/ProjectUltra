/** @file 规则和默认选招复用同一段序列编辑器。行上的编号是演奏位置，菜单中的数字是谱面编号。 */
import { playlistOrders } from '../../engine/index.ts'
import {
  maxSteps,
  maxSeed,
  seriesTrack,
  type Fallback,
  type Series,
  type Step,
} from '../project/series.ts'
import { el, input, button, select, hint, options, setText } from './dom.ts'
import { numeric } from './numeric.ts'
import type { Session } from './state.ts'

/** @brief 第一次启用以原有选择为起点，不在已有草稿里自动插入新波次。 */
export function asSeries(before: Fallback, count: number): Series {
  if (typeof before === 'object') return before
  return {
    order: 'loop',
    steps: before === 'cycle' ? Array.from({ length: count }, (_, i) => i) : [before],
  }
}

type Edit = (fn: (series: Series) => void, group?: string) => void

function stepRow(s: Session, root: HTMLElement, id: string, i: number, change: Edit) {
  const row = document.createElement('div')
  row.className = 'order-line'
  const part = (v: string, action: () => void) => {
    const control = document.createElement('button')
    control.type = 'button'
    control.textContent = v
    control.onclick = action
    return control
  }
  const index = part(String(i + 1), () => {
    if (list.value === 'rest') return
    s.pane = 'waves'
    s.index = Number(list.value)
    s.history.split()
    s.refresh(true)
    select('wave').focus()
  })
  const list = document.createElement('select')
  list.id = id + '-step-' + i
  list.onchange = () =>
    change((track) => {
      track.steps[i] = list.value === 'rest' ? 'rest' : Number(list.value)
    })
  const move = (step: number) =>
    change(({ steps }) => {
      const j = i + step
      if (j >= 0 && j < steps.length) {
        ;[steps[i], steps[j]] = [steps[j], steps[i]]
      }
    })
  const prev = part('↑', () => move(-1)),
    next = part('↓', () => move(1)),
    remove = part('−', () =>
      change((track) => {
        if (track.steps.length > 1) track.steps.splice(i, 1)
      }),
    )
  row.append(index, list, prev, next, remove)
  root.append(row)
  return (steps: Step[], keys: string[]) => {
    const value = steps[i]
    row.hidden = value === undefined
    if (row.hidden) return
    const tr = s.tr
    const no = ' · ' + (i + 1)
    hint(index, tr('series.goto') + no)
    hint(prev, tr('actBook.up') + no)
    hint(next, tr('actBook.down') + no)
    hint(remove, tr('remove') + no)
    hint(list, tr('series.step') + no)
    options(list, keys, (v, j) =>
      v === 'rest'
        ? tr('rule.rest')
        : (s.draft.waves[j].names?.[s.draft.locale]?.trim() || tr('pattern')) +
          ' ' +
          (j + 1) +
          ' · ' +
          tr(s.draft.waves[j].mode),
    )
    list.value = String(value)
    index.disabled = value === 'rest'
    prev.disabled = i === 0
    next.disabled = i === steps.length - 1
    remove.disabled = steps.length <= 1
  }
}

export function seriesPanel(s: Session, id: string, change: Edit) {
  const root = el(id)
  const order = select(id + '-order')
  const random = input(id + '-sync')
  const box = el(id + '-seed')
  const seed = numeric(s, id + '-number', (n, group) =>
    change((series) => {
      series.seed = n
    }, group),
  )
  box.append(seed.node)
  const add = button(id + '-add')
  const rootList = el(id + '-steps')
  const rows: ReturnType<typeof stepRow>[] = []
  order.onchange = () =>
    change((a) => {
      a.order = playlistOrders[order.selectedIndex]
    })
  random.onchange = () =>
    change((a) => {
      if (random.checked) a.seed ??= 1
      else delete a.seed
    })
  add.onclick = () =>
    change((a) => {
      if (a.steps.length < maxSteps) a.steps.push(s.index)
    })
  return (v: Fallback, rule = 0) => {
    root.hidden = typeof v !== 'object'
    if (typeof v !== 'object') return
    const { tr } = s
    options(order, playlistOrders, (_, i) => tr(`series.${playlistOrders[i]}`))
    order.value = v.order
    const rand = v.order === 'shuffle' || v.order === 'random'
    random.parentElement!.hidden = !rand
    random.checked = v.seed !== undefined
    seed.draw(v.seed ?? 1, [0, maxSeed])
    box.hidden = !rand || !random.checked
    const keys = [...s.draft.waves.map((_, j) => String(j)), 'rest']
    while (rows.length < v.steps.length) rows.push(stepRow(s, rootList, id, rows.length, change))
    rows.forEach((draw) => draw(v.steps, keys))
    add.disabled = v.steps.length >= maxSteps
    const deck = seriesTrack(v, s.foe, rule)
    const sample = Array.from({ length: 12 }, (_, i) => {
      const step = deck.at(i)
      return step === 'rest' ? '–' : String(step + 1)
    })
    setText(el(id + '-path'), sample.join(' · '))
  }
}
