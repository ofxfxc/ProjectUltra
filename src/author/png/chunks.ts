/** @file PNG 第三版 5.5、11.2、11.3。只保留像素所需的块，不执行文本或加载外部色彩资源。 */
import { spriteLimits } from '../art.ts'

export const pngLimit = 6 * 1024 * 1024
export const magic = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10)
const table = Uint32Array.from({ length: 256 }, (_, i) => {
  let v = i
  for (let k = 0; k < 8; k++) v = (v >>> 1) ^ (v & 1 ? 0xedb88320 : 0)
  return v
})
function checksum(bytes: Uint8Array) {
  let sum = 0xffffffff
  for (const n of bytes) sum = table[(sum ^ n) & 255] ^ (sum >>> 8)
  return ~sum >>> 0
}
export function valid(check: unknown, key: string): asserts check {
  if (!check) throw new RangeError('png.' + key)
}
export function dimensions(width: number, height: number) {
  valid(
    Number.isInteger(width) &&
      Number.isInteger(height) &&
      width > 0 &&
      height > 0 &&
      width <= spriteLimits.side &&
      height <= spriteLimits.side &&
      width * height <= spriteLimits.pixels,
    'size',
  )
}
export function chunk(name: string, data: Uint8Array) {
  const bytes = new Uint8Array(12 + data.length)
  const view = new DataView(bytes.buffer)
  view.setUint32(0, data.length)
  bytes.set(
    Array.from(name, (c) => c.charCodeAt(0)),
    4,
  )
  bytes.set(data, 8)
  view.setUint32(8 + data.length, checksum(bytes.subarray(4, 8 + data.length)))
  return bytes
}
function header(raw: Uint8Array) {
  valid(raw.length === 13, 'header')
  const view = new DataView(raw.buffer, raw.byteOffset, 13)
  const width = view.getUint32(0),
    height = view.getUint32(4)
  dimensions(width, height)
  const [depth, color, compression, filter, interlace] = raw.subarray(8)
  valid(compression === 0 && filter === 0 && interlace <= 1, 'format')
  const channels = [1, 0, 3, 1, 2, 0, 4][color]
  valid(
    channels && (depth === 8 || ((color === 0 || color === 3) && [1, 2, 4].includes(depth))),
    'depth',
  )
  return { width, height, depth, color, channels, interlace }
}

/** @brief 先检查边界、顺序与 CRC，再合并有上限的连续数据块。 */
export function unpack(bytes: Uint8Array) {
  valid(bytes.length <= pngLimit && magic.every((n, i) => bytes[i] === n), 'file')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
  let info: ReturnType<typeof header> | undefined,
    palette: Uint8Array | undefined,
    alpha: Uint8Array | undefined
  let length = 0,
    end = false,
    count = 0
  const parts: Uint8Array[] = []
  for (let at = 8; at + 12 <= bytes.length; ) {
    const n = view.getUint32(at)
    valid(++count <= 8192 && at + 12 + n <= bytes.length, 'length')
    const name = String.fromCharCode(...bytes.subarray(at + 4, at + 8))
    valid(/^[A-Za-z]{2}[A-Z][a-zA-Z]$/.test(name), 'chunk')
    const data = bytes.subarray(at + 8, at + 8 + n)
    valid(view.getUint32(at + 8 + n) === checksum(bytes.subarray(at + 4, at + 8 + n)), 'crc.' + name)
    at += 12 + n
    if (!info) {
      valid(name === 'IHDR', 'header')
      info = header(data)
      continue
    }
    const { color, depth } = info
    if (name === 'IDAT') {
      valid(!end && (color !== 3 || palette), 'order')
      parts.push(data)
      length += n
      continue
    }
    if (parts.length) end = true
    if (name === 'IEND') {
      valid(at === bytes.length && length && !n, 'end')
      const packed = new Uint8Array(length)
      let offset = 0
      for (const part of parts) {
        packed.set(part, offset)
        offset += part.length
      }
      return { ...info, palette, alpha, packed }
    }
    if (name === 'PLTE') {
      valid(
        !end &&
          !palette &&
          !alpha &&
          color !== 0 &&
          color !== 4 &&
          n > 0 &&
          n % 3 === 0 &&
          n <= 3 * (1 << depth),
        'palette',
      )
      palette = new Uint8Array(data)
    } else if (name === 'tRNS') {
      valid(
        !end &&
          !alpha &&
          ((color === 3 && palette && n > 0 && n <= palette.length / 3) ||
            (color === 0 && n === 2) ||
            (color === 2 && n === 6)),
        'alpha',
      )
      alpha = new Uint8Array(data)
    } else {
      valid(!['acTL', 'fcTL', 'fdAT'].includes(name), 'animated')
      valid(name[0] >= 'a', 'critical')
    }
  }
  throw new RangeError('png.end')
}
export type Picture = ReturnType<typeof unpack>
