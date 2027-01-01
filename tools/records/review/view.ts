/** @file 呈现目录、摘要和页码。限制单次插入的 DOM 节点数量。 */
import { showLocal } from './preview.ts'
import { localTitle, outcomes, type Verification } from './local.ts'
import type { Catalogue, Item } from './catalogue.ts'
import { el, node, input, button, choices } from './dom.ts'
import { totals, groupOf } from './filter.ts'
import { renderForm, translateForm } from './form.ts'
import { due, empty, states, type Notes, type ImportSummary } from './sheet.ts'
import { words } from './language.ts'

export interface View {
  c: Catalogue
  list: Item[]
  item?: Item
  local?: Verification
  notes: Notes
  compare?: ImportSummary
  page: number
  t: ReturnType<typeof words>
  pending: boolean
  dirty: boolean
  undo?: { notes: Notes; compare?: ImportSummary }
}
export const limit = 14

export function translate(s: View) {
  const { c, t } = s
  const game = c.scope === 'game'
  for (const e of document.querySelectorAll<HTMLElement>('[data-t]')) {
    const key = e.dataset.t!
    e.textContent = t(game && ['purpose', 'step1', 'list'].includes(key) ? 'game_' + key : key)
  }
  button('pick-draft').hidden = !game
  document.title = t('title') + ' · ' + c.title
  el('product').textContent = c.title
  el('intro').textContent = t(c.scope) + '    /    ' + c.version
  el('rev').textContent = c.gameKey
    ? c.gameKey.slice(0, 12)
    : c.revision
      ? c.revision.head.slice(0, 12) + (c.revision.modified ? '   ' + t('modified') : '')
      : t('noGit')
  el('rev').title = c.gameKey ?? c.revision?.head ?? ''
  input('search').placeholder = t('search')
  input('search').setAttribute('aria-label', t('search'))
  choices('group', ['all', ...new Set(c.files.map(groupOf))], (n) =>
    game || ['all', 'support'].includes(n) ? t(n) : n,
  )
  choices(
    'filter',
    [
      'all',
      ...(game ? ['comparedSame', 'comparedChanged', 'comparedAdded'] : ['sampled']),
      ...(s.local ? outcomes : []),
      'remaining',
      ...states,
      'due',
      ...(s.compare ? ['added', 'changed', 'same'] : []),
    ],
    t,
  )
  translateForm(t)
}
export function actions(s: View) {
  const changes = s.pending || s.dirty
  el('privacy').classList.toggle('dirty', changes)
  el('privacy').textContent = (changes ? s.t('unsaved') + ' · ' : '') + s.t('privacy')
  button('undo').disabled = s.pending || !s.undo
  button('reset').disabled = !s.pending
  button('batch').textContent = s.t('batch') + ' (' + s.list.length + ')'
  button('batch').disabled = s.list.length < 2
}
function summary(s: View, day: string) {
  const counts = totals(s.c, s.notes, day)
  el('summary').replaceChildren(
    ...(['total', 'remaining', 'logged', 'hold', 'exclude', 'due'] as const).map((id) => {
      const d = node('div')
      d.append(
        node('span', s.t(id === 'total' && s.c.scope === 'game' ? 'game_total' : id)),
        node('b', String(counts[id])),
      )
      return d
    }),
  )
  el('bar').replaceChildren(
    ...(['logged', 'exclude', 'hold'] as const).map((id) => {
      const mark = node('span', '', id)
      mark.style.width = (100 * counts[id]) / counts.total + '%'
      return mark
    }),
  )
}
/** @brief 切页时导航和详情共用同一份筛选结果。只就地渲染当前页。 */
export function paint(s: View, day: string, open: (x: Item) => void, keep = false) {
  const { list, t, notes, item } = s
  const pages = Math.max(1, Math.ceil(list.length / limit))
  s.page = Math.min(pages - 1, Math.max(0, s.page))
  const part = list.slice(s.page * limit, s.page * limit + limit)
  el('count').textContent = list.length + ' / ' + s.c.files.length
  button('prev').disabled = s.page === 0
  button('next').disabled = s.page + 1 === pages
  el('page').textContent = s.page + 1 + ' / ' + pages
  const rows = part.map((file) => {
    const note = notes.get(file.path) ?? empty
    const b = node('button', '', 'file')
    b.type = 'button'
    b.setAttribute('aria-pressed', String(item === file))
    const name = node('span')
    const tokens = file.path.split('/')
    const label = tokens.pop()!
    const verification = s.local?.get(file.path)
    const heading = localTitle(verification, document.documentElement.lang)
    name.append(node('strong', heading ? heading + '  ·  ' + label : label))
    const folder = tokens.join('/') || '·'
    name.append(
      node('small', folder + (file.pages.length ? '  ·  ' + t('pages') + ' ' + file.pages[0] : '')),
    )
    if (verification) name.append(node('small', t(verification.state)))
    const warn = due(note, day)
    const status = node(
      'span',
      t(note.status) + (warn ? ' •' : ''),
      'flag ' + note.status + (warn ? ' due' : ''),
    )
    if (warn) status.title = t('due')
    b.title = file.path
    b.append(name, status)
    b.onclick = () => open(file)
    return b
  })
  el('rows').replaceChildren(...(part.length ? rows : [node('p', t('noneFound'))]))
  renderForm(
    item,
    (item && notes.get(item.path)) || empty,
    t,
    keep,
    item ? s.compare?.kinds.get(item.path) : undefined,
  )
  showLocal(s.local, item, t)
  summary(s, day)
  actions(s)
}
