/** @file 连续输入只改当前历史版本，失焦后另起一步。菜单结构改变时才重建表单。 */
import type { Draft, Locale } from '../../project/draft.ts'
import type { Supplies } from '../../project/supplies/model.ts'
import type { Label, translator } from '../labels.ts'
import { part, numberControl, type Bounds } from '../inputs.ts'
import { promptPicker } from '../prompts.ts'
import { options } from '../dom.ts'
import type { SupplyBook } from './book.ts'
export interface Form {
  source: Draft
  book: SupplyBook
  tr: ReturnType<typeof translator>
  locale: Locale
  update: () => void
  draw: () => void
}
export const grid = (...fields: HTMLElement[]) => {
  const row = part('div', 'goods-grid')
  row.append(...fields)
  return row
}
type Edit<T> = (s: Supplies, i: number, v: T) => void

export function controls({ book: b, tr, locale, update, draw }: Form) {
  const field = (id: string, title: Label, node: HTMLElement) => {
    node.id = 'goods-' + id
    const label = part('label', 'goods-field')
    label.append(part('span', '', tr(title)), node)
    return label
  }
  function word(id: string, key: Label, value: string, max: number, edit: Edit<string>) {
    const box = part('input')
    box.maxLength = max
    box.lang = locale
    box.autocomplete = 'off'
    box.value = value
    box.oninput = () => {
      b.edit((s, i) => edit(s, i, box.value), id + locale)
      update()
    }
    box.onblur = () => b.split()
    return field(id, key, box)
  }
  function passage(id: string, key: Label, value: string, max: number, edit: Edit<string>) {
    const box = part('textarea')
    box.maxLength = max
    box.rows = max > 500 ? 5 : 2
    box.lang = locale
    box.value = value
    box.oninput = () => {
      b.edit((s, i) => edit(s, i, box.value), id + locale)
      update()
    }
    box.onblur = () => b.split()
    const group = part('div', 'goods-message')
    const picker = part('select')
    picker.id = 'goods-' + id + '-key'
    promptPicker(picker, box, locale, () => b.split())
    group.append(field(id, key, box), picker)
    return group
  }
  function numeric(id: string, key: Label, value: number, range: Bounds, edit: Edit<number>) {
    const node = part('input')
    numberControl(
      node,
      value,
      range,
      (n) => {
        b.edit((s, i) => edit(s, i, n), id)
        update()
      },
      () => b.split(),
    )
    return field(id, key, node)
  }
  function choice<K extends string>(
    id: string,
    title: Label,
    current: K,
    values: readonly K[],
    edit: Edit<K>,
    label?: (key: K) => string,
  ) {
    const menu = part('select')
    options(menu, values, (_, i) => (label ? label(values[i]) : tr(('goods.' + values[i]) as Label)))
    menu.value = current
    menu.onchange = () => {
      b.edit((s, i) => edit(s, i, menu.value as K))
      draw()
    }
    return field(id, title, menu)
  }
  function toggle(id: string, title: string, on: boolean, edit: Edit<boolean>, refresh = true) {
    const line = part('label', 'goods-flag'),
      box = part('input')
    box.type = 'checkbox'
    box.id = 'goods-' + id
    box.checked = on
    box.onchange = () => {
      b.edit((s, i) => edit(s, i, box.checked))
      if (refresh) draw()
      else update()
    }
    line.append(box, part('span', '', title))
    return line
  }
  const note = (key: Label) => part('small', 'goods-note', tr(key))
  return { field, word, passage, numeric, choice, toggle, note }
}
