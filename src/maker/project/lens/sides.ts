/** @file 为地图的凸起边缘绘制可平铺的像素切面。高度改变时按实际行数增减砖缝、木节和铆钉。 */
import type { GardenTile } from '../../../kit/index.ts'
import { pixelTexture, type PixelTexture } from '../../../player/index.ts'

type Paint = (x: number, y: number, h: number) => number
type Material = readonly [Paint, readonly number[]]
const noise = (x: number, y: number) => (x * 31 + y * 43 + x * y * 17 + 11) % 127
const brick: Paint = (x, y, h) => {
  if (!y) return x % 12 === 0 ? 3 : 5
  if (y === 1) return x % 12 === 0 ? 1 : 3
  if (y === 2 || y === h - 1) return 0
  if (y >= h - 3 && h >= 11) return y === h - 3 ? 3 : 1
  const row = Math.floor((y - 3) / 5)
  const col = (x + 6 * (row % 2)) % 12
  const v = (y - 3) % 5
  if (!col || v === 4) return 0
  if (!v) return noise(x, row) % 6 ? 3 : 2
  if ((col === 1 || col === 10) && v < 2) return 3
  if (y > 4 && row % 3 === 0) return 1
  return noise(x, 11 + row) % 4 === 0 ? 1 : v === 2 && noise(x, y) % 13 === 0 ? 4 : 2
}
const wood: Paint = (x, y, h) => {
  const v = y % 5,
    k = (x + 7 * Math.floor(y / 5)) % 12
  if (!y) return 5
  if (y === h - 1 || v === 4 || !k) return 0
  if (v === 0) return 4
  if ((k === 1 || k === 11) && v === 2) return 1
  return noise(x, y) % 9 > 1 && v !== 3 ? 2 : 3
}
const leaves: Paint = (x, y, h) => {
  if (y >= h - 2) return y === h - 1 ? 0 : 1
  const row = Math.floor((y + (x % 2)) / 3)
  const vine = (x + Math.floor(y / 4)) % 8
  if ((x === 3 || x === 14 || x === 20) && y < 4 + (noise(x, 5) % 9)) return y % 3 === 2 ? 5 : 4
  const k = noise((x + row) % 24, row) % 6
  if (y <= 1) return k > 3 ? 5 : 4
  if (vine < 2 && k > 3) return 4
  return Math.max(0, Math.min(4, k - Number(y > h / 2) - Number((x + y) % 4 === 0)))
}
const rail: Paint = (x, y, h) => {
  if (!y || y === h - 3) return 5
  if (y === 1 || y === h - 2) return 3
  if (y === h - 1 || y === 2) return 0
  const k = x % 12
  if (k <= 3) {
    if (k === 2 && (y === 4 || y === h - 5)) return 5
    return [0, 3, 2, 1][k]
  }
  return y === 3 || k === 4 ? 0 : (k + y) % 8 === 0 ? 2 : 1
}
const current: Paint = (x, y, h) => {
  if (!y) return 5
  const bend = Math.floor(2 * Math.sin(y * 0.47 + x * 0.7))
  const glint = (noise(x + bend + 2, 11) + y * 3) % 17
  return y > h - 3 ? 1 : glint < 1 ? 4 : glint < 3 ? 3 : x % 7 < 3 ? 1 : 2
}
const edge: Paint = (x, y, h) => {
  if (y < 2) return y ? 1 : 4
  if (y === h - 1 || x === 0) return 0
  if (y === h - 3) return x < 7 ? 3 : 2
  if ((x === 2 || x === 22) && y === 3) return 5
  return y === 2 || x === 1 ? 3 : 1
}
const stone = [0x10142b, 0x171e39, 0x212c49, 0x304160, 0x465979, 0x6c879e]
const forest = [0x061a2b, 0x0b2733, 0x103537, 0x174849, 0x226358, 0x429573]
const metal = [0x170e25, 0x322039, 0x573349, 0x885039, 0xb17445, 0xf3b569]
const blue = [0x060f27, 0x0a1d40, 0x102b50, 0x184469, 0x296682, 0x50acba]
const gold = [0x271329, 0x59263b, 0x8c4844, 0xcd7554, 0xffad61, 0xffeb9e]
const brass: Material = [rail, metal]
const hedge: Material = [leaves, forest]
const liquid: Material = [current, blue]
const fabric: Record<GardenTile | 'base', Material> = {
  wall: [brick, stone],
  slate: [brick, stone],
  marble: [brick, [0x192039, 0x283350, 0x374860, 0x5d6a81, 0x768a9e, 0xa4c0cc]],
  wood: [wood, [0x1b1222, 0x331b2d, 0x522939, 0x703c41, 0x945751, 0xcc895c]],
  hedge,
  grass: hedge,
  bloom: hedge,
  petals: hedge,
  rail: brass,
  brass,
  star: [rail, gold],
  switch: brass,
  light: [rail, gold],
  deep: liquid,
  pool: liquid,
  glass: [rail, blue],
  base: [edge, [0x0b0b22, 0x151530, 0x1b1a3c, 0x2a2346, 0x494069, 0x9d7f90]],
}
const cache = new Map<string, PixelTexture>()
function paint(tile: keyof typeof fabric, h: number, shadow: boolean) {
  const key = tile + '/' + h + '/' + shadow
  const ready = cache.get(key)
  if (ready) return ready
  const [pattern, palette] = fabric[tile]
  const swatches = Object.fromEntries(
    palette.map((rgb, i) => [i, shadow ? ((rgb >>> 1) & 0x7f7f7f) + ((rgb >>> 3) & 0x1f1f1f) : rgb]),
  )
  const rows = Array.from({ length: h }, (_, y) =>
    Array.from({ length: 24 }, (_, x) => pattern(x, y, h)).join(''),
  )
  const image = pixelTexture(rows, swatches)
  if (cache.size >= 96) cache.delete(cache.keys().next().value!)
  cache.set(key, image)
  return image
}

/** @brief 纹理每两格重复一次。镜头展平时只改变立体面的高度，不逐帧生成中间材质。 */
export function siding(tile: keyof typeof fabric, height: number, span: number, depth = 24) {
  const h = Math.max(1, Math.ceil(height / 2))
  const texture = paint(tile, h, false),
    shade = paint(tile, h, true)
  return {
    front: { texture, repeatX: span / 48 },
    back: { texture: shade, repeatX: span / 48 },
    left: { texture: shade, repeatX: depth / 48 },
    right: { texture: shade, repeatX: depth / 48 },
  }
}
