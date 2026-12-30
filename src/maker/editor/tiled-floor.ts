/** @file 一幕剧场与 Tiled 之间的可逆地面交换格式。只传递地面、条件和踏板，不读取外部资源。 */
import { prepare } from '../../engine/tiles/data.ts'
import { gardenId, gardenKind, gardenSolids, gardenSize as unit, gardenTiles } from '../../kit/index.ts'
import {
  cellAt,
  cols,
  rows,
  size,
  patchKeys,
  sheet,
  readGround,
  type Ground,
  type Sheet,
  type Plate,
} from '../project/ground.ts'

const marker = 'ProjectUltra/Ground/1'
const tileCount = gardenTiles.length
export const atlasColumns = 8
const sheets = ['base', ...patchKeys] as const
const shape = { width: cols, height: rows }
const tileSize = { tilewidth: unit, tileheight: unit }
const field = (name: string, value: string) => ({ name, type: 'string', value })

function id(value: number) {
  const kind = gardenKind(value)
  return kind ? gardenTiles.indexOf(kind) + 1 + (gardenSolids.includes(value) ? tileCount : 0) : 0
}
function object(p: Plate, i: number) {
  return {
    id: i + 1,
    name: p.channel,
    type: 'Plate',
    point: true,
    visible: true,
    x: ((p.cell % cols) + 0.5) * unit,
    y: (Math.floor(p.cell / cols) + 0.5) * unit,
    width: 0,
    height: 0,
    rotation: 0,
    properties: [field('edge', p.edge), field('write', p.write)],
  }
}

/** @brief 低编号半张图集可通行，高编号半张图集阻挡。隐藏覆盖层不影响其保存或导入。 */
export function toTiled(g: Ground) {
  const layers = sheets.map((key, i) => ({
    id: i + 1,
    name: key,
    type: 'tilelayer',
    ...shape,
    x: 0,
    y: 0,
    visible: key === 'base',
    opacity: 1,
    data: sheet(g, key)?.map(id) ?? Array<number>(size).fill(0),
  }))
  const pads = {
    id: layers.length + 1,
    name: 'plates',
    type: 'objectgroup',
    draworder: 'topdown',
    objects: g.plates.map(object),
    visible: true,
    opacity: 1,
    x: 0,
    y: 0,
  }
  const tileset = {
    columns: atlasColumns,
    firstgid: 1,
    name: 'UltraGarden',
    ...tileSize,
    image: 'garden.png',
    imagewidth: atlasColumns * unit,
    imageheight: ((2 * tileCount) / atlasColumns) * unit,
    margin: 0,
    spacing: 0,
    tilecount: 2 * tileCount,
  }
  return {
    version: '1.10',
    type: 'map',
    orientation: 'orthogonal',
    renderorder: 'right-down',
    infinite: false,
    ...shape,
    ...tileSize,
    nextlayerid: pads.id + 1,
    nextobjectid: g.plates.length + 1,
    properties: [field('format', marker)],
    tilesets: [tileset],
    layers: [...layers, pads],
  }
}

type ErrorKey = 'format' | 'layers' | 'tile' | 'plates' | 'encoding'
export class FloorFormatError extends RangeError {
  readonly key: ErrorKey
  readonly location: string
  constructor(key: ErrorKey, location = '') {
    super(key + ' ' + location)
    this.key = key
    this.location = location
  }
}
function expect(ok: unknown, key: ErrorKey, at = ''): asserts ok {
  if (!ok) throw new FloorFormatError(key, at)
}

type Row = Record<string, unknown>
function row(value: unknown, key: ErrorKey = 'format'): Row {
  expect(value && typeof value === 'object' && !Array.isArray(value), key)
  return value as Row
}
function prop(source: Row, name: string) {
  if (!Array.isArray(source.properties)) return
  return source.properties.find((p) => p && p.name === name)?.value as unknown
}

function pads(layer: Row) {
  const raw = layer.objects
  expect(layer.type === 'objectgroup' && Array.isArray(raw) && raw.length <= size, 'plates')
  const used = new Set<number>()
  return raw.map((value, i) => {
    const o = row(value, 'plates')
    const x = o.x,
      y = o.y
    expect(
      o.point === true &&
        typeof x === 'number' &&
        typeof y === 'number' &&
        Number.isFinite(x) &&
        Number.isFinite(y),
      'plates',
      '#' + (i + 1),
    )
    const cell = cellAt({ x, y })
    expect(cell >= 0 && !used.has(cell), 'plates', '#' + (i + 1))
    used.add(cell)
    return { cell, channel: o.name, edge: prop(o, 'edge'), write: prop(o, 'write') }
  })
}

function decode(value: number, key: Sheet, i: number) {
  if (!value && key !== 'base') return 0
  expect(
    value >= 1 && value <= tileCount * 2,
    'tile',
    key + ' (' + (i % cols) + ', ' + Math.floor(i / cols) + ')',
  )
  return gardenId(gardenTiles[(value - 1) % tileCount], value > tileCount)
}

/** @brief 读取本页导出的有限正交图。Tiled 可改为 Base64、gzip 或 zlib。对层名、偏移、编号和踏板逐项校验。 */
export async function fromTiled(input: unknown): Promise<Ground> {
  const m = row(input)
  expect(
    m.type === 'map' &&
      m.orientation === 'orthogonal' &&
      !m.infinite &&
      m.width === cols &&
      m.height === rows &&
      m.tilewidth === unit &&
      m.tileheight === unit &&
      prop(m, 'format') === marker,
    'format',
  )
  expect(Array.isArray(m.tilesets) && m.tilesets.length === 1, 'format')
  const atlas = row(m.tilesets[0])
  expect(
    atlas.firstgid === 1 &&
      atlas.name === 'UltraGarden' &&
      atlas.columns === atlasColumns &&
      atlas.tilecount === tileCount * 2 &&
      atlas.tilewidth === unit &&
      atlas.tileheight === unit &&
      !atlas.source,
    'format',
  )
  expect(Array.isArray(m.layers) && m.layers.length <= sheets.length + 1, 'layers')
  const seen = new Set<string>()
  const grids = []
  let plates: ReturnType<typeof pads> | undefined
  for (const raw of m.layers) {
    const layer = row(raw, 'layers')
    const key = layer.name
    expect(
      typeof key === 'string' &&
        !seen.has(key) &&
        !layer.offsetx &&
        !layer.offsety &&
        !layer.x &&
        !layer.y,
      'layers',
    )
    seen.add(key)
    if (key === 'plates') {
      plates = pads(layer)
      continue
    }
    expect(
      sheets.some((k) => k === key) &&
        layer.type === 'tilelayer' &&
        layer.width === cols &&
        layer.height === rows &&
        !layer.chunks,
      'layers',
    )
    grids.push({
      type: 'tilelayer',
      name: key,
      ...shape,
      encoding: layer.encoding,
      compression: layer.compression,
      data: layer.data,
    })
  }
  expect(seen.has('base') && plates, 'layers')
  // 把所有命名条件层当作数据读取。可见性仅供 Tiled 内的绘制预览使用。
  const source = { orientation: 'orthogonal', ...shape, ...tileSize, layers: grids }
  const read = await prepare(source, sheets.length * size, {}).catch(() => {
    throw new FloorFormatError('encoding')
  })
  const layers: Ground['layers'] = {}
  let base: number[] = []
  for (const layer of grids) {
    const key = layer.name as Sheet
    let data: number[]
    try {
      data = read(layer, layer, cols, rows)
    } catch {
      throw new FloorFormatError('encoding', key)
    }
    const cells = data.map((v, i) => decode(v, key, i))
    if (key === 'base') base = cells
    else layers[key] = cells
  }
  try {
    return readGround({ base, layers, plates })
  } catch {
    throw new FloorFormatError('plates')
  }
}
