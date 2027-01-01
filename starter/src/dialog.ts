/** @file 浏览器对话框占用键盘和指针。关窗后恢复原暂停状态。 */
import type { Player } from 'project-ultra/player'

/** @brief 离开页面后不自动复玩。关闭按键不会传给对话框下面的剧情或战斗。 */
export function modal(p: Player, page: HTMLDialogElement, trigger: HTMLButtonElement) {
  let resume = false
  page.addEventListener(
    'close',
    () => {
      if (page.open) return
      p.input.suspend(false)
      p.pause(!resume || document.hidden || !!p.failure)
      trigger.blur()
    },
    { signal: p.signal },
  )
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) resume = false
    },
    { signal: p.signal },
  )
  return () => {
    if (page.open || p.signal.aborted) return
    resume = !p.paused
    page.showModal()
    p.input.suspend(true)
    p.pause(true)
    page.scrollTop = 0
  }
}
