/** @file 美术窗口。只有应用时修改 Session。打开外部数据仅解析字节，不挂载 HTML 或脚本。 */
import { inflateSync, strFromU8 } from 'fflate'
import { encodePng, readSpriteAsset, spritePixels, type SpriteAsset } from '../../../author/index.ts'
import { readArtwork } from '../../art/files.ts'
import { spriteArchive } from '../../art/package.ts'
import { button, el, input, setText } from '../dom.ts'
import { send } from '../download.ts'
import type { Label } from '../labels.ts'
import type { Session } from '../state.ts'
import { Monitor } from './monitor.ts'
import { fields, type Change } from './fields.ts'
import { Workspace } from './workspace.ts'

declare const __IRIS__: string
let courier: SpriteAsset | undefined
function sample() {
  if (!courier) {
    const compressed = Uint8Array.from(atob(__IRIS__), (c) => c.charCodeAt(0))
    courier = readSpriteAsset(JSON.parse(strFromU8(inflateSync(compressed))))
  }
  return courier
}
function report(e: unknown): Label {
  const name = e instanceof Error ? e.message : ''
  switch (name) {
    case 'art.grid':
    case 'art.order':
    case 'art.fps':
    case 'art.pair':
    case 'art.mismatch':
    case 'art.files':
    case 'art.tag':
    case 'art.routeLimit':
    case 'art.duration':
    case 'art.repeat':
    case 'art.clip':
      return ('art.err.' + name.slice(4)) as Label
    case 'png.animated':
    case 'png.depth':
      return 'art.err.depth'
    case 'sprite.name':
      return 'art.err.tag'
    case 'art.size':
    case 'art.area':
    case 'art.bindings':
    case 'art.sources':
    case 'sprite.pixels':
      return 'art.err.size'
  }
  return name.startsWith('png.') ? 'art.err.image' : 'art.error'
}
function save(name: string, data: unknown) {
  send(name, JSON.stringify(data) + '\n', 'application/json;charset=utf-8')
}

/** @brief 导入期间暂时锁定操作区。读盘结果仅能回到发起它的工作副本。 */
export function artPanel(session: Session, settle: () => void) {
  const modal = el<HTMLDialogElement>('art-dialog')
  const file = input('art-file')
  const studio = el('art-studio')
  let w: Workspace | undefined,
    busy = false
  const monitor = new Monitor(session.tr)
  const note = (label: Label, error = false, detail = '') => {
    const box = el('art-message')
    box.toggleAttribute('data-error', error)
    setText(box, session.tr(label) + detail)
  }
  const fault = (e: unknown) => {
    const code = e instanceof Error ? e.message.split(' ')[0] : ''
    note(
      report(e),
      true,
      /^(?:sprite|art|png|frames|meta)[.[A-Za-z0-9_-]{1,64}\]?$/.test(code) ? ' · ' + code : '',
    )
  }
  function canLeave() {
    const cut = el<HTMLDetailsElement>('art-cut')
    if (!cut.hasAttribute('data-pending')) return true
    cut.open = true
    note('art.pending', true)
    button('art-write').focus()
    return false
  }
  const change: Change = (fn, ok = 'art.lineup', keep = false, slice = false) => {
    if (!w || busy) return
    if (!keep && !slice && !canLeave()) return sync(w, true)
    try {
      fn(w)
      sync(w, keep)
      note(ok)
    } catch (e) {
      sync(w, true)
      fault(e)
    }
  }
  const sync = fields(monitor, change)
  function lock(flag: boolean) {
    busy = flag
    studio.inert = flag
    modal.setAttribute('aria-busy', String(flag))
    button('art-apply').disabled = flag
    for (const k of ['art-undo', 'art-redo', 'art-save']) button(k).inert = flag
  }
  function open(piece: boolean) {
    if (modal.open) return
    settle()
    const p = piece ? session.board.selected(session.draft) : undefined
    w = new Workspace(session.draft, p ? 'npc/' + p.id : 'enemy/enemy-0')
    lock(false)
    el<HTMLDetailsElement>('art-keys').open = false
    el<HTMLDetailsElement>('art-cut').open = false
    el<HTMLDetailsElement>('art-manage').open = false
    el<HTMLDetailsElement>('art-layout').open = true
    note('art.lineup')
    sync(w)
    modal.showModal()
    el('art-scroll').scrollTop = 0
  }
  function close() {
    monitor.stop()
    w = undefined
    lock(false)
    delete modal.dataset.drop
    modal.close()
  }
  for (const opener of document.querySelectorAll<HTMLButtonElement>('[data-art-open]'))
    opener.onclick = () => open(opener.dataset.artOpen === 'piece')
  modal.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  button('art-cancel').onclick = close
  button('art-apply').onclick = () => {
    if (!w || busy || !canLeave()) return
    if (session.draft !== w.original) return note('art.err.stale', true)
    const next = w.book
    session.history.split()
    session.edit((d) => {
      if (next?.sources.length) d.art = next
      else delete d.art
    })
    close()
  }
  button('art-undo').onclick = () => change((s) => s.undo())
  button('art-redo').onclick = () => change((s) => s.undo(true))
  modal.onkeydown = (e) => {
    if (
      e.isComposing ||
      e.altKey ||
      !(e.metaKey || e.ctrlKey) ||
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement
    )
      return
    if (e.code === 'KeyZ' || e.code === 'KeyY') {
      e.preventDefault()
      change((s) => s.undo(e.code === 'KeyY' || e.shiftKey))
    }
  }

  async function load(input: File[]) {
    const current = w
    if (busy || !current || !input.length || !canLeave()) return
    lock(true)
    note('art.reading')
    try {
      const row = await readArtwork(input)
      if (w !== current) return
      current.load(row)
      sync(current)
      if ('book' in row) note('art.loaded')
      else {
        note('art.attached')
        const cut = el<HTMLDetailsElement>('art-cut')
        cut.open = row.grid
        if (row.grid) {
          el<HTMLDetailsElement>('art-layout').open = false
          monitor.viewSheet(true)
        }
      }
    } catch (e) {
      if (w === current) fault(e)
    } finally {
      if (w === current) lock(false)
    }
  }
  button('art-load').onclick = () => {
    if (canLeave()) file.click()
  }
  file.onchange = () => {
    const rows = Array.from(file.files ?? [])
    file.value = ''
    void load(rows)
  }
  modal.ondragover = (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = busy ? 'none' : 'copy'
    modal.dataset.drop = ''
  }
  modal.ondragleave = (e) => {
    if (!modal.contains(e.relatedTarget as Node | null)) delete modal.dataset.drop
  }
  modal.ondrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    delete modal.dataset.drop
    if (e.dataTransfer) void load(Array.from(e.dataTransfer.files))
  }
  button('art-iris').onclick = () =>
    change((s) => {
      const asset = sample()
      s.load({ asset, name: session.tr('art.iris'), grid: false })
      el<HTMLDetailsElement>('art-cut').open = false
      el<HTMLDetailsElement>('art-layout').open = true
    }, 'art.attached')

  button('art-save').onclick = () => {
    if (w?.book && canLeave()) save(session.draft.id + '.art.json', w.book)
  }
  async function exportSheet(type: 'json' | 'png' | 'zip') {
    const start = w
    if (busy || !start?.current || !canLeave()) return
    const { id, asset } = start.current.row
    if (type === 'json') return save(id + '.sprite.json', asset)
    try {
      const bytes = type === 'png' ? await encodePng(spritePixels(asset)) : await spriteArchive(asset)
      if (start === w)
        send(id + '.' + type, new Uint8Array(bytes), type === 'png' ? 'image/png' : 'application/zip')
    } catch (e) {
      if (start === w) fault(e)
    }
  }
  button('art-json').onclick = () => void exportSheet('json')
  button('art-png').onclick = () => void exportSheet('png')
  button('art-package').onclick = () => void exportSheet('zip')
}
