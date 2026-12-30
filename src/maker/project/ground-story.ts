/** @file 将短篇地面编译成标准 TilePlane、条件改格规则和脚底事件。 */
import { district, type Atlas } from './atlas.ts'
import { bindTiles, type TilePlane, type TileRule, type Plugin } from '../../engine/index.ts'
import { gardenSolids, gardenSize } from '../../kit/index.ts'
import { sfx } from '../../player/index.ts'
import { cols, rows, groundLayer, patchKeys, type Ground, type PatchKey } from './ground.ts'
import { wire, send } from './signals.ts'

/** @brief 入口地图、试玩副本和独立工程使用同一套地形定义。 */
export function plane(ground: Ground): TilePlane {
  return {
    id: groundLayer,
    cols,
    rows,
    tileWidth: gardenSize,
    tileHeight: gardenSize,
    solid: gardenSolids,
    data: ground.base,
  }
}

export function gateName(key: PatchKey) {
  return key === 'done' || key === 'safe' || key === 'quiet' ? key : wire(key)
}

export function terrainRules(ground: Ground) {
  const rules: TileRule[] = []
  for (const key of patchKeys) {
    const layer = ground.layers[key]
    if (!layer) continue
    const edits = layer.flatMap((value, i) =>
      value ? [{ layer: groundLayer, col: i % cols, row: Math.floor(i / cols), value }] : [],
    )
    if (edits.length) rules.push({ requires: gateName(key), edits })
  }
  return rules
}

/** @brief 只在当前短篇的房间内监听。地面信号、物件与战斗共用 World 的进度。 */
export function groundStory(d: Atlas): Plugin {
  return {
    id: 'pier/ground',
    api: 1,
    setup(api) {
      api.forRooms(({ world, room }, scope) => {
        const ground = district(d, room.id)?.map.ground
        if (!ground) return
        const rules = terrainRules(ground)
        const pads = new Map(ground.plates.map((p) => [p.cell, p]))
        if (rules.length) bindTiles(scope, world, rules)
        for (const edge of ['enter', 'leave'] as const) {
          if (!ground.plates.some((p) => p.edge === edge)) continue
          scope.on(
            edge === 'enter' ? 'tile:enter' : 'tile:leave',
            ({ data: { cell } }) => {
              const p = pads.get(cell.row * cols + cell.col)
              if (!p || p.edge !== edge) return
              const old = world.has(wire(p.channel))
              if (send(world, p.channel, p.write) !== old) sfx('door')
            },
            { target: groundLayer },
          )
        }
      })
    },
  }
}
