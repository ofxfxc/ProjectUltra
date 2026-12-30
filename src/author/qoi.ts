/** @file QOI 1.0 图集读写。只接触内存，不访问路径或创建浏览器对象。https://qoiformat.org/qoi-specification.pdf */

/** @brief 未预乘、按行存储的 RGBA 像素，可直接传入 ImageData 或交给 Node.js 工具。 */
export interface Raster {
  readonly width: number
  readonly height: number
  readonly data: Uint8Array | Uint8ClampedArray
  /** @brief 0 表示 sRGB 与线性 alpha，1 表示全线性。缺省为 0。 */
  readonly colorspace?: 0 | 1
}

const magic = 0x716f6966
const end = [0, 0, 0, 0, 0, 0, 0, 1]
const maxPixels = 4096 * 4096

function pixels(w: number, h: number, budget: number) {
  if (
    ![w, h, budget].every(Number.isSafeInteger) ||
    w < 1 ||
    h < 1 ||
    w * h > Math.min(maxPixels, budget)
  )
    throw new RangeError('QOI.dimensions')
  return w * h
}

const index = (r: number, g: number, b: number, a: number) => (3 * r + 5 * g + 7 * b + 11 * a) & 63
const word = (r: number, g: number, b: number, a: number) => (r << 24) | (g << 16) | (b << 8) | a
const signed = (n: number) => (n << 24) >> 24

/** @brief 无损编码 RGBA。保留透明像素的色彩。最大图像为 16,777,216 像素。 */
export function encodeQoi(image: Raster): Uint8Array {
  const { width, height, data, colorspace = 0 } = image
  const n = pixels(width, height, maxPixels)
  if (
    !(data instanceof Uint8Array || data instanceof Uint8ClampedArray) ||
    data.length !== 4 * n ||
    (colorspace !== 0 && colorspace !== 1)
  )
    throw new RangeError('QOI.data')
  const buffer = new Uint8Array(22 + n * 5)
  const view = new DataView(buffer.buffer)
  view.setUint32(0, magic)
  view.setUint32(4, width)
  view.setUint32(8, height)
  buffer[12] = 4
  buffer[13] = colorspace
  let at = 14,
    prev = 255,
    run = 0
  const dict = new Int32Array(64)
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2],
      a = data[i + 3],
      value = word(r, g, b, a)
    if (value === prev) {
      if (++run === 62 || i + 4 === data.length) {
        buffer[at++] = 0xc0 | (run - 1)
        run = 0
      }
      continue
    }
    if (run) {
      buffer[at++] = 0xc0 | (run - 1)
      run = 0
    }
    const slot = index(r, g, b, a)
    if (dict[slot] === value) buffer[at++] = slot
    else {
      dict[slot] = value
      if (a !== (prev & 255)) {
        buffer[at++] = 0xff
        view.setInt32(at, value)
        at += 4
      } else {
        const dr = signed(r - (prev >>> 24)),
          dg = signed(g - (prev >>> 16)),
          db = signed(b - (prev >>> 8))
        const rg = signed(dr - dg),
          bg = signed(db - dg)
        if (dr >= -2 && dr < 2 && dg >= -2 && dg < 2 && db >= -2 && db < 2)
          buffer[at++] = 0x40 | ((dr + 2) << 4) | ((dg + 2) << 2) | (db + 2)
        else if (dg >= -32 && dg < 32 && rg >= -8 && rg < 8 && bg >= -8 && bg < 8) {
          buffer[at++] = 0x80 | (dg + 32)
          buffer[at++] = ((rg + 8) << 4) | (bg + 8)
        } else {
          buffer[at++] = 0xfe
          buffer[at++] = r
          buffer[at++] = g
          buffer[at++] = b
        }
      }
    }
    prev = value
  }
  buffer.set(end, at)
  return buffer.slice(0, at + 8)
}

/**
 * @brief 严格读取一张 QOI，超预算、截断、越界重复、尾随数据都在导入阶段报告。
 * @param bytes 包含文件头和结束标记的字节视图，支持非零偏移。
 * @param limit 允许的最大像素数。默认与硬上限均为 16,777,216。
 */
export function decodeQoi(bytes: Uint8Array, limit = maxPixels): Raster {
  if (!(bytes instanceof Uint8Array) || bytes.length < 23) throw new RangeError('QOI.header')
  const h = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const colorspace = bytes[13]
  if (
    h.getUint32(0) !== magic ||
    (bytes[12] !== 3 && bytes[12] !== 4) ||
    (colorspace !== 0 && colorspace !== 1)
  )
    throw new RangeError('QOI.header')
  const width = h.getUint32(4),
    height = h.getUint32(8)
  const n = pixels(width, height, limit),
    stop = bytes.length - 8
  if (end.some((v, i) => bytes[stop + i] !== v)) throw new RangeError('QOI.end')
  if (stop - 14 < Math.ceil(n / 62) || stop - 14 > 5 * n) throw new RangeError('QOI.size')
  const data = new Uint8ClampedArray(n * 4)
  const dict = new Int32Array(64)
  let at = 14,
    r = 0,
    g = 0,
    b = 0,
    a = 255
  function read() {
    if (at >= stop) throw new RangeError('QOI.truncated')
    return bytes[at++]
  }
  let last = -1
  for (let i = 0; i < n; ) {
    const op = read()
    let repeat = 1
    if (op >= 0xfe) {
      r = read()
      g = read()
      b = read()
      if (op === 255) a = read()
    } else if (op < 64) {
      if (op === last) throw new RangeError('QOI.index')
      const v = dict[op]
      r = v >>> 24
      g = (v >>> 16) & 255
      b = (v >>> 8) & 255
      a = v & 255
    } else if (op < 128) {
      r = (r + ((op >>> 4) & 3) - 2) & 255
      g = (g + ((op >>> 2) & 3) - 2) & 255
      b = (b + (op & 3) - 2) & 255
    } else if (op < 192) {
      const next = read(),
        green = (op & 63) - 32
      r = (r + green + (next >>> 4) - 8) & 255
      g = (g + green) & 255
      b = (b + green + (next & 15) - 8) & 255
    } else {
      repeat = (op & 63) + 1
      if (i + repeat > n) throw new RangeError('QOI.run')
    }
    last = op
    dict[index(r, g, b, a)] = word(r, g, b, a)
    for (let k = 0; k < repeat; k++, i++) {
      data[i * 4] = r
      data[i * 4 + 1] = g
      data[i * 4 + 2] = b
      data[i * 4 + 3] = a
    }
  }
  if (at !== stop) throw new RangeError('QOI.trailing')
  return { width, height, colorspace, data }
}
