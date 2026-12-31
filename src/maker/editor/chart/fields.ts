/** @file 属性检查器。字段定位到当前轨道的对象，编辑不会覆盖同一页其它未失焦的控件。 */
import { options, setText } from '../dom.ts'
import type { ChartBook } from './book.ts'
import type { Cue } from '../../../chart/model.ts'
import { numberField, type ChartUI, type Bounds, type Setting } from './ui.ts'

export function field(
  root: HTMLElement,
  control: HTMLInputElement | HTMLSelectElement,
  key: string,
  text: string,
  wide = false,
) {
  const label = document.createElement('label')
  const caption = document.createElement('span')
  setText(caption, text)
  control.id = 'chart-' + key
  if (wide) label.classList.add('across')
  if (control.type === 'checkbox') {
    label.classList.add('chart-check')
    label.append(control, caption)
  } else label.append(caption, control)
  root.append(label)
  return control
}
export function fields<T extends object>(
  root: HTMLElement,
  b: ChartBook,
  ui: ChartUI,
  select: (row: Cue) => T,
  prefix = '',
) {
  const row = select(b.row!)
  function update<K extends keyof T>(k: K, value: T[K], group?: string) {
    return b.update((cue) => {
      select(cue)[k] = value
    }, group)
  }
  function number<K extends keyof T & string>(
    k: K,
    range: Bounds,
    label: Setting,
    check?: (n: number) => boolean,
  ) {
    const input = document.createElement('input')
    field(root, input, prefix + k, ui.tr(label))
    numberField(
      input,
      Number(row[k]),
      range,
      (n) => {
        const changed = update(k, n as T[K], 'n/' + prefix + k)
        ui.change(changed)
        return changed
      },
      () => b.split(),
      check,
    )
    return input
  }
  function numbers<K extends keyof T & Setting>(keys: Record<K, Bounds>, ...list: K[]) {
    for (const key of list) number(key, keys[key], key)
  }
  function check(k: keyof T & string, label: Setting, wide = false) {
    toggle(root, prefix + k, ui.tr(label), !!row[k], (v) => ui.change(update(k, v as T[typeof k])), wide)
  }
  function choice<K extends keyof T & string>(
    k: K,
    items: readonly (T[K] & string)[],
    label: Setting,
    name: (v: T[K] & string) => string,
    full = false,
  ) {
    return choose(
      root,
      prefix + k,
      ui.tr(label),
      String(row[k] ?? items[0]),
      items,
      name,
      (v) => ui.change(update(k, v), true),
      full,
    )
  }
  return { number, numbers, check, choice }
}
export function toggle(
  root: HTMLElement,
  key: string,
  title: string,
  value: boolean,
  apply: (v: boolean) => void,
  wide = false,
) {
  const input = document.createElement('input')
  input.type = 'checkbox'
  input.checked = value
  input.onchange = () => apply(input.checked)
  field(root, input, key, title, wide)
}
export function choose<K extends string>(
  root: HTMLElement,
  key: string,
  title: string,
  value: string,
  items: readonly K[],
  label: (v: K, i: number) => string,
  apply: (v: K) => void,
  wide = false,
) {
  const menu = document.createElement('select')
  options(menu, items, (_, i) => label(items[i], i))
  menu.value = value
  menu.onchange = () => apply(items[menu.selectedIndex])
  field(root, menu, key, title, wide)
  return menu
}
export function info(root: HTMLElement, txt: string) {
  const hint = document.createElement('small')
  hint.className = 'chart-info across'
  setText(hint, txt)
  root.append(hint)
}
