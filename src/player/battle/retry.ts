import type { Encounter, Point } from '../../engine/index.ts'
import { frame, text, type Ink } from '../paint.ts'

/** @brief 触控与绘制共用重试选项的几何位置。 */
function choices(b: Encounter) {
  const options = b.aid ? ['ok', 'menu', 'back'] : ['ok', 'back']
  const w = 720 / options.length
  return options.map((action, i) => ({ action, x: 24 + i * w, w }))
}

/** @brief 点按按钮才提交，避免弹幕结束时误触重开。 */
export function retryAction(b: Encounter, p: Point) {
  if (p.y < 379 || p.y >= 425) return
  return choices(b).find((r) => p.x >= r.x && p.x < r.x + r.w)?.action
}

/** @brief 结算面板说明装备、补给和本次援助的去向。 */
export function drawRetry(c: Ink, b: Encounter) {
  const tr = b.i18n
  text(c, tr.t('ui.attempt', { n: b.attempt }), 384, 84, 18, '#eee1ff')
  const hint = b.aid ? tr.resolve(b.aid.hint) : tr.t('ui.inventory')
  c.fillStyle = '#000b'
  c.fillRect(30, 158, 708, 38)
  text(c, hint, 384, 177, 20, b.aid ? '#78f9dd' : '#e4d4ff', 'center', 675)
  for (const { x, w, action } of choices(b)) {
    const color = action === 'ok' ? '#ffda5b' : action === 'menu' ? '#76fbc4' : '#fff'
    frame(c, x + 4, 382, w - 8, 37, color, '#000')
    text(c, tr.t('retry.' + action), x + w / 2, 401, 18, color, 'center', w - 20)
  }
}
