/** @file 无下载权限时可手动传递 JSON。既不访问系统剪贴板，也不主动保留上次的文本。 */
import { saveFileLimit } from 'project-ultra'

const field = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

/** @brief 文件、粘贴、复制三种状态互斥。切换时作废异步文件请求和待确认的进度。 */
export function saveText(
  tr: (key: string) => string,
  changed: (hint: string) => void,
  inspect: (json: string) => void,
) {
  const file = field<HTMLButtonElement>('use-file')
  const text = field<HTMLButtonElement>('use-text')
  const input = field<HTMLTextAreaElement>('carry-save')
  const check = field<HTMLButtonElement>('check-text')
  const mark = field<HTMLButtonElement>('select-text')
  const reset = field<HTMLButtonElement>('clear-text')
  const choose = field<HTMLButtonElement>('choose-file')
  const panel = field('text-backup')
  const heading = field('backup-heading')
  // 超长粘贴仍会触发超限提示，避免截成刚好可读的另一份存档。引擎还会核对 UTF-8 字节数。
  input.maxLength = saveFileLimit + 1

  function showInput() {
    // 让输入框上方的提示同时可见，尤其是在窄屏上从下面的备份按钮返回时。
    const page = field('files')
    page.scrollTop = Math.max(0, input.offsetTop + input.offsetHeight + 12 - page.clientHeight)
  }
  function select() {
    input.focus()
    input.select()
    input.scrollTop = 0
    showInput()
  }
  function mode(toText: boolean, output?: string) {
    const copy = output !== undefined
    input.value = output ?? ''
    input.readOnly = copy
    panel.hidden = !toText
    choose.hidden = toText
    file.setAttribute('aria-pressed', String(!toText))
    text.setAttribute('aria-pressed', String(toText))
    mark.hidden = !copy
    check.hidden = copy
    check.disabled = true
    heading.textContent = tr(toText ? 'write' : 'backup')
    changed(!toText ? 'ready' : copy ? 'copy' : 'paste')
  }
  function blank() {
    mode(true)
    input.focus()
    showInput()
  }
  file.onclick = () => {
    if (!panel.hidden) mode(false)
  }
  text.onclick = () => {
    if (panel.hidden) blank()
    else input.focus()
  }
  input.oninput = () => {
    if (panel.hidden || input.readOnly) return
    check.disabled = !input.value.length
    changed('paste')
  }
  check.onclick = () => {
    if (panel.hidden || input.readOnly || !input.value.length) return
    changed('paste')
    inspect(input.value)
  }
  mark.onclick = select
  reset.onclick = blank
  return {
    get active() {
      return !panel.hidden
    },
    reset: () => mode(false),
    cancel: () => (panel.hidden ? choose.focus() : blank()),
    copy(json: string) {
      mode(true, json)
      select()
    },
  }
}
