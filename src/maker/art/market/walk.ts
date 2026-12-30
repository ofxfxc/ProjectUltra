/** @file 芦与栗的行走循环。左右脚各有落地、承重、抬脚、跨步四拍，跑步时加大跨距和腾空高度。 */
import { type Pixel, sheet, at, swing, octave, ink } from './ink.ts'
import { type Face, reedHead, kitHead } from './heads.ts'
import { boot, sleeve, coat, kitTail, trail, type Joint } from './tailor.ts'

const directions = ['down', 'up', 'right'] as const
export function walkPose(p: Pixel, kit: boolean, direction: Face['direction'], frame: number) {
  const side = direction === 'right'
  const back = direction === 'up'
  const moving = frame >= 4,
    run = frame >= 12
  const k = moving ? (frame - 4) & 7 : 0
  const spread = moving ? [2, 1, 0, -1, -2, -1, 0, 1][k] : 0
  const rise = moving ? swing[k] : 0
  const jump = moving ? [0, 0, -1, 0, 0, 0, -1, 0][k] * (run ? 2 : 1) : Number(frame === 2)
  const wave = moving ? swing[(k + 2) & 7] : [0, -1, 0, 1][frame]
  const lean = side && run ? 2 : 0
  const f: Face = { direction, sway: Math.round(wave / 2), blink: frame === 3 }
  p.oval(0, 16, kit ? 11 : 10, 2, ink)
  if (kit && (side || back)) kitTail(p, side ? -2 : 2, 10 + jump, wave)
  // 只让抬起的脚离地，支撑脚不会跟着躯干上下晃动。
  for (const sign of [-1, 1]) {
    const lift = Math.max(0, -sign * rise) * (run ? 2 : 1)
    const stride = spread * (run ? 4 : 3)
    const ankle: Joint = [
      side ? sign * (moving ? stride : 3) : sign * (kit ? 5 : 3),
      15 - lift + (side ? 0 : Math.round((sign * spread) / 2)),
    ]
    boot(p, kit, side, [sign * 2, 8 + jump], ankle, side && sign < 0)
  }
  at(p, lean, jump, () => {
    trail(p, kit, direction, wave)
    const swingArm = side ? spread * (run ? 3 : 2) : spread
    const arm = (far: boolean) => {
      const sign = far ? -1 : 1
      const wrist: Joint = [
        side ? (far ? 3 : -2) - sign * swingArm : sign * (kit ? 8 : 7),
        7 - (run ? 2 : 0) - (side ? Math.abs(spread) : Math.max(0, sign * spread)),
      ]
      sleeve(p, kit, [side ? (far ? 2 : -2) : sign * 5, 3], wrist, far && side)
    }
    if (side || back) arm(true)
    if (back) arm(false)
    coat(p, kit, direction, wave)
    if (!side && !back) arm(true)
    if (!back) arm(false)
    at(p, side && run ? 1 : 0, kit ? -14 : -17, () => (kit ? kitHead(p, f) : reedHead(p, f)))
  })
}

function walking(kit: boolean) {
  const clips: Parameters<typeof sheet>[1] = { idle: [[0], 1], ko: [[3], 1] }
  for (const [dir, name] of directions.entries()) {
    const start = dir * 20
    const breathe = [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 3, 0]
    clips['idle.' + name] = [breathe.map((n) => start + n), kit ? 7 : 6]
    for (const [j, speed] of ['walk', 'run'].entries())
      clips[speed + '.' + name] = [
        octave.map((i) => start + 4 + j * 8 + i),
        j ? 19 : 14,
        true,
        { 0: 'step', 4: 'step' },
      ]
  }
  return sheet(
    {
      w: 44,
      h: 40,
      count: 60,
      columns: 10,
      paint(p, i) {
        at(p, 22, 20, () => walkPose(p, kit, directions[Math.floor(i / 20)], i % 20))
      },
    },
    clips,
  )
}

export const reed = () => walking(false)
export const kit = () => walking(true)
