/** @file 暂停后检查事件。游戏状态冻结，列表中的数据只读取这一刻的快照。 */
import { el, button, input, setText } from '../dom.ts'
import { send } from '../download.ts'
import type { Session } from '../state.ts'
import type { RecordRow } from './notes.ts'
import type { Journal } from './journal.ts'
import { labelRow } from './format.ts'

/** @brief 按帧倒序，保留同一帧内的执行次序。查看详情不改变位置，只有明确点按定位才停止试玩。 */
export function table(
  s: Session,
  log: Journal,
  playing: boolean,
  visit: (row: RecordRow) => void,
  release: () => void,
) {
  const modal = el<HTMLDialogElement>('trace-dialog')
  const pane = el('trace-list'),
    search = input('trace-search'),
    tr = s.tr
  const records = [...log.recent].sort((a, b) => b.frame - a.frame)
  const links = records.map((r) => {
    const { room, label, text, warn, search } = labelRow(s, r)
    const node = document.createElement('button')
    node.dataset.kind = r.kind
    node.dataset.frame = String(r.frame)
    if ('channel' in r) node.dataset.keyName = r.channel
    if (r === log.stopped) node.dataset.hit = ''
    if (warn) node.dataset.warn = ''
    const frame = document.createElement('span')
    frame.textContent = String(r.frame)
    frame.title = tr('log.frame')
    const desc = document.createElement('span')
    const title = document.createElement('small')
    title.textContent = room + ' / ' + label
    desc.append(title, text)
    node.append(frame, desc)
    node.onclick = () => choose(r)
    return { r, node, search }
  })
  const empty = document.createElement('small')
  empty.textContent = tr('log.empty')
  empty.hidden = true
  pane.replaceChildren(...links.map((i) => i.node), empty)
  const route = button('trace-visit')
  setText(route, tr(playing ? 'log.end' : 'log.go'))
  let selected: RecordRow | undefined
  function choose(r?: RecordRow) {
    selected = r
    for (const v of links) v.node.setAttribute('aria-pressed', String(v.r === r))
    el('trace-name').parentElement!.hidden = !r
    if (!r) return
    const { text, label, room } = labelRow(s, r)
    el('trace-where').textContent = room + ' / ' + tr('log.frame') + ' ' + r.frame + ' · #' + r.id
    el('trace-name').textContent = label + (r === log.stopped ? ' · ' + tr('log.hit') : '')
    el('trace-text').textContent = text
    el('trace-causes').replaceChildren(
      ...r.chain.map((code) => {
        const li = document.createElement('li')
        li.textContent = code
        return li
      }),
    )
    route.hidden = r.kind === 'companion'
  }
  search.placeholder = tr('log.find')
  search.value = ''
  search.oninput = () => {
    const parts = search.value.trim().toLowerCase().split(/\s+/)
    for (const v of links) v.node.hidden = parts.some((x) => !v.search.includes(x))
    const match = links.find((v) => !v.node.hidden)
    empty.hidden = !!match
    if (!links.some((v) => !v.node.hidden && v.r === selected)) choose(match?.r)
  }
  route.onclick = () => {
    if (!selected) return
    const saved = selected
    modal.close()
    visit(saved)
  }
  button('trace-save').onclick = () => {
    const file = {
      format: 'ultra-trace',
      version: 1,
      project: s.draft.id,
      rate: 60,
      entries: log.recent,
    }
    send(s.draft.id + '.trace.json', JSON.stringify(file, null, 2), 'application/json')
  }
  button('trace-close').onclick = () => modal.close()
  modal.onclose = () => {
    release()
    if (modal.open) return
    modal.onclose = route.onclick = button('trace-save').onclick = search.oninput = null
    pane.replaceChildren()
  }
  const first = records[0]
  const hit = log.stopped
  choose(hit && hit.frame === first?.frame && records.includes(hit) ? hit : first)
  if (!first) empty.hidden = false
  modal.showModal()
  pane.scrollTop = 0
}
