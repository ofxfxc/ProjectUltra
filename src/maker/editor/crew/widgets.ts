/** @file 队伍表单控件。只在结构变化时重建输入，连续打字只更新预演与索引。 */
import type { Locale } from '../../project/draft.ts'
import type { Translation } from '../../project/schema.ts'
import { part, keycap, numberControl, type Bounds } from '../inputs.ts'
import type { Label, translator } from '../labels.ts'
import type { CrewBook } from './book.ts'
import { options } from '../dom.ts'
export interface Form {
  book: CrewBook
  tr: ReturnType<typeof translator>
  locale: Locale
  update: () => void
  draw: (top?: boolean, focus?: string) => void
}
export function caption(r: { id: number; name: Translation }, tag: Locale) {
  return '#' + r.id + ' · ' + (r.name[tag].trim() || '—')
}
export const elements = (...nodes: HTMLElement[]) => {
  const group = part('div', 'crew-grid')
  group.append(...nodes)
  return group
}

export function fields({ book, tr, update }: Form) {
  function field(id: string, title: string, node: HTMLElement) {
    const label = part('label')
    node.id = 'crew-' + id
    label.append(part('span', '', title), node)
    return label
  }
  function word(
    id: string,
    key: Label,
    value: string,
    length: number,
    write: (text: string) => void,
    hint?: string,
  ) {
    const node = part('input')
    node.type = 'text'
    node.maxLength = length
    node.value = value
    node.autocomplete = 'off'
    node.placeholder = hint ?? ''
    node.oninput = () => {
      write(node.value)
      update()
    }
    node.onblur = () => book.split()
    return field(id, tr(key), node)
  }
  function number(
    id: string,
    title: string,
    value: number,
    bounds: Bounds,
    write: (n: number, group: string) => void,
  ) {
    const node = part('input')
    numberControl(
      node,
      value,
      bounds,
      (n) => {
        write(n, id)
        update()
      },
      () => book.split(),
    )
    return field(id, title, node)
  }
  function tick(id: string, title: string, value: boolean, write: (checked: boolean) => void) {
    const label = part('label', 'crew-check')
    const node = part('input')
    node.id = 'crew-' + id
    node.type = 'checkbox'
    node.checked = value
    node.onchange = () => {
      write(node.checked)
      update()
    }
    label.append(node, part('span', '', title))
    return label
  }
  function list<T extends string>(
    id: string,
    title: string,
    items: readonly T[],
    value: T,
    name: (k: T) => string,
    write: (v: T) => void,
  ) {
    const node = part('select')
    options(node, items, (_, i) => name(items[i]))
    node.value = value
    node.onchange = () => {
      write(items[node.selectedIndex])
      update()
    }
    return field(id, title, node)
  }
  return { word, number, tick, list }
}
export function icon(id: string, title: string, text: string, run: () => void, disabled = false) {
  const node = keycap(text, title, run, disabled)
  node.id = 'crew-' + id
  return node
}
