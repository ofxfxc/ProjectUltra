/** @file 可序列化的过场分镜。时间均用毫秒，位置用 768 × 432 虚拟画布，角度用度。 */
import {
  Cutscene,
  paginate,
  typeset,
  type Game,
  type I18n,
  type Text,
  type Track,
} from '../engine/index.ts'
import type { SpriteAsset } from '../author/art.ts'
import type { Cue } from './audio.ts'
import { layers } from './layers.ts'
import type { Ink } from './paint.ts'
import { drawAsset } from './sprite-art.ts'
import { fontFace, label } from './typography.ts'

/** @brief 画面和声音共用的时间区间。坐标以画面中心为默认起点，缩放和透明度用百分数。 */
export interface SceneMotion {
  at: number
  duration: number
  x?: number
  y?: number
  toX?: number
  toY?: number
  /** @brief 相对两端连线中点的水平、垂直偏移。二次曲线经过该点，正 Y 朝下，单位为画面像素。 */
  bendX?: number
  bendY?: number
  /** @brief 使用轨迹切线作基础角度。默认以向右为正面，已水平翻转的图像以向左为正面。 */
  tangent?: boolean
  zoom?: number
  endZoom?: number
  angle?: number
  endAngle?: number
  alpha?: number
  fadeIn?: number
  fadeOut?: number
  ease?: 'linear' | 'smooth' | 'in' | 'out'
  cue?: string
  sound?: Cue
}

/** @brief 一个分镜片段。后声明的画面覆盖在前面，cue 只触发事件。 */
export type SceneTrack<T = Text> = SceneMotion &
  (
    | { kind: 'plate'; w?: number; h?: number; color?: string }
    | { kind: 'sprite'; source: string; clip: string; flip?: boolean }
    | {
        kind: 'caption'
        text: T
        color?: string
        size?: number
        width?: number
        align?: 'left' | 'center' | 'right'
        font?: string
      }
    | { kind: 'cue' }
  )

/** @brief 未指定底色时保留下方场景。可以将多个片段叠在同一时间区间。 */
export interface Storyboard<T = Text> {
  background?: string
  tracks: readonly SceneTrack<T>[]
}

/** @brief 弧度旋转、缩放倍数和 0 到 1 的透明度可直接传给画布。 */
export function scenePose(track: Readonly<SceneMotion>, progress: number) {
  const p = Math.max(0, Math.min(1, progress))
  const t =
    track.ease === 'smooth'
      ? p * p * (3 - 2 * p)
      : track.ease === 'in'
        ? p * p
        : track.ease === 'out'
          ? p * (2 - p)
          : p
  const blend = (start: number, end = start) => start + (end - start) * t
  const fade = Math.min(
    1,
    track.fadeIn ? (p * track.duration) / track.fadeIn : 1,
    track.fadeOut ? ((1 - p) * track.duration) / track.fadeOut : 1,
  )
  const x = track.x ?? 384,
    y = track.y ?? 216
  const u = track.bendX ?? 0,
    v = track.bendY ?? 0
  const arc = 4 * t * (1 - t)
  let bearing = 0
  if (track.tangent) {
    const d = 4 - 8 * t,
      vx = (track.toX ?? x) - x + d * u,
      vy = (track.toY ?? y) - y + d * v
    if (vx || vy) bearing = Math.atan2(vy, vx) + ('flip' in track && track.flip ? Math.PI : 0)
  }
  return {
    x: blend(x, track.toX) + arc * u,
    y: blend(y, track.toY) + arc * v,
    scale: blend(track.zoom ?? 100, track.endZoom) / 100,
    angle: bearing + (blend(track.angle ?? 0, track.endAngle) * Math.PI) / 180,
    alpha: (Math.min(100, Math.max(0, track.alpha ?? 100)) * fade) / 100,
  }
}

/** @brief 每次采样独立创建的轨道视图。进度为线性比例，elapsed 是本轨已经过的毫秒。 */
export interface SceneTrackView {
  c: Ink
  scene: string
  track: Readonly<SceneTrack>
  index: number
  progress: number
  elapsed: number
  pose: ReturnType<typeof scenePose>
  asset?: SpriteAsset
  i18n: I18n
  game?: Game
}

type Caption = Extract<SceneTrack, { kind: 'caption' }>
const layout = new WeakMap<Caption, { key: string; lines: string[] }>()

function subtitle(c: Ink, track: Caption, text: string) {
  const { width = 664, size = 26, font, align = 'center', color = '#fff9e8' } = track
  const key = JSON.stringify([
    text,
    width,
    size,
    font,
    typeof document === 'undefined' ? '' : document.fonts?.status,
  ])
  let cached = layout.get(track)
  if (cached?.key !== key) {
    c.font = fontFace(size, font)
    const lines: string[] = []
    for (const page of paginate(typeset(text), {
      width,
      rows: 32,
      lineHeight: 1,
      balance: true,
      measure: (g) => Math.ceil(c.measureText(g).width),
    })) {
      const offset = lines.length
      for (const glyph of page) {
        while (lines.length <= offset + glyph.y) lines.push('')
        lines[offset + glyph.y] += glyph.value
      }
    }
    cached = { key, lines }
    layout.set(track, cached)
  }
  const lines = cached.lines
  for (const [i, line] of lines.entries())
    label(
      c,
      line.trim(),
      0,
      (i - (lines.length - 1) / 2) * Math.ceil(size * 1.3),
      width,
      size,
      color,
      font,
      align,
    )
}

/** @brief 绘制一轨，不推进游标、不触发声音。缺失的图集只跳过本层。 */
export function paintSceneTrack({ c, track, pose, asset, i18n, elapsed }: Readonly<SceneTrackView>) {
  if (!pose.alpha || !pose.scale || track.kind === 'cue' || (track.kind === 'sprite' && !asset)) return
  c.save()
  try {
    c.globalAlpha *= pose.alpha
    c.translate(Math.round(pose.x), Math.round(pose.y))
    if (pose.angle) c.rotate(pose.angle)
    c.scale(pose.scale, pose.scale)
    if (track.kind === 'plate') {
      const { w = 768, h = 432, color = '#000000' } = track
      c.fillStyle = color
      c.fillRect(-Math.round(w / 2), -Math.round(h / 2), w, h)
    } else if (track.kind === 'sprite') {
      if (asset)
        drawAsset(c, asset, 0, 0, [{ name: track.clip }], elapsed / 1000, {
          anchor: { x: 0.5, y: 0.5 },
          flipX: track.flip,
        })
    } else subtitle(c, track, i18n.resolve(track.text))
  } finally {
    c.restore()
  }
}

/** @brief 运行时传入游戏实例启用样式层和事件。编辑器可只提供语言和图集，静默定位。 */
export interface StoryboardHost {
  i18n: I18n
  game?: Game
  lookup?: (source: string) => SpriteAsset | undefined
  play?: (sound: Cue) => void
}

/** @brief 创建独立的播放时钟。底色持续到最后一轨，定位、跳过和重复绘制都不会派发提示。 */
export function createStoryboard(id: string, board: Storyboard, host: StoryboardHost) {
  const { i18n, game } = host
  const tracks: Track<Ink>[] = board.tracks.map((track, index) => {
    const { at, duration, sound, cue = sound } = track
    const asset = track.kind === 'sprite' ? host.lookup?.(track.source) : undefined
    return {
      at: at / 1000,
      duration: duration / 1000,
      enter: cue
        ? () => {
            if (
              game?.events.emit('scene:cue', { world: game.world, id, index, cue, at, sound }, cue)
                .cancelled
            )
              return
            if (sound) host.play?.(sound)
          }
        : undefined,
      draw: (c, progress, seconds) => {
        const view: SceneTrackView = {
          c,
          scene: id,
          track,
          index,
          progress,
          elapsed: seconds * 1000,
          asset,
          pose: scenePose(track, progress),
          i18n,
          game,
        }
        if (game) layers.sceneTrack.draw(game.events, view, () => paintSceneTrack(view))
        else paintSceneTrack(view)
      },
    }
  })
  const background = board.background
  if (background && background !== 'transparent' && tracks.length)
    tracks.unshift({
      at: 0,
      duration: tracks.reduce((n, t) => Math.max(n, t.at + t.duration), 0),
      draw(c) {
        c.save()
        try {
          c.fillStyle = background
          c.fillRect(0, 0, 768, 432)
        } finally {
          c.restore()
        }
      },
    })
  return new Cutscene<Ink>(...tracks)
}
