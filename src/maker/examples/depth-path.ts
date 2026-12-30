/** @file 四层的地砖。每层都可以单独用地形编辑器或 Tiled 修改。 */
import { gardenId, type GardenTile } from '../../kit/index.ts'
import { blankGround, cols, rows, size, type PatchKey } from '../project/ground.ts'
import { originalMap, type Placement } from '../project/placement.ts'

/** @brief 观测廊的玻璃地面和通行性由同一张覆写层控制。 */
export function level(floor: number): Placement {
  const g = blankGround()
  const put = (x: number, y: number, k: GardenTile, blocked = false, layer?: PatchKey) => {
    const cells = layer ? (g.layers[layer] ??= Array<number>(size).fill(0)) : g.base
    cells[x + y * cols] = gardenId(k, blocked)
  }
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = Math.min(x, cols - 1 - x)
      if (y <= 8 || y === 17 || !i) {
        put(x, y, 'deep', true)
        continue
      }
      if (y === 9) {
        put(x, y, x % 5 === 3 ? 'light' : 'wall', true)
        continue
      }
      if (y === 16) {
        put(x, y, floor === 3 ? 'pool' : 'deep', true)
        continue
      }
      if (y === 15) {
        put(x, y, i % 6 === 3 ? 'light' : 'rail', true)
        continue
      }
      if (i === 1) {
        put(x, y, 'rail', true)
        continue
      }
      const path = y > 10 && y < 14
      let grain: GardenTile = floor === 3 ? 'wood' : floor === 2 ? 'marble' : 'slate'
      if (floor === 0) {
        if (i === 6 || i === 12) grain = y === 12 ? 'star' : 'brass'
        if (!path) grain = i % 3 ? 'slate' : 'glass'
      }
      if (floor === 1) {
        if (!path) grain = i % 5 === 2 ? 'glass' : 'slate'
        else if (y === 12 && i >= 5) grain = i % 2 ? 'brass' : 'marble'
      }
      if (floor === 2) {
        if (!path) grain = 'wood'
        if (i === 6 || i === 12) grain = y === 12 ? 'light' : 'brass'
        if (i > 12) grain = 'slate'
      }
      if (floor === 3) {
        if (!path) grain = i % 4 === 2 ? 'bloom' : 'grass'
        if (i === 6 || i === 11) grain = path ? 'marble' : 'bloom'
      }
      put(x, y, grain)
      if (!path && i >= 4) {
        put(x, y, i % 4 === 0 ? 'light' : 'petals', false, 'safe')
        put(x, y, 'slate', false, 'quiet')
      }
      if (y === 12 && i >= 4 && x % 4 === 1 && !(floor === 1 && x >= 14 && x < 19))
        put(x, y, 'star', false, 'D')
    }
  if (floor === 1) {
    // 走廊是一座断桥。桥面两端的踏板都可以启动它，初次从右侧试玩也有出路。
    for (let y = 9; y <= 15; y++)
      for (let x = 14; x < 19; x++) {
        put(x, y, (y + x) % 4 === 0 ? 'pool' : 'deep', true)
        put(x, y, y === 10 || y === 14 ? 'rail' : y === 12 ? 'brass' : 'glass', y < 11 || y > 13, 'B')
        if (y === 10 || y === 14) {
          put(x, y, 'light', true, 'safe')
          put(x, y, 'rail', true, 'quiet')
        }
        if (y === 9 || y === 15) put(x, y, 'deep', true, 'B')
      }
    for (const x of [10, 22]) {
      put(x, 12, 'switch')
      put(x, 12, 'light', false, 'B')
      g.plates.push({ cell: x + 12 * cols, edge: 'enter', channel: 'B', write: 'on' })
    }
  }
  return {
    ...originalMap(),
    guide: false,
    behavior: 'absent',
    ground: g,
    spawn: floor ? { x: 136, y: 300 } : { x: 384, y: 308 },
    facing: floor ? 'right' : 'up',
  }
}
