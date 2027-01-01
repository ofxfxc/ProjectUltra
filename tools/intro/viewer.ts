/** @file 导览与原样嵌入的游戏、编辑器之间的少量交互。页面关闭后停止帧循环和声音。 */
import { unpack, save, type Page } from './archive.ts'
import { copy, type Language } from './text.ts'

/** @brief 使用子页自带的语言选项，保留子页自己的存档、键位和触屏偏好。 */
function connect(frame: HTMLIFrameElement, page: Page, language?: Language) {
  const doc = frame.contentDocument
  if (!doc) return
  const ready = () => {
    if (!frame.isConnected || !frame.closest('dialog[open]')) return
    const select = doc.querySelector<HTMLSelectElement>(page === 'maker' ? '#lang' : 'header select')
    if (
      language &&
      select &&
      select.value !== language &&
      Array.from(select.options).some((o) => o.value === language)
    ) {
      select.value = language
      select.dispatchEvent(new Event('change', { bubbles: true }))
    }
    if (page === 'game') {
      frame.focus({ preventScroll: true })
      frame.contentWindow?.focus()
    }
  }
  if (doc.documentElement.dataset.boot !== 'loading') return ready()
  const wake = new MutationObserver(() => {
    if (doc.documentElement.dataset.boot === 'loading') return
    wake.disconnect()
    ready()
  })
  wake.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-boot'] })
}

/** @brief 全屏子页共用同一组返回、下载操作。用户未指定语言时沿用游戏先前保存的语言。 */
export function viewer(dialog: HTMLDialogElement, language: () => Language, selected: () => boolean) {
  let frame: HTMLIFrameElement | undefined
  let active: Page | undefined
  const back = dialog.querySelector<HTMLButtonElement>('#back')!
  const download = dialog.querySelector<HTMLButtonElement>('#save')!
  function leave(event: Event) {
    event.preventDefault()
    if (!dialog.open) return
    if (
      active === 'maker' &&
      frame?.contentDocument?.querySelector('#cache-rescue:not([hidden])') &&
      !window.confirm(copy[language()].ask)
    )
      return
    dialog.close()
  }
  back.onclick = leave
  dialog.addEventListener('cancel', leave)
  dialog.addEventListener('close', () => {
    if (dialog.open) return
    frame?.remove()
    frame = undefined
    active = undefined
  })
  function read(page: Page) {
    try {
      return unpack(page)
    } catch (error) {
      console.error(error)
      window.alert(copy[language()].corrupt)
    }
  }
  function keep(page: Page) {
    const file = read(page)
    if (file) save(file.file, file.data)
  }
  download.onclick = () => {
    if (active) keep(active)
  }
  function open(page: Page) {
    if (dialog.open) return
    const source = read(page)
    if (!source) return
    const lang = language()
    const t = copy[lang]
    const name = page === 'maker' ? t.editor : t.sample
    dialog.querySelector('#current')!.textContent = name
    download.querySelector('span')!.textContent = page === 'maker' ? t.keepMaker : t.keepPlayer
    frame?.remove()
    const child = document.createElement('iframe')
    frame = child
    active = page
    child.title = name
    child.allow = 'autoplay; fullscreen; gamepad'
    child.onload = () => {
      if (frame === child && dialog.open) connect(child, page, selected() ? lang : undefined)
    }
    child.srcdoc = new TextDecoder().decode(source.data)
    dialog.showModal()
    dialog.appendChild(child)
  }
  return { open, keep }
}
