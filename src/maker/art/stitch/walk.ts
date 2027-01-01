/** @file 按路程采样的八拍步态，脚着地时发声。原地和飞行时不用这两个落脚标记。 */
import { type Pixel, type Facing, type Acting, at, k, sheet, loop, sway } from './ink.ts'
import { roan } from './face.ts'
import { paw, vest, tails, boot } from './uniform.ts'
import { tin, wing, kerchief } from './tin.ts'

export function stride(p: Pixel, who: 'roan' | 'tin', face: Facing, n: number) {
  const i = n & 7,
    side = face === 'right',
    back = face === 'back'
  const moving = n >= 4,
    fast = n >= 12
  const step = moving ? sway[i] : 0,
    foot = moving ? sway[(i + 2) & 7] : 0
  const w = moving ? sway[(i + 3) & 7] : [0, 1, 0, -1][i]
  const f: Acting = { face, wave: w, mood: n === 3 ? 'blink' : 'rest' }
  const lift = moving ? (i % 4 === 2 ? (fast ? -2 : -1) : 0) : Number(n === 2)
  p.oval(0, 20, who === 'roan' ? 10 : 7, 2, k.ink)
  if (who === 'tin') {
    at(p, 0, (fast ? -2 : 1) + w, () => {
      for (const u of [-1, 1]) {
        p.oval(u * 3, 13, 3, 2, k.ink)
        p.oval(u * 3, 13, 2, 1, k.ochre)
      }
      p.oval(0, 9, 7, 6, k.ink)
      p.oval(0, 9, 6, 5, k.ochre)
      p.oval(side ? 2 : 0, 10, 4, 3, back ? k.honey : k.bone)
      at(p, -4, 9, () => wing(p, 2 * w - 2, side))
      if (!side) at(p, 4, 9, () => wing(p, 2 * w - 2, false), true)
      tin(p, f)
      at(p, 0, 8, () => kerchief(p, f))
    })
    return
  }
  const lean = side && fast ? 2 : 0
  for (const j of [-1, 1]) {
    const x = side ? j * (moving ? step * (fast ? 4 : 3) : 2) : j * 4
    const y = 19 + (side ? 0 : Math.round((j * step) / 2)) + Math.min(0, j * foot) * (fast ? 2 : 1)
    boot(p, [j * 3 + lean, 11 + lift], [x, y], side, j === -1 && side)
  }
  at(p, lean, 13 + lift, () => {
    const arm = (j: number) =>
      paw(
        p,
        [side ? -j : j * 5, -4],
        [side ? -j * (2 + step * (fast ? 4 : 2)) : j * 8, (fast ? -2 : 1) - Math.max(0, j * foot)],
        j === -1 && side,
      )
    if (!back) tails(p, face, w, fast ? 4 : 0)
    if (side || back) arm(-1)
    if (back) arm(1)
    vest(p, face)
    if (back) tails(p, face, w)
    if (!back && !side) arm(-1)
    if (!back) arm(1)
    at(p, lean ? 1 : 0, -13, () => roan(p, f))
  })
}

function make(who: 'roan' | 'tin') {
  const faces = ['front', 'right', 'back'] as const
  const clips: Parameters<typeof sheet>[1] = { idle: [[0], 1], ko: [[3], 1] }
  for (const [i, direction] of ['down', 'right', 'up'].entries()) {
    const base = i * 20
    clips['idle.' + direction] = [
      [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 3, 0, 1].map((n) => base + n),
      who === 'tin' ? 8 : 6,
    ]
    for (const [j, action] of ['walk', 'run'].entries()) {
      clips[action + '.' + direction] = [
        loop.map((n) => base + 4 + 8 * j + n),
        j ? 18 : 13,
        true,
        who === 'tin' ? undefined : { 0: 'step', 4: 'step' },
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
        at(p, 24, 25, () => stride(p, who, faces[Math.floor(i / 20)], i % 20))
      },
    },
    clips,
  )
}
export const runner = () => make('roan')
export const canary = () => make('tin')
