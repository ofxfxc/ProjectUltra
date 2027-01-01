/** @file 动态角色临时图集。先按行摆放，再一次回读整批，避免为每个角色单独同步画布。 */
import { StampBook, stampId, type InkVersion, type LocalStamp } from './stamp.ts'
import type { Rect, SpriteFrame } from '../../engine/index.ts'
import type { Ink } from '../../player/paint.ts'
import type { PixelTexture } from '../../player/space/billboard.ts'

/** @internal 仅在第一次浏览器绘制时创建，不影响 Node.js 剧情预检。 */
export function paper(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ink = canvas.getContext('2d', { willReadFrequently: true })
  if (!ink) throw Error('无法创建场景画布')
  ink.imageSmoothingEnabled = false
  return ink
}
export function image(c: Ink, width = c.canvas.width, height = c.canvas.height): PixelTexture {
  const { data } = c.getImageData(0, 0, width, height)
  return { width, height, pixels: new Uint32Array(data.buffer, data.byteOffset, width * height) }
}

/** @internal 同一张图集可以重复用于多帧和多批，每批只读取实际使用过的矩形范围。 */
export class InkSheet {
  private readonly ink: Ink
  private readonly cache = new StampBook()
  private right = 0
  private top = 0
  private bottom = 0
  private width = 0
  private readonly pending: ((atlas: PixelTexture) => void)[] = []
  constructor(w: number, h: number) {
    this.ink = paper(w, h)
  }
  add(
    box: Rect,
    paint: (c: Ink) => void,
    stamp: (atlas: PixelTexture, slot: SpriteFrame) => void,
    version?: InkVersion | LocalStamp,
  ) {
    const { w, h } = box
    const c = this.ink
    if (
      ![w, h, box.x, box.y].every(Number.isSafeInteger) ||
      w <= 0 ||
      h <= 0 ||
      w > c.canvas.width ||
      h > c.canvas.height
    )
      throw new RangeError('物件画幅超出临时图集')
    const paintId = stampId(version, box)
    const key = paintId && JSON.stringify([paintId, w, h])
    if (key !== undefined) {
      const cached = this.cache.get(key)
      if (cached) {
        const use = () =>
          stamp(cached, { x: 0, y: 0, w: cached.width, h: cached.height, trim: cached.trim })
        // 半透明贴图的顺序必须和原画笔一致。中间命中时也不拆开回读批次。
        if (this.pending.length) this.pending.push(use)
        else use()
        return
      }
    }
    if (this.right + w > c.canvas.width) {
      this.right = 0
      this.top = this.bottom
    }
    if (this.top + h > c.canvas.height) this.flush()
    const slot = { x: this.right, y: this.top, w, h }
    this.right += w
    this.bottom = Math.max(this.bottom, this.top + h)
    this.width = Math.max(this.width, this.right)
    c.save()
    try {
      c.beginPath()
      c.rect(slot.x, slot.y, w, h)
      c.clip()
      c.beginPath()
      c.translate(slot.x - box.x, slot.y - box.y)
      paint(c)
      this.pending.push((atlas) => {
        stamp(atlas, slot)
        if (key !== undefined) this.cache.put(key, atlas, slot)
      })
    } finally {
      c.restore()
    }
  }
  clear() {
    this.ink.clearRect(0, 0, this.width, this.bottom)
    this.pending.length = this.right = this.top = this.bottom = this.width = 0
  }
  flush() {
    if (!this.pending.length) return
    const atlas = image(this.ink, this.width, this.bottom)
    try {
      for (const stamp of this.pending) stamp(atlas)
    } finally {
      this.clear()
    }
  }
}
