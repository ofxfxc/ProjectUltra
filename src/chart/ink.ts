/** @file 首次使用造型时扫描图集。未裁切画幅和可见范围分别缓存，逐弹取样不扫描像素。 */
import { spritePixels, type SpriteAsset } from '../author/index.ts'
import type { SpriteFrame, Rect } from '../engine/index.ts'

export type Extent = { width: number; height: number }
type Patch = { source: Rect; left: number; top: number }
type Region = Extent & { ink?: Rect }
const compiled = new WeakMap<SpriteAsset, Map<string, Region>>()
const visible = new WeakMap<SpriteFrame, Patch>()
const clear = new WeakSet<SpriteFrame>()

/** @brief 从某一边数出全透明的列或行数。调用前已经确认至少有一个非透明像素。 */
function inset(n: number, has: (count: number) => boolean) {
  let a = 0,
    b = n
  while (b - a > 1) {
    const m = (a + b) >>> 1
    if (has(m)) b = m
    else a = m
  }
  return a
}

function scan(sheet: SpriteAsset) {
  const { width, height, data } = spritePixels(sheet)
  // 一张积分图覆盖重复、重叠、不同尺寸的帧。每个边界只需对数次查询，扫描后即可释放。
  const stride = width + 1
  const sum = new Uint32Array(stride * (height + 1))
  for (let y = 0; y < height; y++) {
    let lit = 0
    for (let x = 0, i = y * stride + 1; x < width; x++, i++) {
      if (data[4 * (y * width + x) + 3]) lit++
      sum[i + stride] = sum[i] + lit
    }
  }
  function any(x: number, y: number, w: number, h: number) {
    const t = y * stride + x,
      b = t + h * stride
    return sum[b + w] - sum[b] !== sum[t + w] - sum[t]
  }
  function crop(v: SpriteFrame): Patch | undefined {
    const { x, y, w, h, trim } = v
    if (!any(x, y, w, h)) {
      clear.add(v)
      return
    }
    const l = inset(w, (n) => any(x, y, n, h)),
      r = inset(w, (n) => any(x + w - n, y, n, h))
    const t = inset(h, (n) => any(x, y, w, n)),
      b = inset(h, (n) => any(x, y + h - n, w, n))
    const source = { x: x + l, y: y + t, w: w - l - r, h: h - t - b }
    const patch = {
      source,
      left: (trim?.x ?? 0) + l - (trim?.w ?? w) / 2,
      top: (trim?.y ?? 0) + t - (trim?.h ?? h) / 2,
    }
    visible.set(v, patch)
    return patch
  }
  const clips = new Map<string, Region>()
  for (const [name, clip] of Object.entries(sheet.clips)) {
    let w = 1,
      h = 1,
      x = Infinity,
      y = Infinity,
      endX = -Infinity,
      endY = -Infinity
    for (const { value: v } of clip.frames) {
      const bounds = v.trim ?? v
      w = Math.max(w, bounds.w)
      h = Math.max(h, bounds.h)
      const patch = crop(v)
      if (!patch) continue
      x = Math.min(x, patch.left)
      y = Math.min(y, patch.top)
      endX = Math.max(endX, patch.left + patch.source.w)
      endY = Math.max(endY, patch.top + patch.source.h)
    }
    clips.set(name, {
      width: w,
      height: h,
      ...(x !== Infinity && { ink: { x, y, w: endX - x, h: endY - y } }),
    })
  }
  compiled.set(sheet, clips)
  return clips
}
function region(sheet: SpriteAsset, clip: string) {
  const dims = (compiled.get(sheet) ?? scan(sheet)).get(clip)
  if (!dims) throw RangeError('art.clip')
  return dims
}
/** @brief 按动作计算基准比例，保留裁切前的原点和动作内部的相对大小。 */
export function inkScale(sheet: SpriteAsset, clip: string, w: number, h: number) {
  const dims = region(sheet, clip)
  return Math.min(w / dims.width, h / dims.height)
}
/** @brief 用整个动作的可见并集固定中心。按帧单独居中会抹掉摆动，在宽度变化时引起跳动。 */
export function inkPlacement(
  sheet: SpriteAsset,
  clip: string,
  frame: SpriteFrame,
  w: number,
  h: number,
  stretch: boolean,
) {
  const box = region(sheet, clip).ink
  const cut = visible.get(frame)
  if (!box || !cut) return
  const a = w / box.w,
    b = h / box.h
  const sx = stretch ? a : Math.min(a, b),
    sy = stretch ? b : sx
  const width = Math.round(cut.source.w * sx),
    height = Math.round(cut.source.h * sy)
  if (!width || !height) return
  return {
    source: cut.source,
    x: Math.round((cut.left - box.x - box.w / 2) * sx),
    y: Math.round((cut.top - box.y - box.h / 2) * sy),
    w: width,
    h: height,
  }
}
/** @brief 在已测量图集中识别全透明或在绘制时舍入成零像素的帧。 */
export function invisible(v: SpriteFrame, scale: number) {
  return clear.has(v) || Math.round(v.w * scale) < 1 || Math.round(v.h * scale) < 1
}
