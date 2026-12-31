/** @file 计算弹体图案的可见区域。与地图共用同一份透明边界数据。 */
import type { SpriteAsset } from '../author/index.ts'
import { region, patchOf, emptyFrame } from '../author/ink.ts'
import type { SpriteFrame } from '../engine/index.ts'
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
  const cut = patchOf(frame)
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
  return emptyFrame(v) || Math.round(v.w * scale) < 1 || Math.round(v.h * scale) < 1
}
