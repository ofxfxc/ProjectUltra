/** @file 单文件和批量记录共享相同的字段。翻译切换不重置编辑中的值。 */
import { draftPart } from '../game/parts.ts'
import { groupOf } from './filter.ts'
import type { Item } from './catalogue.ts'
import { el, node, input, button, select, choices } from './dom.ts'
import { states, sources, involvement, noteFor, fields, type Note } from './sheet.ts'
const pick = { status: states, origin: sources, ai: involvement }
const textFields = ['owner', 'until', 'contribution', 'evidence', 'rights', 'limits'] as const
const all = [...Object.keys(pick), ...textFields]

export function mountForm() {
  for (const id of all) {
    const row = node('label'),
      label = node('span')
    label.dataset.t = id
    row.append(label)
    if (Object.hasOwn(pick, id)) row.append(node('select'))
    else {
      const field = node('input')
      field.type = id === 'until' ? 'date' : 'text'
      if (id !== 'until') field.maxLength = id === 'owner' ? 120 : 380
      row.append(field)
    }
    row.lastElementChild!.id = id
    el('data').append(row)
  }
}
export function translateForm(t: (id: string) => string) {
  for (const [id, options] of Object.entries(pick)) choices(id, options, t)
}
export function proof(digest: string) {
  el('proof').textContent = digest
  button('clear').disabled = !digest
}
export function renderForm(
  item: Item | undefined,
  note: Note,
  t: (id: string) => string,
  keep = false,
  kind = '',
) {
  el('form').hidden = !item
  el('empty').hidden = !!item
  if (!item) return
  button('check').textContent = t(
    item.reference !== undefined && item.path.startsWith(draftPart) ? 'checkDraft' : 'check',
  )
  el('name').textContent = item.path
  el('sha').textContent = 'SHA-256  ' + item.sha256
  const parts = [
    item.bytes + ' ' + t('bytes'),
    item.lines === undefined ? t(groupOf(item)) : t('lines') + ' ' + item.lines,
  ]
  if (item.reference !== undefined)
    parts.push(
      t(
        !item.reference
          ? 'comparedAdded'
          : item.sha256 === item.reference
            ? 'comparedSame'
            : 'comparedChanged',
      ),
    )
  if (item.pages.length) parts.push(t('pages') + ' ' + item.pages.join(', '))
  if (kind) parts.push(t(kind))
  el('info').textContent = parts.join('   ·   ')
  if (keep) return
  for (const id of all) {
    const field = Object.hasOwn(pick, id) ? select(id) : input(id)
    field.value = note[id as keyof Note]
  }
  proof(note.proof)
}
export function readForm() {
  const data: Record<string, string> = {
    proof: el('proof').textContent ?? '',
    until: input('until').value,
  }
  for (const id of Object.keys(pick)) data[id] = select(id).value
  for (const id of fields) data[id] = input(id).value
  return noteFor(data)
}
