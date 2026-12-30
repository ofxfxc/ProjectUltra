/** @file 离线像素画的几何工具，不依赖任何样例的画风、动作或色表。 */
import type { Pixel } from './iris/ink.ts'

/** @brief 局部平移和翻转，所有图层的原点按像素对齐。 */
export function at(p: Pixel, x: number, y: number, paint: () => void, flip = false) {
  p.c.save()
  p.c.translate(x + (flip ? 1 : 0), y)
  if (flip) p.c.scale(-1, 1)
  try {
    paint()
  } finally {
    p.c.restore()
  }
}
export function disc(p: Pixel, x: number, y: number, r: number, ...colors: string[]) {
  for (const color of colors) {
    p.oval(x, y, r, r, color)
    r--
  }
}
/** @brief 裁片水平环绕，云和楼顶在接缝处保持连续。 */
export function wrap(p: Pixel, x: number, y: number, w: number, h: number, color: string, size = 384) {
  const a = ((Math.round(x) % size) + size) % size
  const left = Math.min(size - a, Math.round(w))
  if (left > 0) p.rect(a, y, left, h, color)
  if (left < w) p.rect(0, y, w - left, h, color)
}
export function box(p: Pixel, x: number, y: number, w: number, h: number, rim: string, face: string) {
  p.rect(x, y, w, h, rim)
  p.rect(x + 1, y + 1, w - 2, h - 2, face)
}
