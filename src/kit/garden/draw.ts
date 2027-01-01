/** @file 月池画笔。按相邻材质收边，动画、边缘和局部纹理共用有限的离屏图集。 */
import { ripple, illuminate } from './atmosphere.ts'
import { Pixel, random } from '../art/pixel.ts'
import type { Ink } from '../../player/paint.ts'
import type { Point } from '../../engine/index.ts'
import { garden, shore, wall } from './shore.ts'
import { inlay, medallion, stone, timber } from './stone.ts'
import { gardenSize as tile, gardenTiles, type GardenTile } from './palette.ts'

/** @brief 上、右、下、左四条外缘的位权为 1、2、4、8。variant 选择八种稳定纹理之一。 */
export interface GardenPaint {
  edges?: number
  variant?: number
  time?: number
}

/** @brief 一格内画出所有像素。放大、翻转和画面合成由调用方控制。 */
function pattern(p: Pixel, id: GardenTile, edges: number, seed: number, frame: number) {
  switch (id) {
    case 'pool':
    case 'deep':
      return shore(p, seed, edges, id === 'deep', frame)
    case 'grass':
    case 'bloom':
    case 'hedge':
      return garden(p, seed, edges, id === 'bloom', id === 'hedge')
    case 'wood':
      return timber(p, seed, edges)
    case 'wall':
      return wall(p, seed, edges)
    case 'light':
    case 'switch':
      return medallion(p, id === 'light', frame)
    case 'brass':
    case 'glass':
    case 'star':
      return inlay(p, id !== 'glass', id === 'star')
    case 'slate':
    case 'marble':
      return stone(p, seed, id === 'marble')
    case 'rail': {
      stone(p, seed)
      p.rect(0, 5, 12, 4, '#18263f')
      p.rect(0, 5, 12, 1, '#e5b870')
      p.rect(0, 6, 12, 1, '#8b5050')
      p.rect(4, 1, 4, 11, '#14203d')
      p.rect(5, 1, 2, 9, '#854a53')
      p.rect(5, 1, 1, 9, '#c37d5d')
      p.rect(3, 1, 6, 3, '#4f3449')
      p.rect(4, 0, 4, 3, '#ba7354')
      p.rect(4, 0, 4, 1, '#ffd67c')
      p.rect(4, 1, 1, 2, '#ecae6e')
      return
    }
    case 'petals': {
      stone(p, seed)
      const r = random(215 + 913 * seed)
      for (let i = 0; i < 9; i++) {
        const x = r() * 10,
          y = r() * 11
        p.rect(x, y + 1, 2, 1, '#1b2d49')
        p.rect(x, y, (i % 2) + 1, 1, i % 3 ? '#dc83ad' : '#ffc0cf')
      }
    }
  }
}

// drawImage 后再向同一张源图写入，浏览器可能为待绘命令保留整页快照。
// 分页只改变一次写入涉及的像素数，总槽位数和替换顺序不变。
const capacity = 1024
const columns = 4
const perPage = columns * columns
const pages: Ink[] = []
const index = new Map<number, number>()
const slots: number[] = []
let nextSlot = 0

/** @brief 按需分配小页。即使遍历全部地形，常驻图集也只有 1024 块。 */
function sheet(slot: number) {
  const i = Math.floor(slot / perPage)
  if (!pages[i]) {
    const page = document.createElement('canvas')
    page.width = page.height = columns * tile
    pages[i] = page.getContext('2d', { willReadFrequently: true })!
  }
  return pages[i]
}

/** @brief 绘制一个 24 × 24 的地面格，x 与 y 为左上角。切换碰撞属性不改变外形。 */
export function drawGardenTile(c: Ink, id: GardenTile, x: number, y: number, style: GardenPaint = {}) {
  const kind = gardenTiles.indexOf(id)
  if (kind < 0) throw RangeError('未知月池图案')
  let seed = (style.variant ?? 0) & 7,
    edges = (style.edges ?? 15) & 15
  const t = style.time ?? 0
  const water = id === 'pool' || id === 'deep'
  const plant = id === 'grass' || id === 'bloom' || id === 'hedge'
  if (!water && !plant && id !== 'wall' && id !== 'wood') edges = 0
  if (id === 'light' || id === 'switch' || id === 'glass' || id === 'star' || id === 'brass') seed = 0
  const frame = water || id === 'light' ? Math.floor(t * 5) & 7 : 0
  const key = ((kind * 16 + edges) * 8 + seed) * 8 + frame
  const cached = index.get(key)
  const slot = cached ?? nextSlot
  const atlas = sheet(slot)
  const x0 = (slot % columns) * tile,
    y0 = Math.floor((slot % perPage) / columns) * tile
  if (cached === undefined) {
    nextSlot = (nextSlot + 1) % capacity
    if (slots[slot] !== undefined) index.delete(slots[slot])
    slots[slot] = key
    atlas.save()
    try {
      atlas.translate(x0, y0)
      atlas.beginPath()
      atlas.rect(0, 0, tile, tile)
      atlas.clip()
      atlas.scale(2, 2)
      pattern(new Pixel(atlas), id, edges, seed, frame)
    } finally {
      atlas.restore()
    }
    index.set(key, slot)
  }
  c.drawImage(atlas.canvas, x0, y0, tile, tile, Math.round(x), Math.round(y), tile, tile)
}

function family(id?: GardenTile) {
  if (id === 'deep') return 'pool'
  if (id === 'bloom') return 'grass'
  return id
}

/** @brief 根据格号返回图案。空格只透过周围地灯的微光，便于叠在作者自己的远景上。 */
export type GardenReader = (col: number, row: number) => GardenTile | undefined

/**
 * @brief 只画相机能看到的格子。支持负坐标、相邻图案自动衔接和水面逐帧变化。
 * @param read 纯读函数。向外至多四格用于相邻接缝和屏外灯光。
 * @param time 逻辑秒。传相同时间可冻结动画。
 * @param visible 可选的格面筛选。跳过被遮挡的格面和水纹，仍参与相邻接缝与跨格照明。
 */
export function drawGarden(
  c: Ink,
  read: GardenReader,
  time: number,
  camera: Point = { x: 0, y: 0 },
  visible?: (tile: GardenTile, col: number, row: number) => boolean,
) {
  const x = Math.round(camera.x),
    y = Math.round(camera.y)
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y)) throw RangeError('相机坐标无效')
  const left = Math.floor(x / tile),
    top = Math.floor(y / tile)
  const w = Math.ceil((x + c.canvas.width) / tile) - left,
    h = Math.ceil((y + c.canvas.height) / tile) - top
  c.save()
  try {
    const lights: { x: number; y: number; kind: GardenTile; strength: number }[] = []
    // 光晕半径可超过两格。灯心刚离开屏幕时仍绘制相交的部分。
    const margin = 3
    const rowAt = (j: number) =>
      Array.from({ length: w + 2 * margin + 2 }, (_, i) => read(i + left - margin - 1, j))
    let above = rowAt(top - margin - 1),
      center = rowAt(top - margin)
    for (let j = -margin; j < h + margin; j++) {
      const row = top + j
      const below = rowAt(row + 1)
      for (let i = -margin; i < w + margin; i++) {
        const k = i + margin + 1
        const id = center[k]
        if (!id) continue
        const col = left + i
        const px = col * tile - x,
          py = row * tile - y
        if (id === 'light' || id === 'star') {
          const near = [above[k], center[k + 1], below[k], center[k - 1]].filter(
            (t) => t === 'light',
          ).length
          lights.push({ x: px, y: py, kind: id, strength: 1 / (1 + 0.17 * near * near) })
        }
        if (i < 0 || j < 0 || i >= w || j >= h) continue
        if (visible && !visible(id, col, row)) continue
        const kind = family(id)
        const diff = (other?: GardenTile) =>
          other === undefined ? kind !== 'pool' : family(other) !== kind
        const edges =
          (diff(above[k]) ? 1 : 0) |
          (diff(center[k + 1]) ? 2 : 0) |
          (diff(below[k]) ? 4 : 0) |
          (diff(center[k - 1]) ? 8 : 0)
        const variant =
          (((col + 11) * 73856093) ^ ((row - 4) * 19349663) ^ Math.imul(col * row, 803)) >>> 6
        drawGardenTile(c, id, px, py, { edges, variant, time })
        if (kind === 'pool' && !edges) ripple(c, px, py, time, variant, id === 'pool')
      }
      above = center
      center = below
    }
    if (!lights.length) return
    c.globalCompositeOperation = 'lighter'
    const alpha = c.globalAlpha
    for (const light of lights)
      illuminate(c, light.kind, light.x, light.y, time, alpha * light.strength, x, y)
  } finally {
    c.restore()
  }
}
