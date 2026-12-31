/** @file 根据贴图实际裁切、锚点、翻转和缩放求动作的非透明范围。 */
import { readSpriteAsset, type SpriteAsset } from '../author/art.ts'
import { region, patchOf } from '../author/ink.ts'
import type { Rect } from '../engine/index.ts'
import type { SpriteOptions } from './sheet.ts'

type Measurement = { x: number; y: number; scale: number; rect?: Rect }
const memo = new WeakMap<object, Measurement>()

function measure(sheet: SpriteAsset, name: string, x: number, y: number, scale: number) {
  region(sheet, name)
  const clip = sheet.clips[name]
  const previous = memo.get(clip)
  if (previous && previous.x === x && previous.y === y && previous.scale === scale) return previous.rect
  let l = Infinity,
    t = Infinity,
    r = -Infinity,
    b = -Infinity
  for (const { value: f } of clip.frames) {
    const cut = patchOf(f)?.source
    if (!cut) continue
    const w = Math.round(f.w * scale),
      h = Math.round(f.h * scale)
    if (!w || !h) continue
    const a = Math.round(((f.trim?.x ?? 0) - (f.trim?.w ?? f.w) * x) * scale)
    const o = Math.round(((f.trim?.y ?? 0) - (f.trim?.h ?? f.h) * y) * scale)
    l = Math.min(l, a + Math.floor(((cut.x - f.x) * w) / f.w))
    t = Math.min(t, o + Math.floor(((cut.y - f.y) * h) / f.h))
    r = Math.max(r, a + Math.ceil(((cut.x + cut.w - f.x) * w) / f.w))
    b = Math.max(b, o + Math.ceil(((cut.y + cut.h - f.y) * h) / f.h))
  }
  const rect = l === Infinity ? undefined : { x: l, y: t, w: r - l, h: b - t }
  memo.set(clip, { x, y, scale, rect })
  return rect
}
/**
 * @brief 读取整段动作中非透明区域的并集。可用来定位标签、按钮或粒子发射点。
 * @param name 实际动作名。已有 sampleSprite 结果时传入 name 和 options 即可。
 * @return 相对锚点的逻辑像素矩形。完全透明的动作返回 undefined，非整数缩放向外取整。
 */
export function spriteInkBounds(
  asset: SpriteAsset,
  name: string,
  options: SpriteOptions = {},
): Rect | undefined {
  const { x, y } = options.anchor ?? { x: 0.5, y: 1 }
  const scale = options.scale ?? 1
  if (![x, y, scale].every(Number.isFinite) || scale <= 0) throw RangeError('sprite.style')
  const rect = measure(readSpriteAsset(asset), name, x, y, scale)
  if (!rect) return
  return {
    ...rect,
    x: options.flipX ? -rect.x - rect.w : rect.x,
    y: options.flipY ? -rect.y - rect.h : rect.y,
  }
}
