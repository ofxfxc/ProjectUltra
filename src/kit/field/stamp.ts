/** @file 跨帧保存重复使用的画笔结果。只接受主动提供内容版本的物件。 */
import type { Rect, SpriteFrame } from '../../engine/index.ts'
import type { PixelTexture } from '../../player/space/billboard.ts'
import type { CastItem } from '../cast.ts'

/** @brief 像素内容的稳定标识。帧或配色改变时需换用新的字符串或有限数值。 */
export type InkVersion = string | number
/** @brief 纯局部笔画的内容标识与绘制原点。框和原点同步平移时可以复用，不跟随世界坐标变化。 */
export interface LocalStamp {
  local: InkVersion
  x: number
  y: number
}
/** @brief 按绘制对象选用世界或局部缓存键。返回 undefined 表示本次不复用。 */
export type StampKey = (item: CastItem) => InkVersion | LocalStamp | undefined

function usable(v: unknown) {
  return typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
}

/** @internal 将原点换算为画框内偏移。与普通标识严格隔离，避免误用旧版本。 */
export function stampId(version: InkVersion | LocalStamp | undefined, box?: Rect) {
  if (typeof version === 'object' && version) {
    const { local, x, y } = version
    if (!usable(local) || !Number.isFinite(x) || !Number.isFinite(y)) return
    return ['local', local, x - (box?.x ?? 0), y - (box?.y ?? 0)]
  }
  if (usable(version)) return ['world', version, box?.x, box?.y]
}

/** @internal 同一张临时图集的其它格子随即回收，绝不能让一张小图长期占住整个图集。 */
export function sliceInk(atlas: PixelTexture, { x, y, w, h }: Rect): PixelTexture {
  if (x === 0 && y === 0 && w === atlas.width && h === atlas.height) return atlas
  const pixels = new Uint32Array(w * h)
  for (let i = 0; i < h; i++) {
    const from = (y + i) * atlas.width + x
    pixels.set(atlas.pixels.subarray(from, from + w), i * w)
  }
  return { width: w, height: h, pixels }
}

/** @internal 只裁掉全零的外边。保留格内空洞、阴影和淡入时只有一级 alpha 的像素。 */
function content(atlas: PixelTexture, slot: Rect): SpriteFrame {
  const { x, y, w, h } = slot
  const { pixels, width } = atlas
  const first = y * width + x
  if (pixels[first] && pixels[first + (h - 1) * width + w - 1]) return slot
  let left = w,
    right = 0,
    top = h,
    bottom = 0
  for (let row = 0, start = first; row < h; row++, start += width) {
    let lo = 0
    while (lo < w && !pixels[start + lo]) lo++
    if (lo === w) continue
    let hi = w
    while (!pixels[start + hi - 1]) hi--
    if (lo < left) left = lo
    if (hi > right) right = hi
    if (row < top) top = row
    bottom = row + 1
  }
  if (left === 0 && top === 0 && right === w && bottom === h) return slot
  // 全空的动画帧也要可复用，保留一格透明像素。
  if (bottom === 0) return { x, y, w: 1, h: 1, trim: { x: 0, y: 0, w, h } }
  return { x: x + left, y: y + top, w: right - left, h: bottom - top, trim: { x: left, y: top, w, h } }
}

/** @internal 同时限制像素和条目数，默认一张地图至多 4 MiB 的像素。命中提升最近使用顺序。 */
export class StampBook {
  private entries = new Map<string, PixelTexture & Pick<SpriteFrame, 'trim'>>()
  private pixels = 0
  private limit: number
  constructor(limit = 1024 * 1024) {
    if (!Number.isSafeInteger(limit) || limit < 0) throw RangeError('场景画幅预算无效')
    this.limit = limit
  }
  get(key: string) {
    const entry = this.entries.get(key)
    if (entry) {
      this.entries.delete(key)
      this.entries.set(key, entry)
    }
    return entry
  }
  private forget(key: string) {
    const old = this.entries.get(key)
    if (old) {
      this.pixels -= old.width * old.height
      this.entries.delete(key)
    }
  }
  put(key: string, atlas: PixelTexture, slot: Rect) {
    this.forget(key)
    if (!this.limit) return
    const frame = content(atlas, slot)
    const count = frame.w * frame.h
    if (count > this.limit) return
    while (this.pixels + count > this.limit || this.entries.size >= 192)
      this.forget(this.entries.keys().next().value!)
    const image = sliceInk(atlas, frame)
    this.entries.set(key, frame.trim ? { ...image, trim: frame.trim } : image)
    this.pixels += count
  }
}

/** @internal 动态地面物件会禁用整张底图缓存。层级、顺序、透明度和位置变化均计入版本。 */
export function floorVersion(
  base: InkVersion | undefined,
  items: readonly CastItem[],
  stamp?: StampKey,
) {
  if (base === undefined || (typeof base === 'number' && !Number.isFinite(base))) return
  const parts: unknown[] = [base]
  for (const item of items) {
    const key = stampId(stamp?.(item))
    if (key === undefined) return
    parts.push([key, item.x, item.foot, item.y, item.plane, item.alpha])
  }
  return JSON.stringify(parts)
}
