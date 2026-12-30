/** @file 仅以当前动作的未裁切尺寸适配弹体。第一次使用时检查整张图的透明帧，不在逐弹循环扫描像素。 */
import { spritePixels, type SpriteAsset } from '../../../author/index.ts'
import type { SpriteFrame } from '../../../engine/index.ts'

export type Extent = { width: number; height: number }
const compiled = new WeakMap<SpriteAsset, Map<string, Extent>>()
const clear = new WeakSet<SpriteFrame>()

function scan(sheet: SpriteAsset) {
  const { width, height, data } = spritePixels(sheet)
  // 积分图允许任意矩形和重叠帧，扫描临时内存与像素数线性相关，离开此函数即可释放。
  const stride = width + 1
  const sum = new Uint32Array(stride * (height + 1))
  for (let y = 0; y < height; y++) {
    let lit = 0
    for (let x = 0, i = y * stride + 1; x < width; x++, i++) {
      if (data[4 * (y * width + x) + 3]) lit++
      sum[i + stride] = sum[i] + lit
    }
  }
  const clips = new Map<string, Extent>()
  for (const [name, clip] of Object.entries(sheet.clips)) {
    let w = 1,
      h = 1
    for (const { value: v } of clip.frames) {
      const bounds = v.trim ?? v
      w = Math.max(w, bounds.w)
      h = Math.max(h, bounds.h)
      const top = v.y * stride + v.x,
        base = top + v.h * stride
      if (sum[base + v.w] - sum[base] === sum[top + v.w] - sum[top]) clear.add(v)
    }
    clips.set(name, { width: w, height: h })
  }
  compiled.set(sheet, clips)
  return clips
}

/** @brief 按动作计算基准比例，保留裁切前的原点和动作内部的相对大小。 */
export function inkScale(sheet: SpriteAsset, clip: string, w: number, h: number) {
  const dims = (compiled.get(sheet) ?? scan(sheet)).get(clip)
  if (!dims) throw RangeError('art.clip')
  return Math.min(w / dims.width, h / dims.height)
}

/** @brief 在已测量图集中识别全透明或在绘制时舍入成零像素的帧。 */
export function invisible(v: SpriteFrame, scale: number) {
  return clear.has(v) || Math.round(v.w * scale) < 1 || Math.round(v.h * scale) < 1
}
