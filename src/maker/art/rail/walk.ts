/** @file 暮燕号的乘员与赶车人。每个方向包含停步、快走和奔跑，路程控制脚步，原地由独立的呼吸循环接管。 */
import { type Pixel, sw, cycle, at, sheet, ink, amber, mint, white } from './ink.ts'
import { type Actor, type Gaze, angles, head } from './cast.ts'
import { shoe, glove, coat, tails, type Point } from './uniform.ts'

export function stride(p: Pixel, who: Actor, angle: Gaze['angle'], frame: number) {
  const right = angle === 'right',
    back = angle === 'up',
    floating = who === 'lumen'
  const moving = frame >= 4,
    fast = frame >= 12
  const beat = (frame - 4) & 7
  const step = moving ? sw[(beat + 2) & 7] : 0
  const phase = moving ? sw[beat] : [0, 1, 0, -1][frame]
  const lean = right && fast ? 2 : 0
  const sway = moving ? sw[(beat + 3) & 7] : [0, 1, 0, -1][frame]
  const lift = floating
    ? -2 + phase
    : !moving
      ? Number(frame === 2)
      : beat % 4 === 2
        ? fast
          ? -2
          : -1
        : 0
  const f: Gaze = { angle, swing: sway, blink: frame === 3 }
  p.oval(0, 17, who === 'mole' ? 13 : floating ? 7 : 10, 2, ink)
  if (!floating) {
    for (const j of [-1, 1]) {
      const planted = j * phase >= 0
      const width = who === 'mole' ? 4 : 3
      const x = j * (right && moving ? step * (fast ? 4 : 3) : width)
      const y =
        15 + (planted ? 0 : j * phase * (fast ? 2 : 1)) + (right ? 0 : Math.round((j * step) / 2))
      shoe(p, who, [j * 2, 6 + lift], [x, y], right, right && j < 0)
    }
  }
  at(p, lean, lift, () => {
    if (!back) tails(p, who, f)
    const arm = (j: number) => {
      const span = who === 'mole' ? 10 : floating ? 6 : 7
      const from: Point = [j * (right ? -2 : span - 3), 2]
      const to: Point = [
        right ? (j === 1 ? -2 : 3) - j * step * (fast ? 3 : 2) : j * span,
        6 - (fast ? 2 : 0) - (right ? Math.abs(step) : Math.max(0, j * phase)),
      ]
      glove(p, who, from, to, right && j < 0)
    }
    if (back || right) arm(-1)
    if (back) arm(1)
    coat(p, who, angle)
    if (back) tails(p, who, f)
    if (!back && !right) arm(-1)
    if (!back) arm(1)
    at(p, right && fast ? 1 : 0, -8, () => head(p, who, f))
    if (floating) {
      p.star(-10, 10 + sway, 1, mint)
      p.rect(6, 13 - sway, 1, 1, white)
    }
    if (who === 'awl' && right) p.rect(-5, 5, 1, 2, amber)
  })
}

function footfall(who: Actor) {
  const clips: Parameters<typeof sheet>[1] = { idle: [[0], 1], ko: [[3], 1] }
  for (const [i, direction] of angles.entries()) {
    const base = i * 20
    clips['idle.' + direction] = [
      [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 3, 0, 1].map((x) => base + x),
      who === 'lumen' ? 8 : 6,
    ]
    for (const [j, action] of ['walk', 'run'].entries()) {
      const marks = who === 'lumen' ? undefined : { 0: 'step', 4: 'step' }
      clips[action + '.' + direction] = [
        cycle.map((x) => base + 4 + 8 * j + x),
        j ? 19 : 14,
        true,
        marks,
      ]
    }
  }
  return sheet(
    {
      w: 48,
      h: 48,
      count: 60,
      columns: 10,
      paint(p, i) {
        at(p, 24, 28, () => stride(p, who, angles[Math.floor(i / 20)], i % 20))
      },
    },
    clips,
  )
}
export const pip = () => footfall('pip')
export const awl = () => footfall('awl')
export const lumen = () => footfall('lumen')
export const mole = () => footfall('mole')
