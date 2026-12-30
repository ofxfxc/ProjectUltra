import type { Arena, Bullet } from '../../engine/index.ts'
import type { Ink } from '../paint.ts'

/** @brief 绘制器与高密度像素缓存共享调色板，只接受完整十六进制 RGB。 */
export function colorOf(b: Bullet) {
  if (b.dash === 'bounce') return '#51c8ff'
  if (b.dash === 'parry') return '#ff68db'
  if (b.dash === 'break' || b.durability) return '#369aff'
  if (b.exposure) return '#ae72ff'
  if (b.blocks && b.blocks > 1) return '#ffb632'
  if (b.rule === 'moving') return '#45e3ff'
  if (b.rule === 'still') return '#ff9434'
  if (b.rule === 'tp') return '#ffdc51'
  if (b.rule === 'heal') return '#49ff73'
  return b.kind === 'gold' ? '#ffcf54' : b.kind === 'ice' ? '#88c1ff' : '#ffffff'
}

const packed = new Map<string, number>()
function rgba(hex: string) {
  let value = packed.get(hex)
  if (value === undefined) {
    const rgb = parseInt(hex.slice(1), 16)
    value = new Uint32Array(new Uint8Array([rgb >>> 16, rgb >>> 8, rgb, 255]).buffer)[0]
    packed.set(hex, value)
  }
  return value
}
const hole = rgba('#090913')
const dark = rgba('#1c1933')
const spans = Array.from({ length: 17 }, (_, r) =>
  Int8Array.from({ length: r * 2 }, (_, i) => Math.round(Math.sqrt(r * r - (i - r + 0.5) ** 2))),
)

/** @brief 投射小型、不透明的像素弹。逐行写入 RGBA，按发射顺序覆盖，一帧只向主画布提交一次。 */
export class Raster {
  private readonly width: number
  private readonly height: number
  private readonly ink: Ink
  private readonly image: ImageData
  private readonly pixels: Uint32Array

  constructor(width: number, height: number) {
    const canvas = document.createElement('canvas')
    this.width = canvas.width = width
    this.height = canvas.height = height
    this.ink = canvas.getContext('2d')!
    this.image = this.ink.createImageData(width, height)
    this.pixels = new Uint32Array(this.image.data.buffer)
  }

  private circle(x: number, y: number, r: number, color: number) {
    const rows = spans[r]
    const pixels = this.pixels
    const w = this.width
    const end = Math.min(r * 2, this.height - y + r)
    for (let j = Math.max(0, r - y); j < end; j++) {
      const n = rows[j],
        start = (y - r + j) * w
      const right = start + Math.min(w, x + n)
      for (let i = start + Math.max(0, x - n); i < right; i++) pixels[i] = color
    }
    if (r > 3) {
      for (let j = Math.max(0, y - 2); j < Math.min(this.height, y + 2); j++) {
        const start = j * w
        for (let i = Math.max(0, x - 2); i < Math.min(w, x + 2); i++)
          if (j === y - 2 || j === y + 1 || i === x - 2 || i === x + 1) pixels[start + i] = hole
      }
    }
  }

  private rect(x: number, y: number, w: number, h: number, angle: number, color: number) {
    const u = Math.cos(angle),
      v = Math.sin(angle)
    const half = w / 2,
      high = h / 2,
      ring = w > 9 && h > 9
    const dx = Math.ceil(Math.abs(half * u) + Math.abs(high * v)),
      dy = Math.ceil(Math.abs(half * v) + Math.abs(high * u))
    const left = Math.max(0, x - dx),
      right = Math.min(this.width, x + dx)
    const bottom = Math.min(this.height, y + dy)
    for (let j = Math.max(0, y - dy); j < bottom; j++) {
      const start = j * this.width
      const a = (left - x + 0.5) * u + (j - y + 0.5) * v
      const b = -(left - x + 0.5) * v + (j - y + 0.5) * u
      for (let i = left; i < right; i++) {
        const m = Math.abs(a + (i - left) * u),
          n = Math.abs(b - (i - left) * v)
        if (m < half && n < high)
          this.pixels[start + i] = ring && m < half - 3 && n < high - 3 ? dark : color
      }
    }
  }

  draw(c: Ink, a: Arena, left: number, top: number, first: number, end: number) {
    this.pixels.fill(0)
    for (let i = first; i < end; i++) {
      const b = a.bullets[i]
      const x = Math.round(b.x) - left,
        y = Math.round(b.y) - top
      const r = b.extent
      if (x + r < 0 || x - r > this.width || y + r < 0 || y - r > this.height) continue
      const color = rgba(colorOf(b))
      if (b.shape?.type === 'rect') this.rect(x, y, b.shape.width, b.shape.height, b.angle, color)
      else this.circle(x, y, Math.max(1, Math.round(b.radius)), color)
    }
    this.ink.putImageData(this.image, 0, 0)
    c.drawImage(this.ink.canvas, left, top)
  }
}

const cache = new WeakMap<Ink, { w: number; h: number; raster: Raster }>()

export const threshold = 320

/** @brief 合并连续的小弹体。预警或特殊画笔分隔前后两段，保留遮挡关系。返回合批数量。 */
export function rasterize(
  c: Ink,
  a: Arena,
  single: (b: Bullet) => void,
  customKinds?: readonly string[],
  brushes?: ReadonlyMap<string, unknown>,
) {
  const { left, top, right, bottom } = a.box
  const x = Math.floor(left),
    y = Math.floor(top)
  const w = Math.ceil((right - x) / 64) * 64,
    h = Math.ceil((bottom - y) / 64) * 64
  const count = a.bullets.length
  let first = 0,
    batched = 0
  const flush = (end: number) => {
    if (end - first < threshold) {
      for (let j = first; j < end; j++) single(a.bullets[j])
      return
    }
    let batch = cache.get(c)
    if (!batch || batch.w < w || batch.h < h) {
      batch = { w, h, raster: new Raster(w, h) }
      cache.set(c, batch)
    }
    batch.raster.draw(c, a, x, y, first, end)
    batched += end - first
  }
  if (count < threshold || w * h > 1024 * 768 || w > 4096 || h > 4096) {
    for (const b of a.bullets) single(b)
    return 0
  }
  for (let i = 0; i < count; i++) {
    const b = a.bullets[i]
    if (
      b.warning > b.age ||
      b.dash === 'parry' ||
      b.dash === 'bounce' ||
      b.altitude ||
      b.rule === 'tp' ||
      b.exposure ||
      b.kind === 'pulse' ||
      b.shape?.type === 'capsule' ||
      (b.shape ? b.extent > 48 || b.shape.width % 2 !== 0 || b.shape.height % 2 !== 0 : b.radius > 16) ||
      customKinds?.includes(b.kind) ||
      brushes?.has(b.brush ?? b.kind)
    ) {
      flush(i)
      single(b)
      first = i + 1
    }
  }
  flush(count)
  return batched
}
