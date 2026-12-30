/** @file 场景样例的横排图集。使用像素画板，保留角色周围的透明区域。 */
import { Stamp } from './stamp.ts'
import { Pixel } from './iris/ink.ts'
import { createSpriteAsset } from '../../author/index.ts'
import { spriteGrid } from '../../engine/index.ts'

export type Strip = { w: number; h: number; count: number; paint: (p: Pixel, n: number) => void }
type Tags = Record<string, [order: number[], fps: number, loop?: boolean]>

/** @brief 画板可比最终帧高，统一沿脚底裁切。 */
export function strip(
  { w, h, count, paint }: Strip,
  tags: Tags,
  credit = 'Night Post · ProjectUltra / MIT',
) {
  const width = w * count
  const raster = { width, height: w, data: new Uint8Array(width * w * 4) }
  const p = new Pixel(new Stamp(w))
  for (let i = 0; i < count; i++) {
    p.c.save()
    p.c.translate(0, w - h)
    paint(p, i)
    p.c.restore()
    p.c.print(raster, i * w, 0)
  }
  const clips = Object.fromEntries(
    Object.entries(tags).map(([tag, [order, fps, loop = true]]) => [
      tag,
      {
        ...spriteGrid({ w, h, columns: count }, order, fps),
        repeat: loop ? ('loop' as const) : 1,
      },
    ]),
  )
  return createSpriteAsset(
    { width, height: h, data: raster.data.subarray(width * (w - h) * 4) },
    clips,
    credit,
  )
}
