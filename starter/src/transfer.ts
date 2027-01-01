/** @file 导入一份进度前先显示角色与地图摘要。下载中的文件不含其他槽位，读取过程不会写入浏览器存储。 */
import { readSaveFile, writeSaveFile, saveFileLimit } from 'project-ultra'
import type { Player } from 'project-ultra/player'
import { saveText } from './save-text.ts'
import { modal } from './dialog.ts'

const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const pad = (x: number) => String(x + 1).padStart(2, '0')

/** @brief 标题的读档页和单槽版页眉使用同一个窗口。选择新文件、取消或离开窗口时作废旧读取请求。 */
export function mountFiles(p: Player, direct: boolean) {
  const page = element<HTMLDialogElement>('files')
  const button = element<HTMLButtonElement>('migrate')
  const pick = element<HTMLInputElement>('pick-save')
  const confirm = element<HTMLButtonElement>('load-file')
  const keep = element<HTMLButtonElement>('keep-game')
  const card = element('file-card')
  const summary = element('file-note')
  const status = element('file-status')
  const backups = element('backups')
  const choose = element<HTMLButtonElement>('choose-file')
  const show = modal(p, page, button)
  const tr = (key: string) => p.i18n.t('files.' + key)
  function note(key: string) {
    status.textContent = tr(key)
    const error = !['ready', 'reading', 'download', 'paste', 'copy'].includes(key)
    status.classList.toggle('error', error)
    if (page.open && (error || key === 'download')) status.scrollIntoView({ block: 'nearest' })
  }
  function name(id: string) {
    const key = 'map.' + id,
      value = p.i18n.t(key)
    return value === key ? id.slice(0, 120) : value
  }
  let generation = 0
  const text = saveText(tr, clear, preview)
  function clear(hint = text.active ? 'paste' : 'ready') {
    generation++
    confirm.onclick = null
    pick.value = ''
    card.hidden = true
    summary.textContent = ''
    note(hint)
  }
  function backup(slot?: number) {
    clear()
    const result = writeSaveFile(p.game, slot)
    if (result.state !== 'ready') return note(result.state)
    if (text.active) return text.copy(result.json)
    try {
      const a = document.createElement('a')
      const url = URL.createObjectURL(new Blob([result.json], { type: 'application/json' }))
      try {
        a.href = url
        const base = p.game.project.id.replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 58)
        a.download = 'Save-' + base + '-' + (slot === undefined ? 'current' : pad(slot)) + '.json'
        document.body.append(a)
        a.click()
        note('download')
      } finally {
        a.remove()
        setTimeout(() => URL.revokeObjectURL(url), 30000)
      }
    } catch {
      note('unavailable')
    }
  }
  function add(label: string, slot?: number) {
    const b = document.createElement('button')
    b.textContent = label
    b.dataset.backup = slot === undefined ? 'current' : String(slot)
    b.onclick = () => backup(slot)
    backups.append(b)
  }
  function open(live = true) {
    if (page.open) return
    text.reset()
    backups.replaceChildren()
    if (live) add(tr('now'))
    const saves = p.game.checkpoints
    for (let slot = 0; slot < saves.count; slot++) {
      const f = saves.inspect(slot)
      if (f.state === 'ready')
        add(p.i18n.t('title.file', { slot: pad(slot) }) + ' · ' + name(f.room), slot)
    }
    if (!backups.childElementCount) backups.textContent = tr('empty')
    show()
  }
  function update() {
    button.title = tr('name')
    button.setAttribute('aria-label', button.title)
  }
  button.hidden = !direct
  button.onclick = () => open()
  page.addEventListener('close', () => {
    if (!page.open) text.reset()
  })
  keep.onclick = () => {
    clear()
    text.cancel()
  }
  choose.onclick = () => {
    clear()
    pick.click()
  }
  pick.onchange = async () => {
    if (text.active) {
      pick.value = ''
      return
    }
    const file = pick.files?.[0]
    clear()
    if (!file || !page.open) return
    if (file.size > saveFileLimit) return note('size')
    const game = p.game,
      n = generation,
      scene = game.world.scene
    const current = () => page.open && n === generation && !p.signal.aborted
    note('reading')
    try {
      const raw = await file.arrayBuffer()
      if (!current()) return
      if (p.game !== game || scene.disposed) return note('stale')
      preview(new TextDecoder('utf-8', { fatal: true }).decode(raw))
    } catch {
      if (current()) note('invalid')
    }
  }
  function preview(json: string) {
    if (!page.open || p.signal.aborted) return
    const n = generation
    const current = () => page.open && n === generation && !p.signal.aborted
    const view = readSaveFile(p.game, json)
    if (view.state !== 'ready') return note(view.state)
    const { room, hp, gold } = view.info
    summary.textContent = [
      name(room),
      p.i18n.t('title.HP') + ' ' + hp.slice(0, 8).join(' / '),
      gold + ' G',
    ].join('   ')
    status.textContent = ''
    card.hidden = false
    keep.focus()
    confirm.onclick = () => {
      if (!current()) return
      try {
        const state = view.load(p)
        if (state === 'loaded') {
          page.close()
          return
        }
        clear()
        note(state)
      } catch {
        clear()
        note('invalid')
      }
      if (text.active) element('carry-save').focus()
      else choose.focus()
    }
  }
  p.signal.addEventListener('abort', () => text.reset(), { once: true })
  return { open, update }
}
