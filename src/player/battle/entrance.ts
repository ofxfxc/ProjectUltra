/** @file 进出敌方回合。边框、残影和灵魂路径只按时钟采样，掉帧不改变模拟状态。 */
import type { Arena, Point, WaveFrame } from '../../engine/index.ts'
import { soulColors } from '../arena/abilities.ts'
import { heart, soulAngle } from '../arena/view.ts'
import { frame, stamp, type Ink } from '../paint.ts'

/** @brief 敌人让出场地时的加减速曲线。 */
export function ease(t: number) {
  return t * t * (3 - 2 * t)
}

/** @brief 灵魂从队员胸口移至真实出生点。离场逆向回收，支持起始点偏心和转动的边界。 */
export function entrance(c: Ink, a: Arena, p: WaveFrame, from: Point) {
  const { left, right, top, bottom, rotation } = a.board.current
  const w = right - left,
    h = bottom - top,
    x = left + w * 0.5,
    y = top + h * 0.5
  const dir = p.phase === 'enter' ? 1 : -1
  const aim = a.board.screen(a)
  c.save()
  c.translate(x, y)
  for (let i = 4; i >= 0; i--) {
    const u = p.open - (dir * i) / 16
    if (u <= 0 || u > 1) continue
    c.save()
    const angle = rotation + dir * Math.PI * (1 - u)
    const extent = Math.abs((w + 14) * Math.sin(angle)) + Math.abs((h + 14) * Math.cos(angle))
    // 旋转中避免上下角被队伍面板切掉。自定义超大舞台在最后一帧回到作者的尺寸。
    const full = Math.abs((w + 14) * Math.sin(rotation)) + Math.abs((h + 14) * Math.cos(rotation))
    const room = Math.max(full, 2 * Math.min(y - 1, 270 - y))
    const size = Math.min(u, room / extent)
    c.rotate(angle)
    c.scale(size, size)
    const edge = i === 0 && p.open > 0.9 ? '#fff' : '#36ff62'
    if (i) {
      c.globalAlpha = (5 - i) * 0.104
      c.lineWidth = 3
      c.strokeStyle = edge
      c.strokeRect(-w / 2 - 2.5, -h / 2 - 2.5, w + 5, h + 5)
    } else {
      c.globalAlpha = 0.58 + 0.42 * u
      frame(c, -w / 2 - 7, -h / 2 - 7, w + 14, h + 14, '#000', '#000', 2)
      frame(c, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, edge, '#000', 5)
    }
    c.restore()
  }
  c.restore()
  for (let i = 5; i >= 0; i--) {
    const u = p.open - (dir * i) / 24
    if (u < 0 || u > 1) continue
    const t = ease(u)
    c.save()
    c.globalAlpha = i === 0 ? 1 : (6 - i) * 0.082
    const arc = Math.sin(Math.PI * t) * (dir === 1 ? -48 : 28)
    c.translate(
      Math.round(from.x + (aim.x - from.x) * t),
      Math.round(from.y + (aim.y - from.y) * t + arc),
    )
    c.rotate((rotation + soulAngle(a)) * t)
    stamp(c, heart, -9, -8, 2, u < 0.54 ? soulColors.free : u < 0.64 ? '#fff' : soulColors[a.mode])
    c.restore()
  }
}
