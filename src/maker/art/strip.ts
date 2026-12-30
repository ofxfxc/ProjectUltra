/** @file 可逐行生成和预检的场景图集。画板底部对齐，输出时只保留有效高度。 */
import { Stamp } from './stamp.ts'
import { Pixel } from './iris/ink.ts'
import { createSpriteAsset, spriteLimits } from '../../author/index.ts'
import { spriteGrid } from '../../engine/index.ts'

export type Strip = {
  w: number
  h: number
  count: number
  columns?: number
  rim?: boolean
  paint: (p: Pixel, n: number) => void
}
type Tags = Record<string, [order: number[], fps: number, loop?: boolean, cues?: Record<number, string>]>

/** @brief 动作序号是播放顺序中的位置，允许同一帧在不同时间发出不同的信号。 */
export function strip(
  { w, h, count, columns = count, rim = false, paint }: Strip,
  tags: Tags,
  credit = 'Night Post · ProjectUltra / MIT',
) {
  const width = w * columns
  const height = h * Math.ceil(count / columns)
  const { side, pixels } = spriteLimits
  if (
    ![w, h, count, columns].every((v) => Number.isSafeInteger(v) && v > 0) ||
    h > w ||
    width > side ||
    height > side ||
    width * height > pixels
  )
    throw new RangeError('strip.size')
  const raster = { width, height, data: new Uint8Array(width * height * 4) }
  const p = new Pixel(new Stamp(w))
  for (let i = 0; i < count; i++) {
    p.c.save()
    p.c.translate(0, w - h)
    paint(p, i)
    p.c.restore()
    p.c.print(raster, (i % columns) * w, Math.floor(i / columns) * h, rim, h)
  }
  const clips = Object.fromEntries(
    Object.entries(tags).map(([tag, [order, fps, loop = true, cues]]) => {
      if (order.some((i) => !Number.isInteger(i) || i < 0 || i >= count))
        throw new RangeError('strip.frame')
      const { frames } = spriteGrid({ w, h, columns }, order, fps)
      return [
        tag,
        {
          frames: cues
            ? frames.map((frame, i) => (cues[i] ? { ...frame, cue: cues[i] } : frame))
            : frames,
          repeat: loop ? ('loop' as const) : 1,
        },
      ]
    }),
  )
  return createSpriteAsset(raster, clips, credit)
}
