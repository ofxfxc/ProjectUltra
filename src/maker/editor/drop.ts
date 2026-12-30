/** @file 外部文件拖放。仅传递单个 File，不读网页链接、文本选区、脚本或目录。 */
import { el } from './dom.ts'

/** @brief 复用文件选择器的读取与校验。拦截文件导航，避免浏览器离开当前草稿。 */
export function dropDraft(dialog: HTMLDialogElement, open: (file: File) => void, reject: () => void) {
  const blocked = () => dialog.open || !!document.querySelector('dialog[open]')
  const hint = el('drop-draft')
  let timer = 0
  function hide() {
    clearTimeout(timer)
    hint.hidden = true
  }
  document.addEventListener('dragover', (event) => {
    const data = event.dataTransfer
    if (!data?.types.includes('Files')) return
    event.preventDefault()
    data.dropEffect = blocked() ? 'none' : 'copy'
    if (blocked()) return
    hint.hidden = false
    clearTimeout(timer)
    // 在浏览器外取消拖放不一定会派发 dragend。
    timer = window.setTimeout(hide, 1800)
  })
  document.addEventListener('dragleave', (event) => {
    if (!event.relatedTarget) hide()
  })
  document.addEventListener('dragend', hide)
  window.addEventListener('blur', hide)
  document.addEventListener('drop', (event) => {
    hide()
    const data = event.dataTransfer
    if (!data?.types.includes('Files')) return
    event.preventDefault()
    if (blocked()) return
    const file = data.files.item(0)
    if (!file || data.files.length !== 1 || !/[.](?:html?|json)$/i.test(file.name)) {
      reject()
      return
    }
    open(file)
  })
}
