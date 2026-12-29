/** @file 可序列化的像素图集数据。坐标和尺寸均指缩放前的像素。 */
import type { Clip } from './animation.ts'

/** @brief 单帧在纹理中的位置。trim 记录去掉透明边缘前的尺寸及裁切起点。 */
export interface SpriteFrame {
  x: number
  y: number
  w: number
  h: number
  trim?: Readonly<{ x: number; y: number; w: number; h: number }>
}

/** @brief 可交给 Animator 的图集动作字典。帧的 cue 与播放状态由动画器处理。 */
export type SpriteClips = Readonly<Record<string, Clip<SpriteFrame>>>

/**
 * @brief 从等距网格取出一个动作，按行优先编号。可重用同一格。
 * @param grid 帧宽、高和图集列数。格间距与外边距默认为零。
 * @param ids 从零开始的播放顺序。
 * @param fps 每秒帧数，默认 8。可用对象展开覆盖返回片段的 repeat、next 等选项。
 */
export function spriteGrid(
  grid: { w: number; h: number; columns: number; spacing?: number; margin?: number },
  ids: readonly number[],
  fps = 8,
): Clip<SpriteFrame> {
  const { w, h, columns, spacing = 0, margin = 0 } = grid
  if (
    ![w, h, columns, margin, spacing].every(Number.isSafeInteger) ||
    Math.min(w, h, columns) < 1 ||
    Math.min(margin, spacing) < 0 ||
    !ids.length ||
    !Number.isFinite(fps) ||
    fps <= 0 ||
    fps > 10000
  )
    throw new RangeError('无效的网格动画')
  const frames = ids.map((id) => {
    if (!Number.isSafeInteger(id) || id < 0) throw new RangeError('无效的网格编号')
    const x = margin + (id % columns) * (w + spacing)
    const y = margin + Math.floor(id / columns) * (h + spacing)
    if (!Number.isSafeInteger(x + w) || !Number.isSafeInteger(y + h))
      throw new RangeError('网格坐标溢出')
    return { duration: 1 / fps, value: { x, y, w, h } }
  })
  return { frames, repeat: 'loop' }
}
