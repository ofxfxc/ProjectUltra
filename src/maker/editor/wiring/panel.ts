/** @file 整部作品的信号表。三种语言共用一份地址索引，应用名称只有一个撤销点。 */
import { languages } from '../../project/schema.ts'
import { channelLimit, channelTitle, readNames, type ChannelNames } from '../../project/channel-names.ts'
import { channels, type Channel } from '../../project/signals.ts'
import { button, el, input, setText } from '../dom.ts'
import type { Session } from '../state.ts'
import { occupied, activeOutput, versionLinks, type Circuit, type Port } from './catalog.ts'
import { entries, portList } from './entries.ts'
import type { Jump } from './visit.ts'

function usage(s: Session) {
  const links = versionLinks(s.draft)
  return (
    s.tr('wire.count') +
    ' ' +
    channels.filter((c) => occupied(links[c])).length +
    ' / ' +
    channels.length
  )
}
export function wireCount(s: Session) {
  setText(el('wire-count'), usage(s))
}

const warning = (c: Circuit) => c.inputs.some((p) => !p.inactive) && !activeOutput(c)
function signalRow(s: Session, key: Channel, c: Circuit) {
  const row = document.createElement('button')
  row.dataset.circuit = key
  const letter = document.createElement('span')
  letter.textContent = key
  const label = document.createElement('span')
  const counts = document.createElement('small')
  counts.textContent = occupied(c) ? c.outputs.length + ' → ' + c.inputs.length : '—'
  counts.title = occupied(c) ? s.tr('wire.sources') + ' → ' + s.tr('wire.readers') : s.tr('wire.unused')
  row.classList.toggle('wire-warn', warning(c))
  row.append(letter, label, counts)
  return { row, label, counts }
}

export function wirePanel(s: Session, jump: Jump, settle: () => void) {
  const dialog = el<HTMLDialogElement>('wire-dialog')
  let current: Channel = channels[0]
  button('wire-open').onclick = () => open()
  return open
  function open(key?: Channel) {
    if (key) current = key
    settle()
    const { draft: d, tr } = s,
      { locale } = d
    const book = versionLinks(d),
      index = entries(s, book)
    const names: ChannelNames = structuredClone(d.channelNames ?? {})
    const title = (key: Channel) => channelTitle({ locale, channelNames: names }, key)
    const list = el('wire-index'),
      search = input('wire-search'),
      near = el('wire-neighbors'),
      dirty = el('wire-dirty')
    const rows = new Map<Channel, ReturnType<typeof signalRow>>()
    const empty = document.createElement('small')
    empty.textContent = tr('wire.empty')
    let changed = false
    function finish(port?: Port) {
      if (changed && s.draft === d) {
        const value = readNames(names)
        s.history.split()
        s.edit((draft) => {
          delete draft.channelNames
          Object.assign(draft, value)
        })
      }
      dialog.close()
      if (port) jump(port)
    }
    function filter() {
      const query = search.value.toLowerCase().trim().split(/\s+/)
      let any = false
      for (const [key, { row, label, counts }] of rows) {
        const name = names[key]?.[locale]?.trim()
        setText(label, name || (occupied(book[key]) ? '' : tr('wire.unused')))
        row.title =
          title(key) + ' · ' + counts.title + (warning(book[key]) ? ' · ' + tr('piece.noWire') : '')
        row.setAttribute('aria-pressed', String(key === current))
        const words = [key, ...Object.values(names[key] ?? {})].join(' ').toLowerCase()
        row.hidden = !query.every((q) => words.includes(q) || index.keywords.get(key)!.includes(q))
        any ||= !row.hidden
      }
      empty.hidden = any
    }
    function show(key: Channel, reveal = false) {
      current = key
      el('wire-letter').textContent = key
      for (const lang of languages) input('wire-' + lang).value = names[key]?.[lang] ?? ''
      if (reveal) search.value = ''
      filter()
      if (reveal) rows.get(key)!.row.scrollIntoView({ block: 'nearest' })
      const group = index.neighbors(key)
      el('wire-near').hidden = !group.length
      near.replaceChildren(
        ...group.map((v) => {
          const b = document.createElement('button')
          b.dataset.to = v
          b.textContent = title(v)
          b.onclick = () => show(v, true)
          return b
        }),
      )
      const c = book[key]
      portList(s, 'source', c.outputs, index, finish, warning(c))
      portList(s, 'reader', c.inputs, index, finish)
    }
    el('wire-usage').textContent = usage(s)
    dirty.hidden = true
    list.replaceChildren()
    for (const key of channels) {
      const info = signalRow(s, key, book[key])
      rows.set(key, info)
      info.row.onclick = () => show(key)
      list.append(info.row)
    }
    list.append(empty)
    search.placeholder = tr('wire.find')
    search.oninput = filter
    search.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        list.querySelector<HTMLButtonElement>('button:not([hidden])')?.click()
      }
    }
    for (const lang of languages) {
      const field = input('wire-' + lang)
      field.maxLength = channelLimit
      field.oninput = () => {
        const name = (names[current] ??= { en: '', ja: '', 'zh-CN': '' })
        name[lang] = field.value.replace(/[\x00-\x1f\x7f]/g, '')
        changed = true
        dirty.hidden = false
        filter()
      }
    }
    button('wire-cancel').onclick = () => dialog.close()
    button('wire-apply').onclick = () => finish()
    dialog.onclose = () => {
      if (dialog.open) return
      for (const box of [list, near, el('wire-sources'), el('wire-readers')]) box.replaceChildren()
      for (const lang of languages) input('wire-' + lang).oninput = null
      search.oninput = search.onkeydown = dialog.onclose = button('wire-apply').onclick = null
    }
    dialog.showModal()
    show(current, true)
  }
}
