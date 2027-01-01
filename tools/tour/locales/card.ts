/** @file 只将作者和实机文本写入文本节点。每个语言的截图、备注和状态独立。 */
import { display } from '../../../src/maker/publish/credits.ts'
import { timecode } from '../report.ts'
import type { Pair, Cell } from './align.ts'
import type { Label } from './labels.ts'
import { decisions, limit, type Decision } from './marks.ts'

export function el<K extends keyof HTMLElementTagNameMap>(name: K, value?: string, style?: string) {
  const node = document.createElement(name)
  if (value !== undefined) node.textContent = display(value)
  if (style) node.className = style
  return node
}
export type Mark = { result: Decision; note: string }

/** @brief 重建时从上层读回决定和备注。状态改变不会重置文字输入法或光标。 */
export function card(
  r: Pair,
  c: Cell,
  m: Mark,
  t: (k: Label) => string,
  update: (mark: Mark) => void,
  zoom: (path: string, title: string) => void,
) {
  const article = el('article')
  const title = c.label || c.chapter || t('label') + ' ' + r.step
  const head = el('div', undefined, 'head')
  const info = el('div', undefined, 'sub')
  info.append(el('strong', c.locale))
  if (c.frame !== undefined)
    info.append(el('span', (c.frame ? timecode(c.frame) + '  ·  ' : '') + '#' + c.frame))
  head.append(info, el('h2', title))
  article.append(head)
  if (c.picture) {
    const file = c.picture
    const btn = el('button', undefined, 'shot')
    const img = el('img')
    img.src = file
    img.alt = title
    img.width = 768
    img.height = 432
    btn.setAttribute('aria-label', t('zoom') + ' · ' + c.locale + ' · ' + title)
    btn.onclick = () => zoom(file, c.locale + ' · ' + title)
    btn.append(img)
    article.append(btn)
  } else article.append(el('div', t(c.frame === undefined ? 'absent' : 'empty'), 'shot'))
  const body = el('div', undefined, 'body')
  if (c.error) body.append(el('p', c.error, 'alert'))
  if (c.note) body.append(el('p', c.note))
  if (c.frame !== undefined) {
    const dl = el('dl')
    const entry = (k: string, v: string, diff = false) =>
      dl.append(el('dt', k), el('dd', v || '—', diff ? 'em' : ''))
    entry(t('actual'), c.language ?? '')
    entry(t('length'), c.duration + ' ' + t('frame'))
    for (const prop of ['room', 'stage'] as const)
      if (c[prop] && !r.fields.includes(prop)) entry(prop, c[prop])
    r.fields.forEach((k, i) => entry(k, c.values?.[i] ?? '', true))
    body.append(dl)
  }
  article.append(body)
  const result = el('select')
  for (const key of decisions) result.add(new Option(t(key), key))
  const area = el('textarea')
  area.rows = 2
  area.maxLength = limit
  area.value = m.note
  result.value = article.dataset.state = m.result
  const save = () => {
    article.dataset.state = result.value
    update({ result: result.value as Decision, note: area.value })
  }
  result.onchange = save
  area.oninput = save
  for (const [caption, field] of [
    [t('status'), result],
    [t('note'), area],
  ] as const) {
    const label = el('label')
    label.append(el('span', caption), field)
    field.setAttribute('aria-label', c.locale + ' · ' + caption)
    article.append(label)
  }
  return article
}
