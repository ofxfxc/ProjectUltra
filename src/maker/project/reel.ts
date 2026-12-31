/** @file 分镜序列化。图集按稳定 ID 引用，预览时只读，不把每张图重复写回对白。 */
import type { SceneTrack, SceneMotion, Storyboard } from '../../player/index.ts'
import { motionSounds } from './motion-events.ts'
import { integer, object, pick, translated, valid, type Translation } from './schema.ts'

export type Reel = Storyboard<Translation>
export type Strip = SceneTrack<Translation>
export const reelLimits = { tracks: 24, caption: 200, time: 120000, cue: 64 } as const
export const reelRange = {
  at: [0, reelLimits.time - 1],
  duration: [1, reelLimits.time],
  fadeIn: [0, reelLimits.time],
  fadeOut: [0, reelLimits.time],
  x: [-1536, 1536],
  y: [-1536, 1536],
  toX: [-1536, 1536],
  toY: [-1536, 1536],
  bendX: [-3072, 3072],
  bendY: [-3072, 3072],
  zoom: [1, 1600],
  endZoom: [1, 1600],
  angle: [-1440, 1440],
  endAngle: [-1440, 1440],
  alpha: [0, 100],
  w: [1, 3072],
  h: [1, 3072],
  width: [16, 1536],
  size: [8, 128],
} as const
export const easings = ['linear', 'smooth', 'in', 'out'] as const
export const alignments = ['left', 'center', 'right'] as const
export const kinds = ['caption', 'plate', 'sprite', 'cue'] as const

const color = (v: unknown, key: string) => {
  valid(typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v), key)
  return v
}
const name = (v: unknown, key: string, max: number) => {
  valid(
    typeof v === 'string' &&
      v.trim() === v &&
      v.length > 0 &&
      v.length <= max &&
      !/[\x00-\x1f\x7f]/.test(v),
    key,
  )
  return v
}

function strip(raw: unknown, key: string): Strip {
  const v = object(raw, key)
  const n = (field: keyof typeof reelRange) => integer(v[field], reelRange[field], key + '.' + field)
  const kind = pick(kinds, v.kind, key + '.kind')
  const common: SceneMotion = { at: n('at'), duration: n('duration') }
  valid(common.at + common.duration <= reelLimits.time, key + '.duration')
  if (v.sound !== undefined) common.sound = pick(motionSounds, v.sound, key + '.sound')
  if (v.cue !== undefined) common.cue = name(v.cue, key + '.cue', reelLimits.cue)
  if (kind === 'cue') return { ...common, kind }
  for (const field of [
    'x',
    'y',
    'toX',
    'toY',
    'bendX',
    'bendY',
    'zoom',
    'endZoom',
    'angle',
    'endAngle',
    'alpha',
    'fadeIn',
    'fadeOut',
  ] as const)
    if (v[field] !== undefined) common[field] = n(field)
  if (v.tangent !== undefined) {
    valid(typeof v.tangent === 'boolean', key + '.tangent')
    common.tangent = v.tangent
  }
  if (v.ease !== undefined) common.ease = pick(easings, v.ease, key + '.ease')
  if (kind === 'sprite') {
    valid(
      typeof v.source === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,47}$/.test(v.source),
      key + '.source',
    )
    valid(v.flip === undefined || typeof v.flip === 'boolean', key + '.flip')
    return {
      ...common,
      kind,
      source: v.source,
      clip: name(v.clip, key + '.clip', 80),
      ...(v.flip ? { flip: true } : {}),
    }
  }
  const paint = v.color === undefined ? {} : { color: color(v.color, key + '.color') }
  if (kind === 'plate')
    return {
      ...common,
      ...paint,
      kind,
      ...(v.w === undefined ? {} : { w: n('w') }),
      ...(v.h === undefined ? {} : { h: n('h') }),
    }
  return {
    ...common,
    ...paint,
    kind,
    text: translated(v.text, reelLimits.caption, key + '.text'),
    ...(v.align === undefined ? {} : { align: pick(alignments, v.align, key + '.align') }),
    ...(v.width === undefined ? {} : { width: n('width') }),
    ...(v.size === undefined ? {} : { size: n('size') }),
  }
}

/** @brief 拒绝越界与空洞，允许编辑中的作品先编排镜头、后补图集。 */
export function readReel(raw: unknown, key = 'reel'): Reel {
  const v = object(raw, key)
  valid(
    Array.isArray(v.tracks) && v.tracks.length > 0 && v.tracks.length <= reelLimits.tracks,
    key + '.tracks',
  )
  const tracks = Array.from(v.tracks, (s, i) => strip(s, key + '.tracks.' + i))
  return v.background === undefined
    ? { tracks }
    : { tracks, background: color(v.background, key + '.background') }
}

/** @brief 预览时直接代入选定语言。实际游戏使用对话词典，支持播放中换语言。 */
export function resolveReel(board: Reel, resolve: (t: Translation, i: number) => string): Storyboard {
  return {
    background: board.background,
    tracks: board.tracks.map((track, i) =>
      track.kind === 'caption' ? { ...track, text: resolve(track.text, i) } : track,
    ),
  }
}

/** @brief 按物件、行号、轨号枚举图集引用，供删除保护和发行裁剪共用。 */
export function* reelSprites(pieces: readonly import('./pieces.ts').Piece[], activeOnly = false) {
  for (const [piece, p] of pieces.entries()) {
    if (activeOnly && p.act !== 'talk') continue
    for (const [line, row] of (p.speech ?? []).entries()) {
      for (const [track, s] of (row.reel?.tracks ?? []).entries()) {
        if (s.kind === 'sprite') yield { piece, line, track, source: s.source, clip: s.clip }
      }
    }
  }
}
