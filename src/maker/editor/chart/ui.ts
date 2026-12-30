/** @file 时间轴的视图契约。标签按词典校验，任意输入只显示为文本。 */
import type { Cue } from '../../project/chart/model.ts'
import type { Session } from '../state.ts'
import type { ChartBook } from './book.ts'
import type { chartWords } from './words.ts'

export type Tab = 'fire' | 'motion' | 'body' | 'effects' | 'timing'
export type Setting = keyof typeof chartWords extends `chart.${infer Name}` ? Name : never
export type Translate = (key: Setting) => string
export interface ChartUI {
  tr: Translate
  /** @brief 数值和拖动在原控件上更新。条件改变后才重建依赖这些条件的字段。 */
  change(ok: boolean, rebuild?: boolean): void
  tab(next: Tab): void
}

export function translator(s: Session): Translate {
  return (key) => s.tr(`chart.${key}`)
}
export function title(tr: Translate, c: Cue) {
  return c.title.trim() || tr(c.kind) + ' ' + c.id.replace(/^cue-/, '')
}

export function selected(b: ChartBook) {
  const c = b.row
  return c ? b.chart.cues.find((t) => c.when?.from === t.id) : undefined
}
export const millis = (ms: number) => (ms / 1000).toFixed(3)
export const bound = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export type Bounds = readonly [number, number]

/** @brief 允许键入负号、删到一半或短暂越界。离开输入框时恢复最后一次合法的值。 */
export function numberField(
  input: HTMLInputElement,
  value: number,
  [min, max]: Bounds,
  apply: (n: number) => boolean,
  split: () => void,
  valid = (n: number) => n >= min && n <= max,
) {
  input.type = 'number'
  input.min = String(min)
  input.max = String(max)
  input.step = '1'
  input.value = String(value)
  const update = () => {
    const n = input.valueAsNumber
    const ok = Number.isInteger(n) && valid(n) && (n === value || apply(n))
    if (ok) value = n
    input.setAttribute('aria-invalid', String(!ok))
    return ok
  }
  input.oninput = update
  input.onchange = () => {
    if (!update()) input.value = String(value)
    input.removeAttribute('aria-invalid')
  }
  input.onblur = () => {
    input.value = String(value)
    input.removeAttribute('aria-invalid')
    split()
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      input.blur()
    }
  }
}
