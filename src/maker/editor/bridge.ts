/** @file 新门另一侧的起始房间。地形由普通画笔组成，之后可以逐格绘制或整张更换。 */
import { gardenId, type GardenTile } from '../../kit/index.ts'
import { blankGround, cols, rows } from '../project/ground.ts'

/** @brief 悬在水上的短廊。上下沿的灯跳过中央通路，为后续连门保留空间。 */
export function gallery() {
  const g = blankGround()
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = Math.min(x, cols - 1 - x)
      const j = Math.abs(9 - y)
      const put = (kind: GardenTile, solid = false) => {
        g.base[y * cols + x] = gardenId(kind, solid)
      }
      if (y <= 2 || i < 2 || j > 6) {
        put('deep', true)
        continue
      }
      if (i === 2 || j === 6 || (i < 5 && j > 3)) {
        put(i === 4 && j === 5 ? 'glass' : 'pool', true)
        continue
      }
      if (j === 5 || i === 3 || (i === 4 && j >= 3)) {
        put(i === 6 || i === 11 || i === 15 ? 'light' : y < 9 ? 'wall' : 'rail', true)
        continue
      }
      if (i === 4 || j === 4) {
        put(i % 5 === 0 ? 'bloom' : 'grass')
        continue
      }
      if (j === 3) {
        put(i === 9 || i === 14 ? 'star' : 'brass')
        continue
      }
      if (i === 5 || j === 2) {
        put((x + y) % 4 === 1 ? 'glass' : 'marble')
        continue
      }
      if (i === 7 || i === 13) put(j === 0 ? 'light' : 'brass')
      else if (i === 15) put(j === 0 ? 'star' : 'glass')
      else put('slate')
    }
  return g
}
