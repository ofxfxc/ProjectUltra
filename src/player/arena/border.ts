/** @file 同一份局部顶点同时用于入场、战斗边框、批量弹体与灵魂裁剪。 */
import type { Board, Outline } from '../../engine/index.ts'
import { frame, type Ink } from '../paint.ts'

/** @brief 追踪未旋转的边界。绘图前后由调用者控制变换与裁剪。 */
export function traceBoundary(c: Ink, board: Board) {
  const { left, top, right, bottom } = board.current
  c.beginPath()
  if (board.outline) polygon(c, board.outline)
  else c.rect(left, top, right - left, bottom - top)
}

function polygon(c: Ink, outline: Outline) {
  c.moveTo(outline[0].x, outline[0].y)
  for (let i = 1; i < outline.length; i++) c.lineTo(outline[i].x, outline[i].y)
  c.closePath()
}

/** @internal 仅向外描边，内部填充严格抵达物理边界。 */
export function shell(c: Ink, board: Board, edge: string, ghost = false) {
  const { left, top, right, bottom } = board.current
  const w = right - left,
    h = bottom - top
  if (!board.outline) {
    if (ghost) {
      c.lineWidth = 3
      c.strokeStyle = edge
      c.strokeRect(left - 2.5, top - 2.5, w + 5, h + 5)
    } else {
      frame(c, left - 7, top - 7, w + 14, h + 14, '#000', '#000', 2)
      frame(c, left - 5, top - 5, w + 10, h + 10, edge, '#000', 5)
    }
    return
  }
  c.save()
  traceBoundary(c, board)
  c.lineJoin = 'round'
  if (!ghost) {
    c.strokeStyle = '#000'
    c.lineWidth = 14
    c.stroke()
  }
  c.lineWidth = ghost ? 3 : 10
  c.strokeStyle = edge
  c.stroke()
  if (!ghost) {
    c.fillStyle = '#000'
    c.fill()
  }
  c.restore()
}
