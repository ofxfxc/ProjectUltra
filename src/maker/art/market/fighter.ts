/** @file 以脚底为支点的分段表演。预备动作收紧到挥击的前一刻，判定之后才放开重心。 */
import {
  type Pixel,
  sheet,
  at,
  disc,
  ink,
  scarlet,
  peach,
  gold,
  butter,
  light,
  white,
  pool,
  jade,
  mint,
  sky,
  swing,
} from './ink.ts'
import { type Face, reedHead, kitHead } from './heads.ts'
import { type Joint, boot, sleeve, coat, kitTail, trail, reaching } from './tailor.ts'
import { brush, delivery, splash } from './weapons.ts'

type Key = [lean: number, drop: number, fist: Joint, tip: Joint, off: Joint]
const wind: Key[] = [
  [1, 1, [10, 6], [24, -10], [8, 5]],
  [-1, 2, [7, 3], [15, -18], [10, 3]],
  [-3, 1, [-5, 1], [-20, -12], [11, 0]],
  [-4, 2, [-10, 0], [-28, -10], [10, 1]],
  [-5, 1, [-13, -3], [-29, -16], [11, 1]],
  [-6, 3, [-15, -6], [-28, -22], [10, 2]],
  [-5, 2, [-13, -7], [-24, -24], [11, 2]],
  [-1, -1, [0, -10], [6, -27], [10, 1]],
  [4, -2, [14, -7], [32, -19], [-5, 4]],
  [7, 1, [18, 0], [38, -5], [-3, 7]],
  [6, 3, [17, 4], [36, 9], [0, 8]],
  [5, 3, [15, 7], [30, 13], [3, 9]],
  [3, 2, [13, 8], [31, 8], [7, 7]],
  [2, 1, [12, 7], [30, 4], [8, 6]],
  [0, 0, [9, 7], [25, -4], [9, 5]],
]
const charge = [-1, -3, -5, -4, -2, 0, 2, 2]
const rig = (n: number): Key => {
  if (n >= 4 && n <= 18) return wind[n - 4]
  if (n === 19) return [-2, 3, [10, -1], [12, -19], [10, 6]]
  if (n === 20 || n === 21) return [n === 20 ? -6 : -4, 2, [-12, 5], [-26, -6], [5, 0]]
  if (n === 22) return [-3, 5, [5, 11], [24, 15], [10, 11]]
  if (n < 4) return [0, Number(n === 2), [8, 7], [24, -5 + swing[n]], [9, 6]]
  const k = (n - 23) % 8
  if (n < 31)
    return [k < 3 ? -2 : 1, Math.round(swing[k] / 2), [11, charge[k]], [18, -21 + charge[k]], [13, 6]]
  if (n < 39) return [1, k < 4 ? 1 : 0, [12, 2 + swing[k]], [0, 0], [-8, 6]]
  if (n < 43) return [2, 1, [11, -1 - swing[k]], [0, 0], [11, 3]]
  return [0, -[0, 3, 5, 3, 0, 1][n - 43], [9, -6], [18, -23], [-9, -5]]
}

function fighter(p: Pixel, kit: boolean, n: number) {
  const [lean, drop, hand, tip, off] = rig(n)
  const k = n & 7
  const ko = n === 22,
    guard = n === 19,
    hurt = n === 20 || n === 21
  const spell = n >= 23 && n < 31,
    talk = n >= 31 && n < 39,
    item = n >= 39 && n < 43
  const cheer = n >= 43
  const wave = swing[k]
  const fire = n >= 11 && n <= 14
  const face: Face = {
    direction: cheer || n === 31 ? 'down' : 'right',
    sway: wave,
    blink: ko || guard || n === 3 || n === 46,
    mouth: hurt ? 'hurt' : fire || talk ? 'talk' : cheer ? 'grin' : undefined,
  }
  const eye = kit ? gold : mint
  p.oval(0, 16, 14, 2, ink)
  if (n >= 12 && n <= 14) splash(p, kit, n - 12)
  if (kit) kitTail(p, lean - 3, drop + 9, wave)
  // 低姿态压腿。跃起时脚和上身一起离开影子。
  const up = cheer ? drop : 0
  const spread = fire ? 10 : guard ? 7 : ko ? 8 : 5
  boot(p, kit, true, [lean + 2, drop + 7], [spread, 15 + up], true)
  boot(p, kit, true, [lean - 3, drop + 7], [-spread - 1, 15 + up])
  sleeve(p, kit, [lean + 3, 3 + drop], off, true)
  at(p, lean, drop, () => {
    trail(p, kit, face.direction, wave)
    coat(p, kit, face.direction, wave)
  })
  const shoulder: Joint = [lean + (hand[0] < lean ? -3 : -1), drop + 4]
  const behind = guard || fire || item || spell || cheer || n === 10
  const head = () =>
    at(p, lean + (ko || fire ? 2 : 0), drop + (kit ? -14 : -17) + (ko ? 3 : 0), () =>
      kit ? kitHead(p, face) : reedHead(p, face),
    )
  if (!behind) head()
  // 收在身侧的提绳、转到身前的笔和投出去的包裹各自有不同的外轮廓。
  if (kit) {
    if (n >= 4 && n <= 18)
      delivery(p, hand, [Math.round(tip[0] * 0.78), Math.round(tip[1] * 0.85)], fire ? -2 : 3)
    else if (item) delivery(p, hand, [14, -7 - wave], 0)
  } else if (!talk && !item) brush(p, hand, tip)
  reaching(p, kit, shoulder, hand)
  if (behind) head()
  if (guard) {
    const h = 15
    for (const [dx, y] of [
      [-5, -15],
      [0, -11],
      [1, -4],
      [0, 4],
      [-5, 10],
    ])
      disc(p, h + dx, y, 2, pool, jade)
    p.line(10, -15, 16, -7, eye)
    p.line(16, -7, 15, 3, white)
    p.line(15, 3, 10, 10, eye)
    p.star(16, -2, 3, white)
  }
  if (hurt) {
    p.star(8, -7, n === 20 ? 6 : 3, peach)
    p.star(-13, -20, 2, scarlet)
  }
  if (item && !kit) {
    disc(p, 14, -6 - wave, 4, ink, gold, butter, light)
    p.star(13, -7 - wave, 2, white)
  }
  if (talk) {
    const size = wave > 0 ? 2 : 1
    for (let i = 0; i < 3; i++) p.star(13 + i * 5, -11 + swing[(k + i) & 7], size, i === 1 ? eye : light)
  }
  if (spell || cheer) {
    const x = spell ? 19 : 16
    disc(p, x, -19 + drop, 4 + Number(wave > 0), pool, jade, eye, white)
    for (let i = 0; i < 3; i++) {
      const j = (i * 3 + k) & 7
      p.star(
        x + swing[j] * 5,
        -19 + drop + swing[(j + 2) & 7] * 4,
        i === 0 ? 3 : 1,
        i === 1 ? sky : light,
      )
    }
    if (cheer) p.star(-11, -13 + drop, 3, eye)
  }
}

function combatant(kit: boolean) {
  const from = (start: number, n: number) => Array.from({ length: n }, (_, i) => start + i)
  return sheet(
    {
      w: 84,
      h: 56,
      count: 49,
      columns: 7,
      paint(p, n) {
        at(p, 38, 36, () => fighter(p, kit, n))
      },
    },
    {
      idle: [[0, 1, 2, 1, 0, 1, 2, 1, 0, 3, 0, 1], 6],
      walk: [[0, 1, 2, 1], 10],
      attack: [from(4, 15), 18, false, { 9: 'swing' }],
      'attack.prepare': [from(4, 8), 16, false],
      'attack.recover': [from(12, 7), 19, false, { 1: 'swing' }],
      guard: [[19], 1],
      hit: [[20, 21, 20, 21, 1], 14, false],
      ko: [[22], 1],
      cast: [from(23, 8), 12, true, { 3: 'shine' }],
      act: [from(31, 8), 12],
      item: [from(39, 4), 8],
      victory: [from(43, 6), 9],
    },
  )
}
export const painter = () => combatant(false)
export const courier = () => combatant(true)
