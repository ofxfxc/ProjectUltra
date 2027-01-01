/** @file 录制界面。模板注释、游戏标题、状态及错误一律用纯文本节点输出。 */
import { type Label, t } from './locale.ts'
import { timecode } from '../report.ts'
import { type Button, maxFrames, maxShots } from '../plan.ts'
import type { Photo, Session } from './session.ts'
export const el = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E
export const field = (id: string) => el<HTMLInputElement>(id)
export const selector = (id: string) => el<HTMLSelectElement>(id)
export const dialog = (id: string) => el<HTMLDialogElement>(id)
export const btn = (id: string) => el<HTMLButtonElement>(id)
let last: { key: Label; detail: string; error: boolean } | undefined
export function status() {
  const line = el('message')
  line.classList.toggle('error', !!last?.error)
  line.textContent = last ? t(last.key) + last.detail : ''
}
export function show(key?: Label, error = false, detail = '') {
  last = key ? { key, detail, error } : undefined
  status()
}
const known: Record<string, Label> = {
  mismatch: 'mismatch',
  closed: 'script',
  file: 'unsupported',
  locale: 'noLocale',
  boot: 'script',
  dialog: 'modal',
  limit: 'limit',
  digest: 'secure',
  route: 'badRoute',
  timeout: 'script',
  required: 'required',
  shot: 'limit',
}
export function notice(e: unknown) {
  const detail = String(e instanceof Error ? e.message : e).slice(0, 360)
  if (detail === 'cancelled') show()
  else if (Object.hasOwn(known, detail)) show(known[detail], true)
  else show('error', true, ' · ' + detail)
}
export function idle() {
  return !document.querySelector('dialog[open]')
}
/** @brief 每帧只更新短标签，不重排缩略图或操作按钮。 */
export function position(s: Session) {
  for (const a of document.querySelectorAll<HTMLButtonElement>('[data-game]')) {
    const off = !s.live || !s.allowed.includes(a.dataset.game as Button)
    if (a.disabled !== off) a.disabled = off
  }
  const { frame, state } = s.current
  el('time').textContent = timecode(frame)
  const set = (id: string, value: string) => {
    const node = el(id)
    if (node.textContent !== value) node.textContent = value
  }
  set('position', state.room)
  set('scene', [state.stage, state.activity, state.focus].filter(Boolean).join(' / '))
  set('ticks', frame + 'f　·　' + s.tape.count + ' ' + t('steps'))
}
/** @brief 只有进入和离开录制状态时才变更允许的操作。 */
export function modes(s: Session | undefined) {
  const statusSlot = el(s ? 'feedback' : 'loading')
  const message = el('message')
  if (message.parentElement !== statusSlot) statusSlot.append(message)
  el('intro').hidden = !!s
  el('deck').hidden = !s
  document.body.classList.toggle('live', !!s?.live)
  if (!s) return
  const on = s.live,
    end = !on && s.stopped,
    empty = !s.tape.length
  const paused = el<HTMLImageElement>('paused')
  if (!on && s.still && paused.getAttribute('src') !== s.still) paused.src = s.still
  paused.hidden = on || !s.still
  const act = on ? 'pause' : empty ? 'go' : 'resume'
  el('phase').textContent = t(on ? 'running' : empty ? 'off' : 'paused')
  el('go-text').textContent = t(act)
  el('time').title = t('time')
  const full = s.tape.length >= maxFrames
  btn('go').disabled = end || (!on && full)
  btn('mark').disabled = end || (!on && (empty || s.tape.marked || s.tape.shots >= maxShots))
  btn('single').disabled = end || on || full
  btn('replay').disabled = empty || on
  btn('read').disabled = on
  btn('inspect').disabled = on
  btn('backup').disabled = on
  btn('book').disabled = empty || on
  btn('save').disabled = empty || on
  btn('reset').disabled = on
  btn('other').disabled = on
  el<HTMLFieldSetElement>('extra-keys').disabled = on
  field('name').disabled = on
  for (const a of document.querySelectorAll<HTMLButtonElement>('[data-input]')) a.disabled = !on
  for (const a of document.querySelectorAll<HTMLButtonElement>('.photo button')) a.disabled = on
  position(s)
}

export function gallery(s: Session, edit: (p: Photo) => void, jump: (p: Photo) => void) {
  const dest = el('photos')
  dest.replaceChildren()
  el('counts').textContent = String(s.shots.length) + ' / ' + maxShots
  if (!s.shots.length) {
    const p = document.createElement('p')
    p.textContent = t('empty')
    p.className = 'fine'
    dest.append(p)
  }
  const button = (key: Label, fn: () => void) => {
    const a = document.createElement('button')
    a.textContent = t(key)
    a.onclick = fn
    a.disabled = s.live
    return a
  }
  for (const photo of s.shots.slice().reverse()) {
    const block = document.createElement('section'),
      box = document.createElement('div')
    const img = document.createElement('img'),
      title = document.createElement('b'),
      when = document.createElement('time')
    const open = button('edit', () => edit(photo))
    block.className = 'photo'
    img.src = photo.png
    img.alt = photo.shot
    img.width = 768
    img.height = 432
    img.loading = 'lazy'
    open.replaceChildren(img)
    when.textContent = timecode(photo.frame)
    title.textContent = photo.shot
    box.append(when, title)
    const actions = document.createElement('div')
    actions.className = 'actions'
    actions.append(
      button('edit', () => edit(photo)),
      button('retake', () => jump(photo)),
    )
    block.append(open, box, actions)
    dest.append(block)
  }
}
export function confirmReset() {
  const box = dialog('prompt')
  return new Promise<boolean>((ok) => {
    box.returnValue = ''
    box.addEventListener('close', () => ok(box.returnValue === 'yes'), { once: true })
    box.showModal()
  })
}
