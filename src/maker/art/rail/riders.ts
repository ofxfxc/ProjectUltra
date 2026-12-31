/** @file 车站乘员登场。举牌、扳手、离手的光棱各有独立末端，地面和悬浮姿态共享动作时钟。 */
import {
  type Pixel,
  sheet,
  sw,
  at,
  box,
  disc,
  ink,
  gold,
  red,
  amber,
  cream,
  sky,
  mint,
  teal,
  white,
} from './ink.ts'
import { performanceClips } from '../performance.ts'
import { type Gaze, head } from './cast.ts'
import { glove, shoe, coat, tails } from './uniform.ts'
import { gear, flash, type Rider } from './gear.ts'
import { swing } from './swing.ts'

function exchange(p: Pixel, hand: [number, number], item: boolean, k: number) {
  const [x, y] = hand
  if (item) {
    box(p, x, y - 8, 8, 9, ink, red)
    p.rect(x + 1, y - 7, 6, 2, cream)
    p.rect(x + 2, y - 9, 4, 2, amber)
    p.star(x + 4, y - 3, 1, gold)
  } else {
    box(p, x - 2, y - 7, 13, 7, ink, cream)
    p.rect(x + 6, y - 6, 2, 5, red)
    p.rect(x, y - 5, 4, 1, amber)
    p.star(x + 11, y - 6 + k, 1, white)
  }
}
export function perform(p: Pixel, who: Rider, n: number) {
  const [x, y, hand, tip, off] = swing(who, n)
  const k = sw[n % 8],
    ko = n === 22,
    hurt = n === 20 || n === 21,
    guard = n === 19
  const cast = n >= 23 && n < 31,
    act = n >= 31 && n < 39,
    item = n >= 39 && n < 43,
    joy = n >= 43
  const high = n >= 11 && n <= 14
  const face: Gaze = {
    angle: joy ? 'down' : 'right',
    blink: ko || n === 3 || guard,
    swing: k,
    hurt,
    smile: joy,
  }
  p.oval(0, 17, who === 'lumen' ? 9 : 14, 2, ink)
  flash(p, who, n)
  const jump = joy || high ? Math.min(0, y) : 0
  if (who !== 'lumen' || ko) {
    shoe(p, who, [x - 3, 6 + y], [ko ? -8 : -6, 15 + jump], true, true)
    shoe(p, who, [x + 3, 6 + y], [ko ? 10 : 5 + Math.max(0, x), 15 + jump], true)
  }
  at(p, x, y, () => tails(p, who, face))
  glove(p, who, [x + 3, y + 2], off, true)
  const raised = n === 12 || cast || joy
  function hold() {
    if (act || item) exchange(p, hand, item, k)
    else gear(p, who, hand, tip, n)
    glove(p, who, [x - 3, y + 2], hand)
  }
  at(p, x, y, () => {
    coat(p, who, face.angle)
  })
  if (raised) hold()
  at(p, x, y, () => {
    at(p, ko ? 4 : high ? 2 : 0, ko ? -3 : -8, () => head(p, who, face))
  })
  if (!raised) hold()
  if (guard) {
    for (const d of [-1, 1]) p.line(21, 0, 18, 12 * d, sky)
    p.star(21, 0, 2, white)
  }
  if (cast || joy || (who === 'lumen' && !ko && !hurt)) {
    const c = who === 'pip' ? gold : who === 'awl' ? sky : mint
    p.star(-15, -8 + k, joy ? 3 : 1, c)
    if (cast) {
      for (let j = 0; j < 3; j++) {
        const a = (n + j * 3) % 8
        p.star(tip[0] + 5 * sw[a], tip[1] + 5 * sw[(a + 2) % 8], j === 0 ? 2 : 1, j === 1 ? white : c)
      }
    }
    if (who === 'lumen') disc(p, x - 4, y + 8, 2, teal, mint, white)
  }
  if (hurt) p.star(11, -9 + k, 3, cream)
  if (high && n > 11) p.star(tip[0] + 2, tip[1] - 4, 3, white)
}
function rider(who: Rider) {
  return sheet(
    {
      w: 88,
      h: 60,
      count: 49,
      columns: 7,
      paint(p, n) {
        at(p, 40, 39, () => perform(p, who, n))
      },
    },
    performanceClips(),
  )
}
export const flagger = () => rider('pip')
export const fitter = () => rider('awl')
export const firefly = () => rider('lumen')
