/** @file 正交 Tiled 图层。块坐标相对于 (0,0)，startx/starty 是内容的范围提示，不再平移一次。 */
import type { TileLayer } from '../tiled.ts'
import type { Rect } from '../world/model.ts'
import { entries, integer, type Json } from './format.ts'
import { TileChunks } from './chunks.ts'

function gids(layer: Json, source: Json, cols: number, rows: number) {
  if (!Array.isArray(source.data) || layer.compression || (layer.encoding && layer.encoding !== 'csv'))
    throw Error('图块层需要未压缩的 JSON 数字数组')
  if (source.data.length !== cols * rows) throw RangeError('图块层数据长度错误')
  return source.data.map((value) => {
    const gid = integer(value, 'GID', 0)
    if (gid > 0xffffffff) throw RangeError('GID 超出 32 位')
    return gid
  })
}

type Layout = Pick<TileLayer, 'width' | 'height' | 'data' | 'chunks'>

/** @brief 读出图层格数和原始图块。无内容的无限层等所有图层解码后再决定可编辑区域。 */
export function layout(layer: Json, cols: number, rows: number, infinite: boolean): Layout {
  if (!infinite) {
    if (layer.chunks !== undefined) throw RangeError('只有无限正交地图可以使用分块')
    const w = integer(layer.width ?? cols, '图层宽'),
      h = integer(layer.height ?? rows, '图层高')
    return { width: w, height: h, data: gids(layer, layer, w, h) }
  }
  if (layer.data !== undefined && !(Array.isArray(layer.data) && !layer.data.length))
    throw RangeError('无限正交地图需要 chunks 格式')
  const raw = entries(layer.chunks ?? [])
  if (!raw.length) return { width: 0, height: 0, data: [] }
  const chunks = new TileChunks(
    raw.map((part) => {
      const x = integer(part.x, 'chunk.x', Number.MIN_SAFE_INTEGER)
      const y = integer(part.y, 'chunk.y', Number.MIN_SAFE_INTEGER)
      const width = integer(part.width, 'chunk.width'),
        height = integer(part.height, 'chunk.height')
      return { x, y, width, height, data: gids(layer, part, width, height) }
    }),
  )
  return { width: chunks.bounds.w, height: chunks.bounds.h, data: [], chunks }
}

function extent(layer: TileLayer, w: number, h: number): Rect {
  const { x = 0, y = 0 } = layer.chunks?.bounds ?? {}
  const left = layer.x + x * w,
    top = layer.y + y * h
  const right = left + layer.width * w,
    bottom = top + layer.height * h
  if (
    ![left, top, right, bottom].every(
      (v) => Number.isFinite(v) && Math.abs(v) <= Number.MAX_SAFE_INTEGER,
    )
  )
    throw RangeError('分块像素范围无效 ' + layer.name)
  return { x: left, y: top, w: right - left, h: bottom - top }
}

/** @brief 无限地图的活动区域由可见分块决定。空层沿用整个区域，作者绘制的 bounds 仍限制角色移动。 */
export function mapExtent(layers: TileLayer[], w: number, h: number, bounds?: Rect): Rect {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity
  for (const layer of layers) {
    if (!layer.chunks) continue
    const r = extent(layer, w, h)
    left = Math.min(left, r.x)
    top = Math.min(top, r.y)
    right = Math.max(right, r.x + r.w)
    bottom = Math.max(bottom, r.y + r.h)
  }
  const area = left === Infinity ? bounds : { x: left, y: top, w: right - left, h: bottom - top }
  if (
    !area ||
    ![area.x, area.y, area.w, area.h].every(
      (v) => Number.isFinite(v) && Math.abs(v) <= Number.MAX_SAFE_INTEGER,
    ) ||
    area.w <= 0 ||
    area.h <= 0
  )
    throw RangeError('无限正交地图需要有效分块或 bounds 范围')
  for (const layer of layers) {
    if (layer.chunks) continue
    const x = Math.floor((area.x - layer.x) / w),
      y = Math.floor((area.y - layer.y) / h)
    layer.width = Math.ceil((area.x + area.w - layer.x) / w) - x
    layer.height = Math.ceil((area.y + area.h - layer.y) / h) - y
    layer.chunks = new TileChunks([], { x, y, w: layer.width, h: layer.height })
  }
  return area
}
