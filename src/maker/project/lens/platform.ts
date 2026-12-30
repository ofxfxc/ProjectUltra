/** @file 镂空地图的顶面留空，内外边线共用同一组底座材质。 */
import type { TileBoard } from '../../../engine/index.ts'
import {
  gardenSize,
  gardenKind,
  tileContour,
  type GardenTile,
  type Ink,
  type TileContour,
} from '../../../kit/index.ts'
import type { PixelStage } from '../../../player/index.ts'
import { cols, rows, groundLayer } from '../ground.ts'
import { siding } from './sides.ts'

/** @brief 保留空格处原来的逻辑地形，允许透明桥、云层和有碰撞的悬崖。 */
export function openings(grid: TileBoard, holes?: GardenTile[]) {
  if (!holes?.length || grid.get(groundLayer, 0, 0) === undefined) return
  const empty = new Set(holes)
  const mask = tileContour(cols, rows, (x, y) => {
    const tile = gardenKind(grid.get(groundLayer, x, y) ?? 0)
    return !!tile && empty.has(tile)
  })
  if (mask.holes.length) return mask
}
export function punch(c: Ink, mask?: TileContour) {
  if (!mask) return
  for (const { x, y, w } of mask.holes)
    c.clearRect(x * gardenSize, y * gardenSize, w * gardenSize, gardenSize)
}

/** @brief 只画暴露的墙面。透明边缘无底板，后续伸出的地面装饰仍可跨越缝隙。 */
export function foundation(
  stage: PixelStage,
  width: number,
  height: number,
  depth = 18,
  mask?: TileContour,
) {
  if (!depth) return
  if (!mask) {
    stage.box(
      { x: 0, y: 0, z: -depth },
      { x: width, y: height, z: depth - 0.02 },
      { top: 0x161730, ...siding('base', depth, width, height) },
      'field/base',
    )
    return
  }
  for (const { x, y, span, side } of mask.edges) {
    const horizontal = side === 'south' || side === 'north'
    const length = span * gardenSize
    const sign = side === 'north' || side === 'east' ? -1 : 1
    const { texture, repeatX } = siding('base', depth, length)[side === 'south' ? 'front' : 'back']
    const dx = horizontal ? length : 0,
      dy = horizontal ? 0 : length
    stage.surface(
      {
        at: {
          x: x * gardenSize + (sign < 0 ? dx : 0),
          y: y * gardenSize + (sign < 0 ? dy : 0),
          z: -0.02,
        },
        across: { x: sign * dx, y: sign * dy, z: 0 },
        down: { x: 0, y: 0, z: -depth + 0.02 },
      },
      texture,
      'field/base',
      { repeatX },
    )
  }
}
