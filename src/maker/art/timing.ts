/** @file 独立改一个标签的帧时长、标记和过渡，保留裁切与原始像素。 */
import type { Clip, KeyPose, SpriteFrame } from '../../engine/index.ts'
import { reviseSprite, type SpriteAsset } from '../../author/art.ts'

/** @brief 逻辑轨才执行 cue 和后继，按姿势绘制时只使用时间和往返设置。 */
export interface Timing {
  ms?: number
  cue?: string
  ease?: KeyPose<SpriteFrame>['ease'] | ''
  /** @brief 0 表示无限循环。 */
  repeat?: number
  pingPong?: boolean
  /** @brief 空字符串表示停在片尾。 */
  next?: string
}

/** @brief 编辑一个原始帧。只改传入的字段，避免界面显示精度影响别的帧。 */
export function retime(asset: SpriteAsset, name: string, index: number, edit: Timing) {
  const clip = Object.hasOwn(asset.clips, name) ? asset.clips[name] : undefined
  if (!clip || !Number.isInteger(index) || !clip.frames[index]) throw new Error('art.frame')
  const frames = clip.frames.slice(),
    key = { ...frames[index] }
  const set: Clip<SpriteFrame> = { ...clip, frames }
  if (edit.ms !== undefined) {
    if (!Number.isFinite(edit.ms) || edit.ms < 0.1 || edit.ms > 3600000) throw new Error('art.duration')
    key.duration = edit.ms / 1000
  }
  if (edit.cue !== undefined) {
    const cue = edit.cue.trim()
    if (cue) key.cue = cue
    else delete key.cue
  }
  if (edit.ease !== undefined) {
    if (edit.ease) key.ease = edit.ease
    else delete key.ease
  }
  frames[index] = key
  if (edit.repeat !== undefined) {
    if (!Number.isSafeInteger(edit.repeat) || edit.repeat < 0) throw new Error('art.repeat')
    set.repeat = edit.repeat || 'loop'
  }
  if (edit.pingPong !== undefined) set.pingPong = edit.pingPong
  if (edit.next !== undefined) {
    if (edit.next) {
      if (!Object.hasOwn(asset.clips, edit.next)) throw new Error('art.clip')
      set.next = edit.next
      if (set.repeat === 'loop') set.repeat = 1
    } else delete set.next
  }
  if (edit.repeat === 0 && set.repeat === 'loop') delete set.next
  return reviseSprite(asset, { clips: { ...asset.clips, [name]: set } })
}
