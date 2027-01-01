/** @file 演武。栎提针挑线，铃从翼下抛出铜铃，回落时各走自己的轨迹。 */
import { type Pixel, type Acting, type Mood, type Dot, k, sway, at, sheet, seam, thread } from './ink.ts'
import { roan } from './face.ts'
import { tin, wing, kerchief } from './tin.ts'
import { boot, paw, tails, vest } from './uniform.ts'
import { stitch, billow, wield, trade, charm } from './needle.ts'
import { performanceClips } from '../performance.ts'

function throwBell(p: Pixel, n: number, hand: Dot, tip: Dot) {
  const [x, y] = hand
  const loose = n >= 12 && n < 17,
    cast = n >= 23 && n < 31
  const [u, v] = loose || cast ? tip : n >= 6 && n < 12 ? [x - 6, y - 5] : [x + 3, y - 3]
  thread(p, [x, y], [x + 6, y + 3], [u, v - 5], k.honey)
  charm(p, u, v, n)
  if (loose)
    for (let i = 1; i < 4; i++) {
      seam(p, [x + 1, y + 2 * i], [u - 6, v + i], i === 2 ? k.sun : k.rose, n)
    }
}
export function action(p: Pixel, bird: boolean, n: number) {
  const w = sway[n & 7]
  const [x, y, hand, tip, off] = stitch(n)
  const ko = n === 22,
    hurt = n === 20 || n === 21,
    guard = n === 19,
    joy = n >= 43
  const cast = n >= 23 && n <= 30,
    act = n >= 31 && n <= 38,
    item = n >= 39 && n <= 42
  const face = joy ? 'front' : 'right',
    high = joy || (n >= 11 && n <= 14)
  const mood: Mood =
    ko || guard || n === 3 ? 'blink' : hurt ? 'hit' : joy ? 'laugh' : act && w > 0 ? 'call' : 'rest'
  const f: Acting = { mood, face, wave: w }
  p.oval(0, 7, bird ? 9 : 14, 2, k.ink)
  if (!bird) billow(p, n)
  const grip = () => {
    if (act || item) trade(p, hand, item, w)
    else if (bird) throwBell(p, n, hand, tip)
    else wield(p, n, hand, tip)
  }
  if (bird) {
    const behind = (n >= 6 && n < 12) || hurt
    if (behind) grip()
    at(p, x, ko ? -7 : y - 15 + w, () => {
      p.oval(0, 10, 7, 6, k.ink)
      p.oval(0, 10, 6, 5, k.ochre)
      p.oval(1, 11, 4, 3, k.bone)
      at(p, 5, 9, () => wing(p, n >= 11 && n <= 14 ? -5 : w * 2 - 2, false), true)
      tin(p, f)
      at(p, 0, 8, () => kerchief(p, f))
      at(p, -4, 9, () => wing(p, ko ? 1 : 2 * w - 2, false))
    })
    if (!behind) grip()
  } else {
    const jump = high ? Math.min(y, 0) : 0
    boot(p, [x - 3, y], [ko ? -9 : -6, jump + 6], true, true)
    boot(p, [x + 3, y], [ko ? 11 : 5 + Math.max(x, 0), jump + 6], true, false)
    at(p, x, y, () => tails(p, face, w, high ? 3 : 0))
    paw(p, [x + 3, y - 3], off, true)
    at(p, x, y, () => vest(p, face))
    const behind = high || cast || n === 10
    const hold = () => {
      grip()
      paw(p, [x - 3, y - 3], hand)
    }
    if (behind) hold()
    at(p, x + (ko ? 6 : high ? 2 : 0), y - (ko ? 8 : 13), () => roan(p, f))
    if (!behind) hold()
  }
  if (hurt) p.star(10, -13 + w, 4, k.bone)
  if (guard) {
    thread(p, [17, -21], [26, -10], [19, 5], k.jade)
    p.star(21, -6, 3, k.ice)
  }
  if (cast || joy) {
    p.star(-17, -15 + w, joy ? 3 : 1, k.mint)
    if (cast)
      for (let i = 0; i < 4; i++) {
        const a = (n + 2 * i) & 7
        p.star(tip[0] + 4 * sway[a], tip[1] + 4 * sway[(a + 2) & 7], i ? 1 : 2, bird ? k.bone : k.mint)
      }
  }
}
const duel = (bird: boolean) =>
  sheet(
    {
      w: 88,
      h: 61,
      count: 49,
      columns: 7,
      paint(p, n) {
        at(p, 40, 45, () => action(p, bird, n))
      },
    },
    performanceClips(),
  )
export const sabre = () => duel(false)
export const bells = () => duel(true)
