/** @file 月池庭院是普通的地面数据，删除或改画每一格都不依赖模板身份。 */
import { scenery, districts, type District } from '../project/atlas.ts'
import { castRules } from '../project/members.ts'
import { gardenId, gardenSolids, type GardenTile } from '../../kit/index.ts'
import { blankGround, cols, rows, underFoot, size, type Ground } from '../project/ground.ts'
import { mapLimits, targets, type Placement } from '../project/placement.ts'
import type { Draft } from '../project/draft.ts'
import { channels, type Channel } from '../project/signals.ts'
import { sends, watches } from './board.ts'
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
  const assigned = new Set<Channel>()
  for (const g of d.lineups ?? []) {
    for (const table of [g.settlement, ...Object.values(g.payouts ?? {})]) {
      for (const payment of Object.values(table ?? {}))
        if (payment.signal) assigned.add(payment.signal.channel)
    }
  }
  for (const binding of Object.values(d.art?.bindings ?? {})) {
    for (const route of binding.routes ?? []) {
      for (const name of [route.input, route.until, ...(route.outputs ?? []).map((o) => o.signal)]) {
        if (name?.startsWith('switch/')) assigned.add(name.split('/')[1] as Channel)
      }
    }
  }
  return [...channels.slice(0, 8).reverse(), ...channels.slice(8).reverse()].find(
    (c) =>
      !assigned.has(c) &&
      !scenery(d).some((p) => watches(p, c) || p.route?.require === c || sends(p, c)) &&
      !districts(d).some(
        ([, page]) =>
          page.climate?.some((row) => row.when === c) ||
          page.lens?.shots.some((row) => row.when === c) ||
          page.logic?.some(
            (row) =>
              row.tests.some((t) => t.type === 'gate' && t.key === c) ||
              row.actions.some((t) => t.type === 'wire' && t.channel === c),
          ) ||
          page.map.ground?.layers[c] ||
          page.map.ground?.plates.some((p) => p.channel === c),
      ) &&
      !castRules(d).some((r) => r.send?.channel === c || r.tests.some((t) => t.fact === 'wire' + c)),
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
  return [...targets.map((k) => d.map[k]), ...(d.pieces ?? [])].every(
    ({ x, y }) =>
      x >= mapLimits.x[0] && x <= mapLimits.x[1] && y >= mapLimits.y[0] && y <= mapLimits.y[1],
  )
}
