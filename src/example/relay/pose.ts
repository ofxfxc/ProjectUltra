/** @file 两个像素角色共用动作采样，绑定发射和受击时标。 */
import { type EnemyPose, type Encounter, playback } from '../../engine/index.ts'

export interface Movement {
  frame: number
  float: number
  sway: number
  cast: number
  hurt: boolean
  speak: boolean
  blink: boolean
  friendly: boolean
  alone: boolean
  angry: boolean
}

export function motion(b: Encounter, i: number, t: number, pose: EnemyPose): Movement {
  const { cast } = pose
  const other = b.combat.agents[1 - i]
  const shown = other && b.stage === 'log' ? playback(b).foes[other.index].state : other?.state.outcome
  const alone = shown === 'spared' || shown === 'pacified' || shown === 'defeated' || shown === 'frozen'
  const impulse = !cast
    ? 0
    : cast.phase === 'release'
      ? 1
      : cast.phase === 'prepare'
        ? -0.4 * cast.progress
        : cast.phase === 'recover'
          ? 1 - cast.progress
          : 0
  const frame = Math.floor(t * 12) % 36
  const hurt = ['hurt', 'frozen', 'defeated'].includes(pose.state)
  return {
    frame,
    float: Math.round(Math.sin((frame * Math.PI) / 9) * 2),
    sway: Math.round(Math.cos((frame * Math.PI) / 9) * 3),
    cast: Math.round(impulse * 5),
    hurt,
    speak: !!pose.talking && frame % 3 !== 0,
    blink: hurt || pose.tired || frame === 6 || frame === 7,
    friendly: pose.mercy >= 100 || pose.state === 'spared' || pose.state === 'pacified',
    alone,
    angry: shown === 'frozen' || shown === 'defeated',
  }
}

export const ink = '#060615',
  purple = '#2a1550',
  metal = '#524081',
  shell = '#bcddff',
  white = '#ffffec',
  rust = '#77313e',
  brass = '#dc7435',
  gold = '#ffbf50',
  cream = '#fff4b3',
  wine = '#541645',
  red = '#e62756',
  pink = '#ff7391',
  navy = '#142855',
  blue = '#3857a0',
  mint = '#55f6dd',
  cyan = '#28b3c5',
  magenta = '#ff4897'

/** @brief 分叉绳索。端点跟随手部，垂度由动作决定，离散坐标保留像素轮廓。 */
export function cable(
  p: import('../../kit/art/pixel.ts').Pixel,
  x: number,
  y: number,
  u: number,
  v: number,
  sag: number,
  tint: string,
) {
  const steps = Math.max(1, Math.ceil(Math.abs(u - x)), Math.ceil(Math.abs(v - y) + 4 * Math.abs(sag)))
  for (const width of [3, 1]) {
    for (let i = 0; i <= steps; i++) {
      const s = i / steps
      p.rect(
        x + (u - x) * s - (width >> 1),
        y + (v - y) * s + 4 * s * (1 - s) * sag - (width >> 1),
        width,
        width,
        width === 3 ? ink : tint,
      )
    }
  }
}
