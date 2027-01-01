/** @file 取景里的交互中心。只检查当前地形，以免把另一个剧情分支的墙当作死路。 */
import { interactionPoint, Navigation, type Point, type Rect } from '../../engine/index.ts'
import { gardenSolids, gardenSize as unit } from '../../kit/index.ts'
import { patchKeys, cols, rows, composite, type PatchKey } from '../project/ground.ts'
import { travelArea, type Placement } from '../project/placement.ts'
import { footprint, type Piece } from '../project/pieces.ts'
import type { Board } from './board.ts'

type Preview = Pick<Board, 'matches'>
const active = (board: Preview) => new Set<PatchKey>(patchKeys.filter((k) => board.matches(k)))
/** @brief 引擎射线碰墙边也被阻挡。格角上的点要检查四格，不能只用向下取整。 */
export function covered(map: Placement, p: Piece, board: Preview) {
  if (p.act === 'idle' || p.sensor === 'event') return false
  const { x, y } = interactionPoint(p),
    area = travelArea(map)
  if (
    Math.hypot(
      Math.max(area.x - x, 0, x - area.x - area.w),
      Math.max(area.y - y, 0, y - area.y - area.h),
    ) > p.reach
  )
    return true
  if (!map.ground) return false
  const keys = active(board)
  for (let r = Math.max(0, Math.ceil(y / unit) - 1); r < rows && r * unit <= y; r++)
    for (let c = Math.max(0, Math.ceil(x / unit) - 1); c < cols && c * unit <= x; c++)
      if (gardenSolids.includes(composite(map.ground, r * cols + c, keys))) return true
  return false
}

/** @brief 在当前地形中寻找从出生点可达的最近格心。考虑本物件的占地，不猜测其他活动对象和事件。 */
export function suggestCenter(map: Placement, p: Piece, board: Preview): Point | undefined {
  const keys = active(board),
    target = interactionPoint(p)
  const solids: Rect[] = [],
    points: Point[] = []
  if (p.solid) {
    const box = footprint(p)
    solids.push({ ...box, x: p.x + box.x, y: p.y + box.y })
  }
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = c * unit,
        y = r * unit
      if (map.ground && gardenSolids.includes(composite(map.ground, r * cols + c, keys)))
        solids.push({ x, y, w: unit, h: unit })
      else points.push({ x: x + unit / 2, y: y + unit / 2 })
    }
  const nav = new Navigation({ bounds: travelArea(map), solids })
  const distance = ({ x, y }: Point) => (x - target.x) ** 2 + (y - target.y) ** 2
  return points
    .sort((a, b) => distance(a) - distance(b))
    .find((point) => nav.walkable(point) && nav.reachable(map.spawn, point))
}
