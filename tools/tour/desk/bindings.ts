/** @file 所有控制都在本页处理。表单、组合键和输入法不会进入游戏按键记录。 */
import { gameKey } from '../controls.ts'
import { optionalKeys, type Key, type Button } from '../plan.ts'
import type { Session } from './session.ts'
import { btn, el, idle } from './view.ts'

interface Hooks {
  active(): Session | undefined
  drop(file: File): void
  pause(): void
}

export function bindInput({ active, drop, pause }: Hooks) {
  const enabled = new Set<Key>()
  const group = el<HTMLFieldSetElement>('extra-keys')
  const choices = optionalKeys.map((k) => {
    const entry = document.createElement('button')
    entry.type = 'button'
    entry.textContent = k
    entry.dataset.code = k
    entry.setAttribute('aria-pressed', 'false')
    entry.onclick = () => {
      if (!active() || active()?.live) return
      if (enabled.has(k)) enabled.delete(k)
      else enabled.add(k)
      entry.setAttribute('aria-pressed', String(enabled.has(k)))
      el('enabled').textContent = [...enabled].join(' ')
    }
    return entry
  })
  group.replaceChildren(...choices)
  const expanded = btn('touch')
  function toggle(open: boolean) {
    expanded.setAttribute('aria-expanded', String(open))
    el('pad').hidden = !open
  }
  toggle(matchMedia('(pointer:coarse)').matches)
  expanded.onclick = () => toggle(el('pad').hidden)
  const shortcuts: Record<string, string> = { F7: 'go', F8: 'mark', Period: 'single' }
  const typing = (e: KeyboardEvent) =>
    e.target instanceof HTMLElement &&
    (e.target.isContentEditable || e.target.matches('input,textarea,select'))
  window.addEventListener('keydown', (e) => {
    const s = active()
    if (!s || !idle() || typing(e) || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return
    if (Object.hasOwn(shortcuts, e.code)) {
      e.preventDefault()
      if (!e.repeat) btn(shortcuts[e.code]).click()
      return
    }
    if (!s.live) return
    const key = gameKey(e, enabled)
    if (!key) return
    if (
      (key === 'Space' || key === 'Enter' || key === 'NumpadEnter') &&
      e.target instanceof HTMLElement &&
      e.target.matches('button:focus-visible,summary:focus-visible,a:focus-visible')
    )
      return
    e.preventDefault()
    if (!e.repeat) s.input.press('key/' + e.code, key)
  })
  window.addEventListener('keyup', (e) => active()?.input.release('key/' + e.code))
  for (const item of document.querySelectorAll<HTMLButtonElement>('[data-input]')) {
    const release = (e: PointerEvent) => {
      active()?.input.release('touch/' + e.pointerId)
      delete item.dataset.on
    }
    item.onpointerdown = (e) => {
      if (!active()?.live) return
      e.preventDefault()
      item.setPointerCapture(e.pointerId)
      item.dataset.on = ''
      active()?.input.press('touch/' + e.pointerId, item.dataset.input as Key)
    }
    item.onpointerup = item.onlostpointercapture = item.onpointercancel = release
    item.oncontextmenu = (e) => e.preventDefault()
  }
  for (const item of document.querySelectorAll<HTMLButtonElement>('[data-game]')) {
    item.onclick = () => {
      active()?.button(item.dataset.game as Button)
      item.blur()
    }
  }
  window.addEventListener('blur', () => {
    // 点击临时播放器以恢复声音时，焦点会经过 iframe。
    if (document.activeElement instanceof HTMLIFrameElement) return
    pause()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  window.addEventListener('dragover', (e) => {
    e.preventDefault()
    if (idle() && !active()?.live) document.body.classList.add('over')
  })
  window.addEventListener('dragleave', () => document.body.classList.remove('over'))
  window.addEventListener('drop', (e) => {
    e.preventDefault()
    document.body.classList.remove('over')
    const file = e.dataTransfer?.files[0]
    if (file && !active()?.live && idle()) drop(file)
  })
  // 重播不改变录制者允许的按键集合。切换作品时清空，外部文件不能启用更多位置。
  return () => {
    enabled.clear()
    el('enabled').textContent = ''
    el<HTMLDetailsElement>('positions').open = false
    for (const entry of choices) entry.setAttribute('aria-pressed', 'false')
  }
}
