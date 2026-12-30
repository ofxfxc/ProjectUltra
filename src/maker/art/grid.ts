/** @file 格子图集的动作编辑。帧编号从 1 开始，向后或倒序均可，一个动作允许重复出现同一格。 */
import { spriteGrid, type Clip, type SpriteFrame } from '../../engine/index.ts'
import { reviseSprite, spriteLimits, type SpriteAsset } from '../../author/index.ts'

export interface Slice {
  columns: number
  rows: number
  order: string
  fps: number
  loop: boolean
  ping: boolean
}

/** @brief 先验范围，之后才展开。将作者输入的 1,3-5,3,2 变成零起点序列。 */
export function sequence(input: string, total: number) {
  if (!Number.isSafeInteger(total) || total < 1 || input.length > 16384) throw Error('art.order')
  const result: number[] = []
  for (const part of input.split(/[,，、]/)) {
    const pair = /^\s*(\d+)\s*(?:[-–]\s*(\d+))?\s*$/.exec(part)
    if (!pair) throw Error('art.order')
    const a = Number(pair[1]),
      b = pair[2] ? Number(pair[2]) : a
    if (
      Math.min(a, b) < 1 ||
      Math.max(a, b) > total ||
      result.length + Math.abs(b - a) + 1 > spriteLimits.frames
    )
      throw Error('art.order')
    const step = a > b ? -1 : 1
    for (let i = a; i !== b + step; i += step) result.push(i - 1)
  }
  return result
}

/** @brief 保留其他标签、署名与像素。仅全图占位帧在第一次切片时自动退为第一格。 */
export function cut(sheet: SpriteAsset, name: string, edit: Slice) {
  const { columns, rows, fps, order, loop, ping } = edit
  const { width, height } = sheet
  if (
    !Number.isInteger(columns) ||
    !Number.isInteger(rows) ||
    columns < 1 ||
    rows < 1 ||
    width % columns ||
    height % rows
  )
    throw Error('art.grid')
  if (!Number.isFinite(fps) || fps < 1 || fps > 120) throw Error('art.fps')
  const grid = { w: width / columns, h: height / rows, columns }
  const clip: Clip<SpriteFrame> = {
    ...spriteGrid(grid, sequence(order, columns * rows), fps),
    repeat: loop ? 'loop' : 1,
    pingPong: ping,
  }
  const clips = { ...sheet.clips }
  const idle = Object.hasOwn(clips, 'idle') ? clips.idle : undefined
  if (idle?.frames.length === 1 && Object.keys(clips).length === 1) {
    const v = idle.frames[0].value
    if (!v.trim && v.w === width && v.h === height) clips.idle = spriteGrid(grid, [0])
  }
  return reviseSprite(sheet, { clips: { ...clips, [name]: clip } })
}

/** @brief 识别等距、等时长的现有动作。非网格动作保持原始数据，直到显式写入新切片。 */
export function inspectGrid(asset: SpriteAsset, name: string): Slice | undefined {
  const clip = Object.hasOwn(asset.clips, name) ? asset.clips[name] : undefined
  if (!clip || clip.next || (typeof clip.repeat === 'number' && clip.repeat !== 1)) return
  const {
    value: { w, h },
    duration,
  } = clip.frames[0]
  const columns = asset.width / w,
    rows = asset.height / h
  const fps = 1 / duration
  if (!Number.isInteger(columns) || !Number.isInteger(rows) || fps < 1 || fps > 120) return
  const ids: number[] = []
  for (const frame of clip.frames) {
    const v = frame.value
    if (
      v.trim ||
      v.w !== w ||
      v.h !== h ||
      v.x % w ||
      v.y % h ||
      frame.duration !== duration ||
      frame.cue ||
      frame.ease
    )
      return
    ids.push((v.y / h) * columns + v.x / w + 1)
  }
  return {
    columns,
    rows,
    order: ids.join(','),
    fps,
    loop: clip.repeat === 'loop',
    ping: !!clip.pingPong,
  }
}
