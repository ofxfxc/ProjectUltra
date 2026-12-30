/** @file 月池庭院是普通的地面数据，删除或改画每一格都不依赖模板身份。 */
import type { District } from '../project/atlas.ts'
import { wiring, occupied } from './wiring/catalog.ts'
import { gardenId, gardenSolids, type GardenTile } from '../../kit/index.ts'
import { blankGround, cols, rows, underFoot, size, type Ground } from '../project/ground.ts'
import { mapLimits, targets, type Placement } from '../project/placement.ts'
import type { Draft } from '../project/draft.ts'
import { channels, type Channel } from '../project/signals.ts'
import { usualWall } from './floor-brush.ts'

const tiles: Record<string, GardenTile> = {
  '.': 'slate',
  '#': 'marble',
  g: 'grass',
  f: 'bloom',
  '=': 'wood',
  b: 'brass',
  '*': 'star',
  '~': 'pool',
  _: 'deep',
  w: 'wall',
  h: 'hedge',
  ',': 'petals',
  p: 'switch',
  o: 'light',
}

const court = [
  '________________________________',
  '_____________~~~~~~_____________',
  '___~~~~~__~~wbhhhhbw~~__~~~~~___',
  '__~whhhhw~~wbfggggfbw~~whhhhw~__',
  '__~wfgfgw~~w#.#oo#.#w~~wggffw~__',
  '__~wggggw~~w#.b##b.#w~~wggggw~__',
  '__~~w==w~~~w##.**.##w~~~w==w~~__',
  '___~~==~~~~~ww====ww~~~~~==~~___',
  '___~~==~~~~~~~====~~~~~~~==~~___',
  '___~~==~~~~~~~====~~~~~~~==~~___',
  '_~~~w==wwwwwwb====bwwwwww==w~~~_',
  '_~wfg.gfg.gf..####..fg.gfg.gfw~_',
  '_~wf,.....,..b####b..,.....,fw~_',
  '_~wg....,,..................gw~_',
  '_~wp..........####..........pw~_',
  '_~wgggf....gf.#**#.fg....fgggw~_',
  '_~~whhhhhhhhhb####bhhhhhhhhhw~~_',
  '___~~~~~~~~~~~====~~~~~~~~~~~___',
]

/** @brief 优先使用 H，绝不复用现有物件或战斗规则的通道。保留早期作品的 H 至 A 次序，其次在 P 至 I 中寻找。 */
export function spareWire(d: Draft) {
  const catalog = wiring(d)
  return [...channels.slice(0, 8).reverse(), ...channels.slice(8).reverse()].find(
    (key) => !d.channelNames?.[key] && !occupied(catalog[key]),
  )
}

/** @brief 在两处侧岸放入可接通中央木桥的踏板。保护作者原有的出发点和向导。 */
export function moonCourt(map: Placement, channel?: Channel): Ground {
  if (court.length !== rows || court.some((line) => line.length !== cols))
    throw new RangeError('floor.court')
  const g = blankGround()
  const lit = Array<number>(size).fill(0)
  for (let cell = 0; cell < size; cell++) {
    const row = Math.floor(cell / cols),
      col = cell % cols
    const tile = tiles[court[row][col]]
    const bridge = channel && row >= 8 && row <= 9 && col >= 14 && col <= 17
    let id = bridge ? gardenId('pool', true) : gardenId(tile, usualWall(tile))
    if (
      gardenSolids.includes(id) &&
      (underFoot(cell, map.spawn) || (map.guide !== false && underFoot(cell, map.post)))
    )
      id = gardenId('slate')
    g.base[cell] = id
    if (bridge) lit[cell] = gardenId('wood')
    if (channel && tile === 'switch') {
      g.plates.push({ cell, edge: 'enter', write: 'on', channel })
      lit[cell] = gardenId('light')
    }
  }
  if (channel) g.layers[channel] = lit
  return g
}

/** @brief 回到旧码头前先检查范围，绝不自动挪动已有角色和隐藏物。 */
export function fitsPier(d: District) {
  return [
    ...targets.map((k) => d.map[k]),
    ...(d.pieces ?? []),
    ...(d.paths?.flatMap((r) => r.points) ?? []),
  ].every(
    ({ x, y }) =>
      x >= mapLimits.x[0] && x <= mapLimits.x[1] && y >= mapLimits.y[0] && y <= mapLimits.y[1],
  )
}
