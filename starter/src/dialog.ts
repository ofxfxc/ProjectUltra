/** @file 每个浏览器对话框独立持有暂停。恢复时尊重后台暂停、断点和其它宿主。 */
import type { Player } from 'project-ultra/player'

/** @brief 关窗后归还本次输入。浏览器延迟分发的 close 不能解除刚打开的对话框。 */
export function modal(p: Player, page: HTMLDialogElement, trigger: HTMLButtonElement) {
  let release: (() => void) | undefined
  // 嵌入页面即使允许脚本也可能禁止表单提交。关闭对话框不需要宿主授予表单权限。
  page.addEventListener(
    'click',
    (e) => {
      if (e.target instanceof Element && e.target.closest('button[data-dismiss]')) page.close()
    },
    { signal: p.signal },
  )
  page.addEventListener(
    'close',
    () => {
      if (page.open) return
      release?.()
      release = undefined
      trigger.blur()
    },
    { signal: p.signal },
  )
  return () => {
    if (page.open || p.signal.aborted) return
    page.showModal()
    release ??= p.suspend('dialog/' + (page.id || 'window'))
    page.scrollTop = 0
  }
}
