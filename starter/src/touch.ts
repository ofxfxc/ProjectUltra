/** @file 标题页与无标题单页共享同一套触控。 */
import { bindTouchChoice, bindTouchControls, type Player } from 'project-ultra/player'

/** @brief 有标题时复用操作设置。直接开场的作品把切换入口放在操作键上方。 */
export function bindControls(player: Player, hasProfile: boolean) {
  const pad = document.getElementById('directions')!
  const choice = document.querySelector<HTMLSelectElement>('#touch-layout')!
  if (hasProfile) choice.remove()
  else {
    bindTouchChoice(player, choice)
    choice.hidden = false
  }
  return bindTouchControls(player, pad, document.querySelectorAll<HTMLElement>('[data-key]'))
}
