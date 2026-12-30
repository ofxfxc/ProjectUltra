/** @file 信号表的静态索引和地址列表。每次改名只更新标签，避免重做全文索引。 */
import { channels, type Channel } from '../../project/signals.ts'
import { el } from '../dom.ts'
import type { Session } from '../state.ts'
import type { Port, Wiring } from './catalog.ts'
import { caption } from './format.ts'
import type { Jump } from './visit.ts'

/** @brief 用完整地址识别相邻通道。同一条规则共用信号；两个房间同名的物件独立。 */
export function entries(s: Session, book: Wiring) {
  const near = new Map<string, Set<Channel>>()
  const details = new Map<Port, ReturnType<typeof caption>>()
  const keywords = new Map<Channel, string>()
  const address = (p: Port) => JSON.stringify(p.at)
  for (const key of channels) {
    const c = book[key],
      search: string[] = []
    for (const port of [...c.outputs, ...c.inputs]) {
      const id = address(port)
      let keys = near.get(id)
      if (!keys) near.set(id, (keys = new Set()))
      keys.add(key)
      const row = caption(s, port)
      details.set(port, row)
      search.push(row.words)
    }
    keywords.set(key, search.join(' '))
  }
  return {
    details,
    keywords,
    neighbors(key: Channel) {
      const group = new Set<Channel>()
      for (const p of [...book[key].outputs, ...book[key].inputs]) {
        for (const v of near.get(address(p))!) group.add(v)
      }
      return channels.filter((v) => v !== key && group.has(v))
    },
  }
}

/** @brief 频繁使用的通道可以有数千条记录。按需追加，保留上一页的焦点和滚动位置。 */
export function portList(
  s: Session,
  side: 'reader' | 'source',
  ports: Port[],
  index: ReturnType<typeof entries>,
  jump: Jump,
  warn = false,
) {
  const box = el('wire-' + side + 's')
  el('wire-' + side + '-n').textContent = String(ports.length)
  box.replaceChildren()
  box.scrollTop = 0
  if (warn || !ports.length) {
    const message = document.createElement('small')
    message.textContent = s.tr(warn ? 'piece.noWire' : 'wire.none')
    message.classList.toggle('wire-warn', warn)
    box.append(message)
  }
  let pos = 0
  const next = document.createElement('button')
  next.className = 'wire-more'
  next.onclick = () => page(true)
  function page(focus: boolean) {
    const end = Math.min(pos + 40, ports.length)
    let first: HTMLButtonElement | undefined
    next.remove()
    while (pos < end) {
      const p = ports[pos++],
        { type, path, excerpt } = index.details.get(p)!
      const button = document.createElement('button')
      button.dataset.kind = p.at.kind
      button.toggleAttribute('data-inactive', p.inactive)
      const title = document.createElement('small')
      title.textContent = type
      const label = document.createElement('span')
      label.textContent = path
      button.append(title, label)
      if (excerpt) {
        const line = document.createElement('span')
        line.className = 'wire-excerpt'
        line.textContent = excerpt
        button.title = excerpt
        button.append(line)
      }
      button.onclick = () => jump(p)
      box.append(button)
      first ??= button
    }
    if (pos < ports.length) {
      next.textContent = s.tr('wire.more') + ' · ' + pos + ' / ' + ports.length
      box.append(next)
    }
    if (focus) first?.focus()
  }
  page(false)
}
