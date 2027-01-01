/** @file 正交 Tiled JSON 导入。只处理传入的数据，不读取外部文件。 */
import { reader, prepare, type TiledDecoding, type TileReader } from './tiles/data.ts'
export type { TiledDecoding } from './tiles/data.ts'
import { layout, mapExtent } from './tiles/layer.ts'
import type { TileChunks } from './tiles/chunks.ts'
import { checkBody } from './world/body.ts'
import type { TilePlane } from './tiles/surface.ts'
import { object, entries, integer, number, string, type Json } from './tiles/format.ts'
import { tileset, type TileAnimation } from './tiles/atlas.ts'
export { tileFrame, type TileAnimation } from './tiles/atlas.ts'
import type { Patrol, Direction, Gate } from './world/model.ts'
import type { Room, Point, Rect, Exit, NPC, Line } from './world.ts'

/** @brief Tiled 基本属性，使用编辑器中的原始属性名。 */
export type TileProperties = Readonly<Record<string, string | number | boolean>>

/** @brief 给房间分配稳定标识，并将编辑器的脚本键映射到项目对话。 */
export interface TiledOptions {
  id: string
  /** @brief 可见图层的最大源格数，默认合计 4,194,304 格。块与块之间的空白不计。 */
  maxCells?: number
  script?: (name: string, properties: TileProperties) => readonly Line[]
  /** @brief 用对象名和属性覆盖 NPC 的行走、警觉或冲刺参数。 */
  patrol?: (id: string, properties: TileProperties) => Patrol | undefined
  /** @brief 外部 TSJ 数据表，按 Tiled 中的 source 路径查找。 */
  tilesets?: Readonly<Record<string, unknown>>
  /** @brief 按唯一图层名开启运行时改格。solid 填不带翻转位的全局编号。 */
  editable?: Readonly<Record<string, Gate & { solid?: readonly number[] }>>
}

/** @brief 图集元数据。图片由渲染层按 firstgid 提供。 */
export interface TileSet {
  firstgid: number
  columns: number
  count?: number
  margin: number
  spacing: number
  image?: string
  /** @brief 按图集的局部图块编号索引。 */
  animations?: Readonly<Record<number, TileAnimation>>
}

/** @brief 图层的宽高以格为单位，偏移量以像素为单位。 */
export interface TileLayer {
  name: string
  width: number
  height: number
  x: number
  y: number
  opacity: number
  foreground: boolean
  /** @brief 读取运行时格子板上的变更。 */
  editable?: boolean
  /** @brief 有限层的行主序原图。分块层为空数组，统一读取用 tileAt。 */
  data: readonly number[]
  /** @brief 无限地图的有符号格号与原图。x/y 仍标记 (0,0) 的像素位置。 */
  chunks?: TileChunks
  /** @brief 含父图层组的相乘结果，省略时为 (1, 1)。 */
  parallax?: Point
}

/** @brief room 交给游戏逻辑，其他字段供渲染。地图的宽高以像素为单位。 */
export interface TileMap {
  room: Room
  /** @brief 地图左上角世界像素，有限地图默认为 (0,0)。 */
  origin?: Point
  width: number
  height: number
  tileWidth: number
  tileHeight: number
  layers: TileLayer[]
  tilesets: TileSet[]
  /** @brief Tiled 地图指定的视差原点。 */
  parallaxOrigin?: Point
}

function properties(raw: Json): TileProperties {
  const result: Record<string, string | number | boolean> = Object.create(null)
  for (const p of entries(raw.properties ?? [])) {
    if (
      typeof p.name === 'string' &&
      (typeof p.value === 'string' || typeof p.value === 'boolean' || typeof p.value === 'number')
    )
      result[p.name] = p.value
  }
  return result
}

/**
 * @brief 导入对象层、图块层与嵌套图层组。需要一个 spawn 点。
 * @param data 已解析的 Tiled JSON 地图。
 * @param options 房间标识、脚本映射及可选的外部图集。
 * @throws Error 不支持的坐标系、压缩层或无效几何数据。
 */
export function importTiled(data: unknown, options: TiledOptions): TileMap {
  return parseTiled(data, options, reader(options.maxCells))
}

/**
 * @brief 导入 TMJ 数组、Base64、zlib 和 gzip，也可传入自定义解码器。
 * @details 逐块检查长度后解析，压缩数据始终来自调用者传入的对象。不请求路径或执行地图脚本。
 * @throws Error 解码器不可用、编码无效、格数超限或地图结构错误。
 */
export async function loadTiled(data: unknown, options: TiledOptions & TiledDecoding): Promise<TileMap> {
  return parseTiled(data, options, await prepare(data, options.maxCells, options))
}

function parseTiled(data: unknown, options: TiledOptions, read: TileReader): TileMap {
  const map = object(data)
  if (map.orientation !== 'orthogonal') throw Error('仅支持正交地图')
  const infinite = map.infinite === true
  const cols = integer(map.width, 'width', infinite ? 0 : 1)
  const rows = integer(map.height, 'height', infinite ? 0 : 1)
  const tileWidth = integer(map.tilewidth, 'tilewidth')
  const tileHeight = integer(map.tileheight, 'tileheight')
  const fixed = infinite
    ? undefined
    : {
        x: 0,
        y: 0,
        w: integer(cols * tileWidth, '地图像素宽'),
        h: integer(rows * tileHeight, '地图像素高'),
      }
  const tilesets = entries(map.tilesets ?? [])
    .map((raw) => tileset(raw, options, tileWidth, tileHeight))
    .sort((a, b) => a.firstgid - b.firstgid)
  for (let i = 1; i < tilesets.length; i++) {
    const prev = tilesets[i - 1]
    if (prev.firstgid + (prev.count ?? 1) > tilesets[i].firstgid)
      throw new RangeError('图集 GID 范围重叠')
  }
  const parallaxOrigin = {
    x: number(map.parallaxoriginx ?? 0, 'parallaxoriginx'),
    y: number(map.parallaxoriginy ?? 0, 'parallaxoriginy'),
  }
  const layers: TileLayer[] = []
  const solids: (Rect & Gate & { id?: string })[] = []
  const exits: Exit[] = []
  const npcs: NPC[] = []
  let spawn: Point | undefined
  let bounds: Rect | undefined

  function addObject(o: Json, offsetX: number, offsetY: number) {
    const kind = (string(o.type) ?? string(o.class) ?? '').toLowerCase()
    if (!['spawn', 'solid', 'bounds', 'npc', 'trigger', 'exit'].includes(kind)) return
    if (o.rotation || o.ellipse || o.polygon || (o.polyline && kind !== 'npc') || o.capsule)
      throw Error('请使用不旋转的点或矩形 ' + kind)
    const x = number(o.x, 'x') + offsetX
    const y = number(o.y, 'y') + offsetY
    if (kind === 'spawn') {
      if (spawn) throw Error('地图中只能有一个 spawn')
      spawn = { x, y }
      return
    }
    const p = properties(o)
    const name = string(o.name)
    const requires = string(p.requires)
    const unless = string(p.unless)
    const when = string(p.variable)
      ? {
          variable: String(p.variable),
          min: p.min === undefined ? undefined : number(p.min, 'min'),
          max: p.max === undefined ? undefined : number(p.max, 'max'),
        }
      : undefined
    if (kind === 'npc' || kind === 'trigger') {
      const zone =
        kind === 'trigger'
          ? { x, y, w: number(o.width, 'width'), h: number(o.height, 'height') }
          : undefined
      if (zone && (zone.w <= 0 || zone.h <= 0)) throw new RangeError('无效的事件区域')
      const id = name ?? 'npc-' + integer(o.id, 'NPC ID')
      if (npcs.some((n) => n.id === id)) throw Error('重复的 NPC ID ' + id)
      const text = string(p.text)
      const lines = options.script?.(string(p.script) ?? id, p) ?? (text ? [{ text }] : [])
      const extra = options.patrol?.(id, p)
      const route = o.polyline
        ? entries(o.polyline)
            .map((point) => ({
              x: x + number(point.x, 'polyline.x'),
              y: y + number(point.y, 'polyline.y'),
            }))
            .filter((pt) => pt.x !== x || pt.y !== y)
        : undefined
      const key = (k: string) => (p[k] === undefined ? undefined : number(p[k], k))
      let body: Rect | undefined
      if (['bodyWidth', 'bodyHeight', 'bodyX', 'bodyY'].some((k) => p[k] !== undefined)) {
        const w = number(p.bodyWidth, 'bodyWidth')
        const h = number(p.bodyHeight, 'bodyHeight')
        body = { w, h, x: key('bodyX') ?? -w / 2, y: key('bodyY') ?? -h / 2 }
        checkBody(body)
      }
      const patrol: Patrol | undefined =
        extra || route || p.radius !== undefined
          ? {
              facing: string(p.facing) as Direction | undefined,
              speed: key('speed'),
              pause: key('pause'),
              waypoints: route,
              chase:
                p.radius === undefined
                  ? undefined
                  : {
                      radius: number(p.radius, 'radius'),
                      speed: key('chaseSpeed'),
                      fov: key('fov'),
                      alert: key('alert'),
                      grace: key('grace'),
                      acceleration: key('acceleration'),
                      memory: key('memory'),
                    },
              ...extra,
            }
          : undefined
      npcs.push({
        id,
        x,
        y,
        name: string(p.label) ?? id,
        lines,
        zone,
        unless,
        requires,
        when,
        hiddenBy: string(p.hiddenBy),
        passable: p.passable === undefined ? !!patrol?.chase : p.passable === true,
        patrol,
        touch: key('touch'),
        ...(p.interactX !== undefined || p.interactY !== undefined
          ? { useOffset: { x: key('interactX') ?? 0, y: key('interactY') ?? 0 } }
          : {}),
        ...(body ? { body } : {}),
        ...(['interactRange', 'interactPriority', 'promptX', 'promptY'].some((k) => p[k] !== undefined)
          ? {
              interaction: {
                reach: key('interactRange'),
                priority: key('interactPriority'),
                promptX: key('promptX'),
                promptY: key('promptY'),
              },
            }
          : {}),
      })
      return
    }
    const rect = { x, y, w: number(o.width, 'width'), h: number(o.height, 'height') }
    if (rect.w <= 0 || rect.h <= 0) throw RangeError('无效的矩形 ' + kind)
    if (kind === 'solid')
      solids.push({
        ...rect,
        ...(name ? { id: name } : {}),
        ...(requires || unless || when ? { requires, unless, when } : {}),
      })
    if (kind === 'bounds') {
      if (bounds) throw Error('地图中只能有一个 bounds')
      bounds = rect
    }
    if (kind === 'exit') {
      const to = string(p.to) ?? name
      if (!to) throw Error('出口缺少目标房间')
      const destination =
        p.spawnX === undefined && p.spawnY === undefined
          ? undefined
          : { x: number(p.spawnX, 'spawnX'), y: number(p.spawnY, 'spawnY') }
      exits.push({ ...rect, to, requires, unless, when, spawn: destination })
    }
  }

  function visit(raw: unknown, ox = 0, oy = 0, alpha = 1, front = false, px = 1, py = 1, depth = 0) {
    if (depth > 128) throw RangeError('图层组嵌套过深')
    for (const layer of entries(raw)) {
      if (layer.visible === false) continue
      const x = ox + number(layer.offsetx ?? 0, 'offsetx') + number(layer.x ?? 0, 'x') * tileWidth
      const y = oy + number(layer.offsety ?? 0, 'offsety') + number(layer.y ?? 0, 'y') * tileHeight
      const opacity = alpha * number(layer.opacity ?? 1, 'opacity')
      const parallax = {
        x: number(px * number(layer.parallaxx ?? 1, 'parallaxx'), 'parallaxx'),
        y: number(py * number(layer.parallaxy ?? 1, 'parallaxy'), 'parallaxy'),
      }
      const foreground = front || properties(layer).foreground === true
      if (layer.type === 'group')
        visit(layer.layers, x, y, opacity, foreground, parallax.x, parallax.y, depth + 1)
      if (layer.type === 'objectgroup') {
        for (const o of entries(layer.objects)) if (o.visible !== false) addObject(o, x, y)
      }
      if (layer.type !== 'tilelayer') continue
      layers.push({
        ...layout(layer, cols, rows, infinite, read),
        name: string(layer.name) ?? '',
        x,
        y,
        opacity,
        parallax,
        foreground,
      })
    }
  }

  visit(map.layers)
  if (!spawn) throw Error('地图缺少 spawn 出生点')
  const area = fixed ?? mapExtent(layers, tileWidth, tileHeight, bounds)
  const tiles: TilePlane[] = []
  for (const [id, rule] of Object.entries(options.editable ?? {})) {
    const matching = layers.filter((l) => l.name === id)
    if (!id || matching.length !== 1) throw Error('可变图层须有唯一的可见图层名 ' + id)
    const layer = matching[0]
    if (rule.solid?.length && layer.parallax && (layer.parallax.x !== 1 || layer.parallax.y !== 1))
      throw Error('带视差的图层不能作为碰撞层 ' + id)
    layer.editable = true
    const { width: cols, height: rows, data, chunks, x, y } = layer
    const { solid, requires, unless, when } = rule
    tiles.push({
      id,
      cols,
      rows,
      tileWidth,
      tileHeight,
      x,
      y,
      ...(chunks ? { chunks } : { data }),
      solid,
      requires,
      unless,
      when,
    })
  }
  const room = {
    id: options.id,
    ...(tiles.length ? { tiles } : {}),
    spawn,
    solids,
    exits,
    npcs,
    bounds: bounds ?? { ...area },
  }
  return {
    room,
    width: area.w,
    height: area.h,
    ...(infinite ? { origin: { x: area.x, y: area.y } } : {}),
    tileWidth,
    tileHeight,
    layers,
    tilesets,
    parallaxOrigin,
  }
}

/** @brief 按原地图格号读取不可变图块，保留翻转位。范围外返回 undefined。运行中的改写值请读 world.tiles。 */
export function tileAt(layer: TileLayer, col: number, row: number) {
  if (layer.chunks) return layer.chunks.get(col, row)
  if (
    !Number.isInteger(col) ||
    !Number.isInteger(row) ||
    col < 0 ||
    row < 0 ||
    col >= layer.width ||
    row >= layer.height
  )
    return
  return layer.data[row * layer.width + col]
}

/** @brief 以目标为中心跟随，限制在地图边缘内，返回相机左上角整数像素位置。 */
export function cameraFor(map: TileMap, target: Point, width = 768, height = 432): Point {
  const clamp = (v: number, extent: number, span: number, start = 0) =>
    Math.max(Math.floor(start), Math.min(Math.ceil(start + extent - span), Math.round(v - span / 2)))
  return {
    x: clamp(target.x, map.width, width, map.origin?.x),
    y: clamp(target.y, map.height, height, map.origin?.y),
  }
}
