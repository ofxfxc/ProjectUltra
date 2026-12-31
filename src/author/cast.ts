/** @file 美术配置。图像按资源 ID 去重，角色、面板与物件各自绑定动作和布局。 */
import { readRoutes, type ArtRoute } from './routes.ts'
import { readSpriteAsset, type SpriteAsset } from './art.ts'

/** @brief 图集的资源 ID 不随作者改名、角色退场或切换语言而改变。 */
export interface ArtSource {
  id: string
  name: string
  asset: SpriteAsset
}

/** @brief 对象的默认姿势映射和定位。scale 为整数像素倍数，0 按目标区域适配。rate 为速度百分比。 */
export interface ArtBinding {
  source: string
  scale?: number
  dx?: number
  dy?: number
  rate?: number
  /** @brief 一整轮步行的逻辑像素数。正数改为按实际路程播放，0 或省略为计时播放。 */
  walkCycle?: number
  /** @brief 一整轮跑步的逻辑像素数。0 或省略沿用 walkCycle。 */
  runCycle?: number
  flip?: boolean
  aliases?: Record<string, string>
  routes?: ArtRoute[]
}

/** @brief 可跨作品携带的像素和绑定。一个图集可同时供多个角色使用，每个位置可以独立解绑。 */
export interface ArtBook {
  format: 'ultra.art/1'
  sources: ArtSource[]
  bindings: Record<string, ArtBinding>
}

/** @brief 适用于一次单页导入。容量为转义后的 UTF-8 字节数，上限不含其他剧情数据。 */
export const artLimits = Object.freeze({
  sources: 96,
  bindings: 384,
  pixels: 4 * 1024 * 1024,
  bytes: 1536 * 1024,
  scale: [0, 16],
  dx: [-384, 384],
  dy: [-216, 216],
  rate: [5, 500],
  walkCycle: [0, 4096],
  runCycle: [0, 4096],
} as const)

function expect(condition: unknown, key: string): asserts condition {
  if (!condition) throw new RangeError('art.' + key)
}
function dict(v: unknown, path: string): Record<string, unknown> {
  expect(v !== null && typeof v === 'object' && !Array.isArray(v), path)
  return v as Record<string, unknown>
}

function binding(input: unknown, assets: Map<string, SpriteAsset>, path: string): ArtBinding {
  const row = dict(input, path)
  const source = row.source
  expect(typeof source === 'string' && assets.has(source), path + '.source')
  const result: ArtBinding = { source }
  for (const key of ['scale', 'dx', 'dy', 'rate', 'walkCycle', 'runCycle'] as const) {
    const value = row[key]
    if (value === undefined) continue
    const [lo, hi] = artLimits[key]
    expect(
      typeof value === 'number' && Number.isSafeInteger(value) && value >= lo && value <= hi,
      path + '.' + key,
    )
    result[key] = value
  }
  if (row.flip !== undefined) {
    expect(typeof row.flip === 'boolean', path + '.flip')
    result.flip = row.flip
  }
  if (row.aliases !== undefined) {
    const defs = dict(row.aliases, path + '.aliases')
    const names = Object.keys(defs)
    expect(names.length <= 80, path + '.aliases')
    const aliases: Record<string, string> = Object.create(null)
    const clips = assets.get(source)!.clips
    for (const key of names) {
      const value = defs[key]
      expect(
        key.length && key.length <= 80 && typeof value === 'string' && Object.hasOwn(clips, value),
        path + '.aliases.' + key,
      )
      aliases[key] = value
    }
    if (names.length) result.aliases = aliases
  }
  if (row.routes !== undefined) {
    const routes = readRoutes(row.routes, assets.get(source)!, path + '.routes')
    if (routes.length) result.routes = routes
  }
  return result
}

/** @brief 复制一个已校验的绑定，包括所有可编辑的事件与标记，不与原对象共用引用。 */
export function copyBinding(before: Readonly<ArtBinding>) {
  const result = { ...before }
  if (before.aliases) result.aliases = Object.assign(Object.create(null), before.aliases)
  if (before.routes)
    result.routes = before.routes.map((v) => {
      const row = { ...v }
      if (v.outputs) row.outputs = v.outputs.map((o) => ({ ...o }))
      return row
    })
  return result
}

const lengths = new WeakMap<SpriteAsset, number>()
const utf8 = new TextEncoder()
function bytes(v: unknown) {
  return utf8.encode(JSON.stringify(v).replaceAll('<', '\\u003c')).length
}

/** @brief 计算单页中美术配置的实际转义大小。编辑绑定或其他剧情时复用已验证图集的长度。 */
export function artBytes(book: ArtBook) {
  let result = bytes({
    ...book,
    sources: book.sources.map(({ id, name }) => ({ id, name, asset: null })),
  })
  for (const { asset } of book.sources) {
    let size = lengths.get(asset)
    if (size === undefined) {
      size = bytes(asset)
      if (Object.isFrozen(asset) && readSpriteAsset(asset) === asset) lengths.set(asset, size)
    }
    result += size - 4
  }
  return result
}

/** @brief 校验存档内的绑定、图集和引用。返回可编辑副本，图集本身保持不可变。 */
export function readArtBook(value: unknown): ArtBook {
  const v = dict(value, 'root')
  expect(v.format === 'ultra.art/1', 'format')
  expect(Array.isArray(v.sources) && v.sources.length <= artLimits.sources, 'sources')
  const rows = dict(v.bindings, 'bindings')
  const keys = Object.keys(rows)
  expect(keys.length <= artLimits.bindings, 'bindings')
  const bindings: Record<string, ArtBinding> = Object.create(null)
  const images = new Map<string, SpriteAsset>()
  const sources: ArtSource[] = []
  let pixels = 0,
    total = 0
  for (const [index, input] of v.sources.entries()) {
    const path = 'sources.' + index
    const { id, name, asset } = dict(input, path)
    expect(
      typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,47}$/.test(id) && !images.has(id),
      path + '.id',
    )
    expect(
      typeof name === 'string' && name.trim() && name.length <= 64 && !/[\x00-\x1f]/.test(name),
      path + '.name',
    )
    const image = readSpriteAsset(asset)
    pixels += image.width * image.height
    total += image.pixels.length
    expect(pixels <= artLimits.pixels, 'area')
    expect(total <= artLimits.bytes, 'size')
    images.set(id, image)
    sources.push({ id, name, asset: image })
  }
  for (const key of keys) {
    expect(key && key.length <= 112 && !/[\x00-\x1f]/.test(key), 'key')
    bindings[key] = binding(rows[key], images, 'bindings.' + key)
  }
  const result: ArtBook = { format: 'ultra.art/1', sources, bindings }
  expect(artBytes(result) <= artLimits.bytes, 'size')
  return result
}
