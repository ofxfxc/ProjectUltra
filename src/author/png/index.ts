/** @file 静态 PNG 图集读写。规范 https://www.w3.org/TR/png-3/ 。仅在作者选择读写时需要浏览器标准压缩流。 */
import { inflateExact } from '../../engine/compression.ts'
import type { Raster } from '../qoi.ts'
import { chunk, dimensions, magic, unpack, valid } from './chunks.ts'
import { paeth, passes, scan } from './scan.ts'

/**
 * @brief 解码静态 PNG，包括索引色、低位灰度、透明色与 Adam7。
 * @details 以 sRGB 解释样本，不套用外部色彩配置。拒绝 16 位和 APNG，避免静默降精度或丢帧。
 */
export async function decodePng(bytes: Uint8Array): Promise<Raster> {
  const image = unpack(bytes)
  const steps = passes(image)
  const length = steps.reduce((n, p) => n + (p.stride + 1) * p.rows, 0)
  const raw = await inflateExact('zlib', image.packed, length)
  return scan(image, raw, steps)
}

/** @brief 输出 8 位静态 RGBA PNG。保留完全透明像素的 RGB；不收录来源文件的文本和路径。 */
export async function encodePng({
  width,
  height,
  data,
  colorspace,
}: Raster): Promise<Uint8Array<ArrayBuffer>> {
  dimensions(width, height)
  valid(
    (data instanceof Uint8Array || data instanceof Uint8ClampedArray) &&
      data.length === width * height * 4 &&
      !colorspace,
    'data',
  )
  const header = new Uint8Array(13)
  const view = new DataView(header.buffer)
  view.setUint32(0, width)
  view.setUint32(4, height)
  header.set([8, 6], 8)
  const stride = width * 4
  const rows = new Uint8Array(height * (stride + 1))
  let at = 0
  for (let y = 0; y < height; y++) {
    rows[at++] = 4
    for (let x = 0; x < stride; x++) {
      const i = y * stride + x
      rows[at++] =
        data[i] -
        paeth(x >= 4 ? data[i - 4] : 0, y ? data[i - stride] : 0, y && x >= 4 ? data[i - stride - 4] : 0)
    }
  }
  const deflated = new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate'))
  const packed = new Uint8Array(await new Response(deflated).arrayBuffer())
  const png = new Blob([
    magic,
    chunk('IHDR', header),
    chunk('sRGB', Uint8Array.of(0)),
    chunk('IDAT', packed),
    chunk('IEND', new Uint8Array()),
  ])
  return new Uint8Array(await png.arrayBuffer())
}
