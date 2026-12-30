/** @file PNG 8、9 节。Adam7 的每个子图独立重建扫描线，像素不经 Canvas 预乘。 */
import { valid, type Picture } from './chunks.ts'

const all = [[0, 0, 1, 1]]
const adam7 = [
  [0, 0, 8, 8],
  [4, 0, 8, 8],
  [0, 4, 4, 8],
  [2, 0, 4, 4],
  [0, 2, 2, 4],
  [1, 0, 2, 2],
  [0, 1, 1, 2],
]

export function passes(pic: Picture) {
  const { width, height, interlace, depth, channels } = pic
  return (interlace ? adam7 : all)
    .map(([x, y, dx, dy]) => {
      const cols = Math.ceil((width - x) / dx),
        rows = Math.ceil((height - y) / dy)
      const stride = Math.ceil((cols * depth * channels) / 8)
      return { x, y, dx, dy, cols, rows, stride }
    })
    .filter((p) => p.cols > 0 && p.rows > 0)
}
export function paeth(a: number, b: number, c: number) {
  const p = a + b - c,
    da = Math.abs(p - a),
    db = Math.abs(p - b),
    dc = Math.abs(p - c)
  return da <= db && da <= dc ? a : db <= dc ? b : c
}
function unfilter(type: number, row: Uint8Array, above: Uint8Array | undefined, step: number) {
  if (type === 0) return
  valid(type <= 4, 'filter')
  for (let i = 0; i < row.length; i++) {
    const a = row[i - step] ?? 0,
      b = above?.[i] ?? 0,
      c = above?.[i - step] ?? 0
    row[i] += type === 1 ? a : type === 2 ? b : type === 3 ? (a + b) >>> 1 : paeth(a, b, c)
  }
}

/** @brief 索引图和低位灰度的样本从高位读起。tRNS 比较的是放大到 8 位前的值。 */
function put(pic: Picture, row: Uint8Array, x: number, out: Uint8Array, offset: number) {
  const { depth, channels, color, palette, alpha } = pic
  const i = x * channels,
    max = (1 << depth) - 1
  if (color === 0 || color === 3) {
    const start = x * depth
    const n = (row[start >>> 3] >>> (8 - depth - (start & 7))) & max
    if (color === 3) {
      valid(palette && n * 3 + 2 < palette.length, 'index')
      out[offset] = palette[n * 3]
      out[offset + 1] = palette[n * 3 + 1]
      out[offset + 2] = palette[n * 3 + 2]
      out[offset + 3] = alpha?.[n] ?? 255
    } else {
      out[offset] = out[offset + 1] = out[offset + 2] = (n * 255) / max
      out[offset + 3] = alpha && ((alpha[0] << 8) | alpha[1]) === n ? 0 : 255
    }
    return
  }
  if (color === 4) {
    out[offset] = out[offset + 1] = out[offset + 2] = row[i]
    out[offset + 3] = row[i + 1]
    return
  }
  out[offset] = row[i]
  out[offset + 1] = row[i + 1]
  out[offset + 2] = row[i + 2]
  out[offset + 3] =
    color === 6
      ? row[i + 3]
      : alpha &&
          alpha[0] === 0 &&
          row[i] === alpha[1] &&
          alpha[2] === 0 &&
          row[i + 1] === alpha[3] &&
          alpha[4] === 0 &&
          row[i + 2] === alpha[5]
        ? 0
        : 255
}

/** @brief 仅在解压长度严格匹配后调用。在独占的缓冲区内原地反滤波。 */
export function scan(pic: Picture, raw: Uint8Array, steps: ReturnType<typeof passes>) {
  const { width, height, channels } = pic
  const data = new Uint8Array(width * height * 4)
  let at = 0
  for (const p of steps) {
    let above: Uint8Array | undefined
    for (let r = 0; r < p.rows; r++) {
      const filter = raw[at++]
      const row = raw.subarray(at, at + p.stride)
      at += p.stride
      unfilter(filter, row, above, channels)
      above = row
      const start = ((p.y + r * p.dy) * width + p.x) * 4
      if (pic.color === 6 && p.dx === 1) data.set(row, start)
      else for (let x = 0; x < p.cols; x++) put(pic, row, x, data, start + x * p.dx * 4)
    }
  }
  return { width, height, data }
}
