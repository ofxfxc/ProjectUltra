/** @file 有限正交 Tiled JSON 导入。只处理传入的数据，不读取外部文件。 */
import type { Patrol, Direction, Gate } from './world/model.ts'
import type { Room, Point, Rect, Exit, NPC, Line } from './world.ts'

/** @brief Tiled 基本属性，使用编辑器中的原始属性名。 */
export type TileProperties = Readonly<Record<string, string | number | boolean>>

/** @brief 给房间分配稳定标识，并将编辑器的脚本键映射到项目对话。 */
export interface TiledOptions {
  id: string
  script?: (name: string, properties: TileProperties) => readonly Line[]
  /** @brief 用对象名和属性覆盖 NPC 的行走、警觉或冲刺参数。 */
  patrol?: (id: string, properties: TileProperties) => Patrol | undefined
  /** @brief 外部 TSJ 数据表，按 Tiled 中的 source 路径查找。 */
  tilesets?: Readonly<Record<string, unknown>>
}

/** @brief 图集元数据。图片由渲染层按 firstgid 提供。 */
export interface TileSet {
  firstgid: number
  columns: number
  count?: number
  margin: number
  spacing: number
  image?: string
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
  data: readonly number[]
}

/** @brief room 交给游戏逻辑，其他字段供渲染。地图的宽高以像素为单位。 */
export interface TileMap {
  room: Room
  width: number
  height: number
  tileWidth: number
  tileHeight: number
  layers: TileLayer[]
  tilesets: TileSet[]
}

type Json = Record<string, unknown>

function object(value: unknown): Json {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw TypeError('需要 Tiled JSON 对象')
  return value as Json
}

function entries(value: unknown): Json[] {
  if (!Array.isArray(value)) throw TypeError('需要 Tiled JSON 数组')
  return value.map(object)
}

function number(value: unknown, field: string) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw TypeError('无效数字 ' + field)
  return value
}

function integer(value: unknown, field: string, min = 1) {
  const n = number(value, field)
  if (!Number.isSafeInteger(n) || n < min) throw RangeError('无效整数 ' + field)
  return n
}

function string(value: unknown) {
  return typeof value === 'string' && value ? value : undefined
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

function tileset(raw: Json, options: TiledOptions, w: number, h: number): TileSet {
  const firstgid = integer(raw.firstgid, 'firstgid')
  const source = string(raw.source)
  if (source && !Object.hasOwn(options.tilesets ?? {}, source)) throw Error('缺少外部图集 ' + source)
  const set = source ? object(options.tilesets?.[source]) : raw
  if ((set.tilewidth ?? w) !== w || (set.tileheight ?? h) !== h)
    throw RangeError('图集与地图的格子尺寸必须一致')
  return {
    firstgid,
    columns: integer(set.columns, 'columns'),
    count: set.tilecount === undefined ? undefined : integer(set.tilecount, 'tilecount'),
    margin: integer(set.margin ?? 0, 'margin', 0),
    spacing: integer(set.spacing ?? 0, 'spacing', 0),
    image: string(set.image),
  }
}

/**
 * @brief 导入对象层、图块层与嵌套图层组。需要一个 spawn 点。
 * @param data 已解析的 Tiled JSON 地图。
 * @param options 房间标识、脚本映射及可选的外部图集。
 * @throws Error 不支持的坐标系、压缩层或无效几何数据。
 */
export function importTiled(data: unknown, options: TiledOptions): TileMap {
  const map = object(data)
  if (map.orientation !== 'orthogonal' || map.infinite) throw Error('仅支持有限正交地图')
  const cols = integer(map.width, 'width')
  const rows = integer(map.height, 'height')
  const tileWidth = integer(map.tilewidth, 'tilewidth')
  const tileHeight = integer(map.tileheight, 'tileheight')
  const width = integer(cols * tileWidth, '地图像素宽')
  const height = integer(rows * tileHeight, '地图像素高')
  const tilesets = entries(map.tilesets ?? [])
    .map((raw) => tileset(raw, options, tileWidth, tileHeight))
    .sort((a, b) => a.firstgid - b.firstgid)
  const layers: TileLayer[] = []
  const solids: (Rect & Gate)[] = []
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
        touch: p.touch === undefined ? undefined : number(p.touch, 'touch'),
      })
      return
    }
    const rect = { x, y, w: number(o.width, 'width'), h: number(o.height, 'height') }
    if (rect.w <= 0 || rect.h <= 0) throw RangeError('无效的矩形 ' + kind)
    if (kind === 'solid')
      solids.push(requires || unless || when ? { ...rect, requires, unless, when } : rect)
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

  function visit(raw: unknown, ox = 0, oy = 0, alpha = 1, front = false) {
    for (const layer of entries(raw)) {
      if (layer.visible === false) continue
      const x = ox + number(layer.offsetx ?? 0, 'offsetx') + number(layer.x ?? 0, 'x') * tileWidth
      const y = oy + number(layer.offsety ?? 0, 'offsety') + number(layer.y ?? 0, 'y') * tileHeight
      const opacity = alpha * number(layer.opacity ?? 1, 'opacity')
      const foreground = front || properties(layer).foreground === true
      if (layer.type === 'group') visit(layer.layers, x, y, opacity, foreground)
      if (layer.type === 'objectgroup') {
        for (const o of entries(layer.objects)) if (o.visible !== false) addObject(o, x, y)
      }
      if (layer.type !== 'tilelayer') continue
      const w = integer(layer.width ?? cols, '图层宽')
      const h = integer(layer.height ?? rows, '图层高')
      if (!Array.isArray(layer.data) || layer.compression || layer.chunks)
        throw Error('图块层需要未压缩的 JSON 数字数组')
      if (layer.data.length !== w * h) throw RangeError('图块层数据长度错误')
      const data = layer.data.map((value) => {
        const gid = integer(value, 'GID', 0)
        if (gid > 0xffffffff) throw RangeError('GID 超出 32 位')
        return gid
      })
      layers.push({
        name: string(layer.name) ?? '',
        x,
        y,
        width: w,
        height: h,
        opacity,
        foreground,
        data,
      })
    }
  }

  visit(map.layers)
  if (!spawn) throw Error('地图缺少 spawn 出生点')
  const room = {
    id: options.id,
    spawn,
    solids,
    exits,
    npcs,
    bounds: bounds ?? { x: 0, y: 0, w: width, h: height },
  }
  return { room, width, height, tileWidth, tileHeight, layers, tilesets }
}

/** @brief 以目标为中心跟随，限制在地图边缘内，返回相机左上角整数像素位置。 */
export function cameraFor(map: TileMap, target: Point, width = 768, height = 432): Point {
  const clamp = (v: number, extent: number, span: number) =>
    Math.max(0, Math.min(extent - span, Math.round(v - span / 2)))
  return { x: clamp(target.x, map.width, width), y: clamp(target.y, map.height, height) }
}
