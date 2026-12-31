/** @file 房间动作的可编辑点头、转体、受惊和头顶图形。没有输入、计时和绘制副作用。 */
import type { Clip, Pose } from '../../../engine/index.ts'
import { actorIcons } from '../../../player/effects/marks.ts'
import type { LocalPose, FieldEffects } from '../../../player/effects/local-pose.ts'
import { readActor, integer, object, pick, valid } from '../schema.ts'
import { messageName } from './topics.ts'

export const bodyMoves = [
  'still',
  'hop',
  'double',
  'nod',
  'jolt',
  'tremble',
  'sway',
  'turn',
  'bow',
  'puff',
] as const
export const signs = ['none', ...actorIcons] as const
export const gestureLimits = {
  duration: [100, 30000],
  strength: [0, 200],
  height: [0, 320],
  shift: [-240, 240],
  size: [12, 128],
  at: [0, 100],
} as const
/** @brief 毫秒控制动作总长。strength 和 at 是百分数，height 和 size 是逻辑像素。 */
export type GestureOrder = {
  type: 'gesture'
  actor: string
  sign: (typeof signs)[number]
  move: (typeof bodyMoves)[number]
  cue: string
} & Record<keyof typeof gestureLimits, number>
export const newGesture = (actor = '$hero'): GestureOrder => ({
  type: 'gesture',
  actor,
  sign: 'notice',
  move: 'hop',
  duration: 780,
  strength: 100,
  height: 84,
  shift: 0,
  size: 32,
  cue: '',
  at: 50,
})
export function readGesture(raw: unknown, k: string): GestureOrder {
  const r = object(raw, k)
  const cue = r.cue === '' ? '' : messageName(r.cue)
  valid(cue !== undefined, k + '.cue')
  const value = (field: keyof typeof gestureLimits) =>
    integer(r[field], gestureLimits[field], k + '.' + field)
  return {
    type: 'gesture',
    actor: readActor(r.actor, k + '.actor'),
    sign: pick(signs, r.sign, k + '.sign'),
    move: pick(bodyMoves, r.move, k + '.move'),
    cue,
    duration: value('duration'),
    strength: value('strength'),
    height: value('height'),
    shift: r.shift === undefined ? 0 : value('shift'),
    size: value('size'),
    at: value('at'),
  }
}

/** @brief 统一用 PoseTrack 经过标记。0% 与 100% 分别落在首帧和末帧，不依靠绘制或墙钟。 */
export function gestureClip(a: GestureOrder): Clip<Pose<'t'>> {
  const length = a.duration / 1000
  const frame = (t: number, duration: number, cue?: string) => ({
    value: { t },
    duration,
    ...(cue && { cue }),
  })
  // 末帧为保持帧，首次到达 t=1 的时刻仍然精确落在用户指定的 duration。
  const last = frame(1, 0.0001, a.at === 100 ? a.cue : undefined)
  if (a.at > 0 && a.at < 100 && a.cue) {
    const q = a.at / 100
    return { frames: [frame(0, q * length), frame(q, (1 - q) * length, a.cue), last] }
  }
  return { frames: [frame(0, length, a.at === 0 ? a.cue : undefined), last] }
}

const wave = (t: number) => Math.sin(t * Math.PI)
function body(a: GestureOrder, t: number): LocalPose | undefined {
  const k = a.strength / 100
  const px = (x: number) => Math.round(x * k)
  const pulse = wave(t)
  switch (a.move) {
    case 'still':
      return
    case 'hop':
    case 'double': {
      const f = a.move === 'hop' ? t : (2 * t) % 1
      const u = (f - 0.12) / 0.67
      const high = u > 0 && u < 1 ? 4 * u * (1 - u) : 0
      const squash = (f < 0.12 ? wave(f / 0.12) : f > 0.79 ? wave((f - 0.79) / 0.21) : 0) * 0.12 * k
      return { dy: px(-(a.move === 'hop' ? 29 : 16) * high), scaleX: 1 + squash, scaleY: 1 - squash }
    }
    case 'nod':
      return { scaleY: 1 - k * 0.17 * pulse ** 2, dx: px(2 * pulse), angle: 0.075 * k * wave(t * 2) }
    case 'jolt': {
      const v = Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t)
      return { dx: px(-19 * v + wave(t * 7) * (1 - t) * 3), dy: px(-6 * v), angle: -v * k * 0.31 }
    }
    case 'tremble':
      return { dx: px(4 * wave(t * 14) * Math.sqrt(pulse)), dy: px(1.8 * wave(t * 9) * pulse) }
    case 'sway':
      return { angle: k * 0.24 * wave(t * 4) * pulse }
    case 'turn':
      return { scaleX: 1 - k * (1 - Math.cos(2 * Math.PI * t)), dy: px(-5 * pulse) }
    case 'bow':
      return { scaleY: 1 - 0.27 * k * pulse ** 2, angle: 0.21 * k * pulse ** 2 }
    case 'puff':
      return { scaleX: 1 + 0.15 * k * pulse, scaleY: 1 + 0.18 * k * pulse }
  }
}

/** @brief 作者预览与游戏采样同一条曲线。已有插件的位移、旋转和标记可同时保留。 */
export function gestureFrame(a: GestureOrder, time: number, base: FieldEffects = {}): FieldEffects {
  const t = Math.max(0, Math.min(1, time))
  const p = body(a, t),
    v = base.pose
  const pose =
    p && a.strength
      ? {
          ...v,
          dx: (v?.dx ?? 0) + (p.dx ?? 0),
          dy: (v?.dy ?? 0) + (p.dy ?? 0),
          angle: (v?.angle ?? 0) + (p.angle ?? 0),
          scaleX: (v?.scaleX ?? 1) * (p.scaleX ?? 1),
          scaleY: (v?.scaleY ?? 1) * (p.scaleY ?? 1),
        }
      : v
  const marks =
    a.sign === 'none'
      ? base.marks
      : [
          ...(base.marks ?? []),
          { id: a.sign, progress: t, x: a.shift, y: -a.height, width: a.size, height: a.size },
        ]
  return { ...base, ...(pose && { pose }), ...(marks && { marks }) }
}
