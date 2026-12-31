/** @file 各编辑面板共享的小控件。文本只写入安全的 DOM 属性，长选项保留完整提示。 */
import { hint } from './dom.ts'

export function part<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text) node.textContent = text
  return node
}

export function keycap(label: string, title: string, run: () => void, disabled = false) {
  const node = part('button', '', label)
  hint(node, title)
  node.disabled = disabled
  node.onclick = run
  return node
}

export type Bounds = readonly [number, number]
/** @brief 允许输入中间态。超出范围时保留上次提交，失焦后恢复合法显示。 */
export function numberControl(
  node: HTMLInputElement,
  initial: number,
  bounds: Bounds,
  write: (v: number) => void,
  finish: () => void,
  valid: (n: number) => boolean = () => true,
) {
  node.type = 'number'
  node.inputMode = 'numeric'
  node.min = String(bounds[0])
  node.max = String(bounds[1])
  node.value = String(initial)
  node.removeAttribute('aria-invalid')
  let last = initial
  node.oninput = () => {
    const n = node.valueAsNumber
    const ok = node.validity.valid && Number.isSafeInteger(n) && valid(n)
    node.setAttribute('aria-invalid', String(!ok))
    if (ok) {
      write(n)
      last = n
    }
  }
  node.onblur = () => {
    node.value = String(last)
    node.removeAttribute('aria-invalid')
    finish()
  }
}
