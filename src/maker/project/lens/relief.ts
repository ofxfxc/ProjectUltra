/** @file 从本帧已求值的地板生成凸起面，图块切换时同步重排墙体。碰撞仍由 TileBoard 控制。 */
import type { TileBoard, World } from '../../../engine/index.ts'
import {
  gardenKind,
  gardenSize,
  type GardenTile,
  type Ink,
  type TileContour,
} from '../../../kit/index.ts'
import type { PixelStage, PixelTexture } from '../../../player/index.ts'
import { cols, rows, groundLayer } from '../ground.ts'
import { foundation, openings, punch } from './platform.ts'
import { siding } from './sides.ts'
import type { LensPlan } from './model.ts'

export interface Ridge {
  tile: GardenTile
  col: number
  row: number
  span: number
  height: number
}

interface Layout {
  revision: number
  material: string
  moving: boolean
  blocks: Ridge[]
  mask?: TileContour
}
const layouts = new WeakMap<TileBoard, Layout>()

/** @brief 墙体和地面的动画需求只随画笔、通道和格子版本变化。每张活动地图仅留一版。 */
function layout(plan: LensPlan, grid: TileBoard) {
  const { revision } = grid
  const material = JSON.stringify([plan.relief, plan.cutout])
  const last = layouts.get(grid)
  if (last?.revision === revision && last.material === material) return last
  let moving = false
  const result: Ridge[] = []
  for (let row = 0; row < rows; row++) {
    let last: Ridge | undefined
    for (let col = 0; col < cols; col++) {
      const tile = gardenKind(grid.get(groundLayer, col, row) ?? 0)
      // 灯芯挖空后，光晕仍会扫到相邻格。水纹则完全留在自己的格内。
      if (tile === 'star' || tile === 'light') moving = true
      if (tile && plan.cutout?.includes(tile)) {
        last = undefined
        continue
      }
      if (tile === 'pool' || tile === 'deep') moving = true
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
  const value = { revision, material, moving, blocks: result, mask: openings(grid, plan.cutout) }
  layouts.set(grid, value)
  return value
}

/** @brief 同材质同高度的相邻格合并为连续墙面。返回副本以免调用者改坏后续绘制。 */
export function ridges(plan: LensPlan, world: World) {
  return layout(plan, world.tiles).blocks.map((b) => ({ ...b }))
}

/** @brief 没有水面和动态光的地板不因时钟走动而失效。港口背景由独立的连续动画绘制。 */
export function groundStamp(plan: LensPlan, grid: TileBoard, time: number) {
  if (grid.get(groundLayer, 0, 0) === undefined) return
  const sheet = layout(plan, grid)
  return (
    [sheet.revision, plan.cutout?.join(',') ?? ''].join('/') +
    '/' +
    (sheet.moving ? Math.floor(time * 15) : '-')
  )
}

/** @brief 在地块绘制之后、地面物件之前打孔。绘制层接管时可选择保留或覆盖孔洞。 */
export function cutFloor(c: Ink, plan: LensPlan, grid: TileBoard) {
  if (plan.cutout?.length) punch(c, layout(plan, grid).mask)
}

/** @brief 深度只影响画面。顶面从活动底图取样，夜色、灯光和机关变化不需要另一份图集。 */
export function buildRelief(stage: PixelStage, texture: PixelTexture, plan: LensPlan, world: World) {
  const p = stage.camera.pose
  const rise = Math.min(1, Math.abs(Math.sin(p.tilt)) * 2)
  if (rise < 1e-6) return
  foundation(
    stage,
    texture.width,
    texture.height,
    plan.thickness,
    plan.cutout?.length ? layout(plan, world.tiles).mask : undefined,
  )
  if (!Object.keys(plan.relief).length || !world.tiles.at(groundLayer, { x: 2, y: 2 })) return
  const { blocks } = layout(plan, world.tiles)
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
