/** @file 用作品自己的整数画笔绘制，按每张目标画布的比例统一缩放。 */
import { Stamp } from '../../../src/maker/art/stamp.ts'
import { Pixel } from '../../../src/maker/art/iris/ink.ts'

export function paper(width: number, height: number, paint: (p: Pixel) => void) {
  // 天际线、码头和近景可跨出画框，给原画笔预留出血区，保留其严格的越界检查。
  const pad = 224,
    side = Math.max(width, height) + pad * 2
  const p = new Pixel(new Stamp(side))
  const raster = { width: side, height: side, data: new Uint8Array(side * side * 4) }
  p.c.translate(pad, pad)
  paint(p)
  p.c.print(raster, 0, 0)
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  c.getContext('2d')!.putImageData(
    new ImageData(new Uint8ClampedArray(raster.data.buffer), side, side),
    -pad,
    -pad,
  )
  return c
}

/** @brief anchor 是画布中希望保留的相对位置，0 靠左或靠上，1 靠右或靠下。 */
export function fill(ctx: CanvasRenderingContext2D, c: HTMLCanvasElement, x = 0.5, y = 0.5) {
  const { width: w, height: h } = ctx.canvas
  const scale = Math.max(w / c.width, h / c.height)
  const width = Math.ceil(c.width * scale),
    height = Math.ceil(c.height * scale)
  ctx.drawImage(c, Math.round(x * (w - width)), Math.round(y * (h - height)), width, height)
}
