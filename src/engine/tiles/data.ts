/** @file TMJ 图层读取。压缩仅在 loadTiled 路径启用，普通游戏无需解压依赖。 */
import { entries, integer, object, type Json } from './format.ts'

/** @brief 单次地图加载的解码选项。 */
export interface TiledDecoding {
  /** @brief 主动提供 zstd 等解码器。传入编解码名称、压缩数据和声明的原始字节数，必须返回恰好这些字节。 */
  decompress?: (codec: string, input: Uint8Array, expected: number) => Uint8Array | Promise<Uint8Array>
}

/** @brief 限制实际读取的源格总量，不计算分块之间的空白。 */
function budget(limit = 4194304) {
  let remaining = integer(limit, 'maxCells')
  return (cols: number, rows: number) => {
    const size = cols * rows
    if (!Number.isSafeInteger(size) || size > remaining || size > 0x3fffffff)
      throw RangeError('图层超过解码格数限制 maxCells')
    remaining -= size
    return size * 4
  }
}

function bytes(raw: unknown, maxBytes: number) {
  if (typeof raw !== 'string') throw TypeError('Base64 图块层需要字符串')
  const text = raw.replace(/[\t\n\r ]/g, '')
  if (text.length > 4 * Math.ceil(maxBytes / 3)) throw RangeError('Base64 数据长度超过限制')
  let decoded: string
  try {
    decoded = atob(text)
  } catch {
    throw RangeError('Base64 数据无效')
  }
  if (decoded.length > maxBytes) throw RangeError('Base64 数据长度超过限制')
  const out = new Uint8Array(decoded.length)
  for (let i = 0; i < out.length; i++) out[i] = decoded.charCodeAt(i)
  return out
}

function values(raw: Uint8Array, expected: number) {
  if (raw.byteLength !== expected) throw RangeError('图块层解码长度错误')
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength)
  const out: number[] = []
  for (let i = 0; i < expected; i += 4) out.push(view.getUint32(i, true))
  return out
}

export type TileReader = (layer: Json, part: Json, cols: number, rows: number) => number[]

/** @brief 读取数值数组和未压缩 Base64。解压后的数据以源对象作键，不修改导入的 JSON。 */
export function reader(limit?: number, decoded?: WeakMap<Json, Uint8Array>): TileReader {
  const reserve = budget(limit)
  return (layer, part, cols, rows) => {
    const expected = reserve(cols, rows)
    if (layer.compression) {
      const raw = decoded?.get(part)
      if (!raw) throw Error('压缩图层请使用 await loadTiled')
      return values(raw, expected)
    }
    if (layer.encoding === 'base64') return values(bytes(part.data, expected), expected)
    if (!Array.isArray(part.data) || (layer.encoding && layer.encoding !== 'csv'))
      throw Error('图块层需要未压缩的 JSON 数字数组或 Base64')
    if (part.data.length !== cols * rows) throw RangeError('图块层数据长度错误')
    return Array.from(part.data, (value) => {
      const gid = integer(value, 'GID', 0)
      if (gid > 0xffffffff) throw RangeError('GID 超出 32 位')
      return gid
    })
  }
}

async function standard(codec: string, input: Uint8Array<ArrayBuffer>, expected: number) {
  if (codec !== 'gzip' && codec !== 'zlib') throw Error('请提供 decompress 以读取 ' + codec)
  if (typeof DecompressionStream === 'undefined')
    throw Error('环境不支持 DecompressionStream，请提供 decompress')
  const stream = new Blob([input])
    .stream()
    .pipeThrough(new DecompressionStream(codec === 'gzip' ? 'gzip' : 'deflate'))
  const cursor = stream.getReader(),
    out = new Uint8Array(expected)
  let offset = 0
  try {
    while (true) {
      const { done, value } = await cursor.read()
      if (done) break
      if (offset + value.byteLength > expected) throw RangeError('解压长度超过图层声明')
      out.set(value, offset)
      offset += value.byteLength
    }
    if (offset !== expected) throw RangeError('解压长度不足')
    return out
  } finally {
    await cursor.cancel().catch(() => {})
    cursor.releaseLock()
  }
}

/** @brief 在运行任何脚本和巡逻回调之前，逐块解码可见图层。 */
export async function prepare(data: unknown, limit: number | undefined, options: TiledDecoding) {
  const map = object(data)
  if (map.orientation !== 'orthogonal') throw Error('仅支持正交地图')
  const reserve = budget(limit)
  const decoded = new WeakMap<Json, Uint8Array>()
  const pending: (() => Promise<void>)[] = []
  function scan(layers: unknown, depth = 0) {
    if (depth > 128) throw RangeError('图层组嵌套过深')
    for (const layer of entries(layers)) {
      if (layer.visible === false) continue
      if (layer.type === 'group') scan(layer.layers, depth + 1)
      if (layer.type !== 'tilelayer') continue
      const parts = map.infinite === true ? entries(layer.chunks ?? []) : [layer]
      for (const part of parts) {
        const w = integer(part.width ?? (part === layer ? map.width : undefined), '图层宽')
        const h = integer(part.height ?? (part === layer ? map.height : undefined), '图层高')
        const expected = reserve(w, h)
        const codec = layer.compression
        if (!codec) continue
        if (typeof codec !== 'string' || layer.encoding !== 'base64')
          throw Error('压缩图块层需要 Base64 编码')
        const name =
          String(layer.name ?? '') +
          (part === layer ? '' : ' (' + String(part.x) + ',' + String(part.y) + ')')
        pending.push(async () => {
          try {
            const input = bytes(part.data, expected * 2 + 65536)
            const raw = await (options.decompress ?? standard)(codec, input, expected)
            if (!(raw instanceof Uint8Array) || raw.byteLength !== expected)
              throw RangeError('解压长度或返回类型错误')
            decoded.set(part, options.decompress ? raw.slice() : raw)
          } catch (err) {
            throw new Error(
              '图层 ' +
                name +
                ' [' +
                codec +
                '] 解压失败。' +
                (err instanceof Error ? err.message : String(err)),
              { cause: err },
            )
          }
        })
      }
    }
  }
  scan(map.layers)
  for (const run of pending) await run()
  return reader(limit, decoded)
}
