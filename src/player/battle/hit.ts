/** @file 菜单附加操作的命中与绘制共用一份几何。目标行和作者移动后的选项始终优先。 */
import { dockHit } from '../guide/button.ts'
import type { Encounter, MenuButton, Point, Rect } from '../../engine/index.ts'

/** @brief 数字表示当前选项索引，字符串表示翻页或退回操作。 */
export type MenuHit = number | 'previous' | 'next' | 'back' | 'menu'
type Tool = Rect & { action: Exclude<MenuHit, number>; label: string }

export function targetTools(b: Encounter, button: MenuButton): Tool[] {
  const x = button.x + 3,
    y = button.y - 17
  if (y < 0 || button.w < 84) return []
  const tools: Tool[] = [{ x, y, w: 76, h: 17, action: 'back', label: b.i18n.t('ui.back') }]
  const pages = Math.ceil(b.options.length / b.pageSize)
  if (pages > 1 && button.w >= 315) {
    tools.push({ x: x + 78, y, w: 32, h: 17, action: 'previous', label: '◀' })
    tools.push({ x: x + 110, y, w: 55, h: 17, action: 'next', label: b.page + 1 + '/' + pages + ' ▶' })
  }
  return tools
}

/** @brief 用逻辑屏幕像素解析一次指针命中。无命中返回 undefined，不执行指令。 */
export function menuHit(b: Encounter, p: Point): MenuHit | undefined {
  const index = b.pick(p.x, p.y)
  if (index !== undefined) return index
  if (b.stage === 'target') {
    const first = b.buttons[0]
    if (first?.table && dockHit(b, first, p)) return 'menu'
    if (first?.table)
      return targetTools(b, first).find(
        (t) => p.x >= t.x && p.x < t.x + t.w && p.y >= t.y && p.y < t.y + t.h,
      )?.action
  }
  if (!b.options.length) return
  if (p.y >= 394 && p.x >= 488 && p.x < 652 && b.options.length > b.pageSize)
    return p.x < 570 ? 'previous' : 'next'
  if (p.y >= 389 && p.x >= 652 && (b.stage !== 'command' || b.combat.plans.length)) return 'back'
}
