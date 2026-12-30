/** @file 从本帧已求值的地板生成凸起面，图块切换时同步重排墙体。碰撞仍由 TileBoard 控制。 */
import type { World } from '../../../engine/index.ts'
import { gardenKind, gardenSize, type GardenTile } from '../../../kit/index.ts'
import type { PixelStage, PixelTexture } from '../../../player/index.ts'
import { cols, rows, groundLayer } from '../ground.ts'
import { siding } from './sides.ts'
import type { LensPlan } from './model.ts'

export interface Ridge {
  tile: GardenTile
  col: number
  row: number
  span: number
  height: number
}

/** @brief 把相邻且同材质同高度的格子合并成连续墙面。 */
export function ridges(plan: LensPlan, world: World) {
  const result: Ridge[] = []
  for (let row = 0; row < rows; row++) {
    let last: Ridge | undefined
    for (let col = 0; col < cols; col++) {
      const tile = gardenKind(world.tiles.get(groundLayer, col, row) ?? 0)
      const height = tile && plan.relief[tile]
      if (!tile || !height) {
        last = undefined
        continue
      }
      if (last && last.tile === tile) last.span++
      else {
        last = { tile, col, row, span: 1, height }
        result.push(last)
      }
    }
  }
  return result
}

/** @brief 深度只影响画面。顶面从活动底图取样，夜色、灯光和机关变化不需要另一份图集。 */
export function buildRelief(stage: PixelStage, texture: PixelTexture, plan: LensPlan, world: World) {
  const p = stage.camera.pose
  const rise = Math.min(1, Math.abs(Math.sin(p.tilt)) * 2)
  if (rise < 1e-6) return
  const base = { x: 0, y: 0, z: -18 }
  stage.box(
    base,
    { x: texture.width, y: texture.height, z: 17.98 },
    { top: 0x161730, ...siding('base', 18, texture.width, texture.height) },
    'field/base',
  )
  if (!Object.keys(plan.relief).length || !world.tiles.at(groundLayer, { x: 2, y: 2 })) return
  const blocks = ridges(plan, world)
  for (const b of blocks) {
    const x = b.col * gardenSize,
      y = b.row * gardenSize,
      width = b.span * gardenSize
    const z = b.height * rise
    stage.box(
      { x, y, z: 0 },
      { x: width, y: gardenSize, z },
      {
        ...siding(b.tile, b.height, width),
        top: { texture, source: { x, y, w: width, h: gardenSize } },
      },
      'ground/' + b.col + '/' + b.row,
    )
  }
}
