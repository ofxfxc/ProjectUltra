/** @file 把任意图集标签接入既有逻辑动画轨。允许在事件中切换，画笔只消费帧和变换。 */
import {
  PoseTrack,
  type GameScope,
  type PoseOptions,
  type SpriteFrame,
  type Pose,
} from '../engine/index.ts'
import { synchronous } from '../engine/events/diagnostics.ts'
import { readSpriteAsset, type SpriteAsset } from '../author/art.ts'
import type { SpriteOptions } from './sheet.ts'
import { drawTrackedFrame } from './sprite-art.ts'
import { costumeLayer, costumeOf, type CostumeView } from './wardrobe.ts'

/** @brief 平移用当前空间的像素，角度用弧度，缩放与透明度使用倍率。 */
export type SpriteAxis = 'x' | 'y' | 'angle' | 'scale' | 'opacity'

/** @brief 可在与自动姿势相同的目标上临时安装有事件标记的演出，包含该对象的继承目标。 */
export interface SpriteTrackOptions extends Omit<PoseOptions<SpriteAxis>, 'angles' | 'clips'> {
  slots: readonly string[]
  priority?: number
  /** @brief 临时反应只播放一轮，忽略片段的 repeat 和 next。 */
  oneShot?: boolean
  style?: SpriteOptions
  /** @brief 完成后保持最后一帧或把绘制交还给下一层。另一段 play 可随时接管。默认保持。 */
  finish?: 'hold' | 'release'
  /** @brief 只在安装时读取各个姿势。相邻变换按每一帧的缓动插值，图像离散切换。 */
  transform?: (clip: string, index: number, frame: Readonly<SpriteFrame>) => Partial<Pose<SpriteAxis>>
  /** @brief 只影响可见性，不会消耗逻辑时间。 */
  when?: (view: Readonly<CostumeView>, track: PoseTrack<SpriteAxis>) => boolean
}
const origin = { x: 0, y: 0, angle: 0, scale: 1, opacity: 1 }

function poses(asset: SpriteAsset, transform: SpriteTrackOptions['transform'], oneShot = false) {
  return Object.fromEntries(
    Object.entries(asset.clips).map(([name, clip]) => [
      name,
      {
        ...clip,
        ...(oneShot ? { repeat: 1, next: undefined } : {}),
        frames: clip.frames.map((frame, i) => {
          const delta = transform?.(name, i, frame.value)
          synchronous(delta)
          const value = { ...origin, ...delta }
          if (value.scale <= 0 || value.opacity < 0 || value.opacity > 1)
            throw RangeError('sprite.transform')
          return { ...frame, value }
        }),
      },
    ]),
  )
}

/**
 * @brief 播放带标记、排队、插值和快照的原画。返回原生 PoseTrack，支持现有动画事件与 effects。
 * @details phases 与 PoseTrack 一致。指定时跟随对应逻辑步，否则由宿主显式 step。一个轨道的所有目标共享一个游标，重复绘制不触发 cue。
 */
export function bindSpriteTrack(
  owner: GameScope,
  input: SpriteAsset,
  options: SpriteTrackOptions,
): PoseTrack<SpriteAxis> {
  const sheet = readSpriteAsset(input)
  const { priority = 20, when, finish = 'hold' } = options
  if (!Array.isArray(options.slots)) throw new RangeError('sprite.track')
  const slots = new Set<string>(options.slots)
  if (
    !slots.size ||
    [...slots].some((k) => typeof k !== 'string' || !k.length) ||
    (when !== undefined && typeof when !== 'function') ||
    !Number.isFinite(priority) ||
    !['hold', 'release'].includes(finish)
  )
    throw new RangeError('sprite.track')
  const style = { ...options.style }
  if (style.anchor) {
    if (!Number.isFinite(style.anchor.x) || !Number.isFinite(style.anchor.y))
      throw new RangeError('sprite.style')
    style.anchor = { ...style.anchor }
  }
  if (style.scale !== undefined && (!Number.isFinite(style.scale) || style.scale <= 0))
    throw new RangeError('sprite.style')
  const track = new PoseTrack<SpriteAxis>(owner, {
    id: options.id,
    initial: options.initial,
    clips: poses(sheet, options.transform, options.oneShot),
    angles: ['angle'],
    phases: options.phases?.slice(),
    snapshots: options.snapshots,
    snapshotKey: options.snapshotKey,
  })
  costumeLayer(
    track.scope,
    (view, next) => {
      if (finish === 'release' && track.done) return next()
      const pick = costumeOf(view)
      if (!pick.slots.some((k) => slots.has(k))) return next()
      if (when) {
        const active = when(view, track)
        synchronous(active)
        if (!active) return next()
      }
      const { c } = view,
        p = track.pose
      if (!p.scale || p.opacity <= 0) return
      c.globalAlpha *= Math.min(1, p.opacity)
      c.translate(Math.round(pick.x + p.x), Math.round(pick.y + p.y))
      if (p.angle) c.rotate(p.angle)
      if (p.scale !== 1) c.scale(p.scale, p.scale)
      drawTrackedFrame(c, sheet, track.name, track.frame, {
        fit: pick.fit,
        ...style,
        anchor: style.anchor ?? pick.anchor,
      })
    },
    priority,
  )
  return track
}
