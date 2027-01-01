/** @file 随游戏内嵌的署名和许可。保留进入前的暂停状态，读完以后不会把关闭按键传给战斗。 */
import { modal } from './dialog.ts'
import type { Player } from 'project-ultra/player'

/** @brief 按需查看引擎、字体与作品的声明。内容已经在构建时作为纯文本写入页面。 */
export function mountCredits(p: Player) {
  const open = document.querySelector<HTMLButtonElement>('#about')!
  const page = document.querySelector<HTMLDialogElement>('#credits')!
  const versions = Array.from(page.querySelectorAll<HTMLElement>('#bylines pre'))
  open.onclick = modal(p, page, open)
  return () => {
    const title = p.i18n.t('aboutTitle')
    const active = versions.find((box) => box.lang === p.i18n.locale) ?? versions[0]
    for (const box of versions) box.hidden = box !== active
    open.title = title
    open.setAttribute('aria-label', title)
  }
}
