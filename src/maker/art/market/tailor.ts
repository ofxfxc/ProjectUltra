/** @file 夜市的短褂与邮差装。手腕、脚踝是局部锚点，战斗可独立调整支撑脚和手里的物品。 */
import {
  type Pixel,
  box,
  disc,
  tile,
  facet,
  ink,
  iris,
  wine,
  scarlet,
  red,
  maroon,
  apricot,
  white,
  peach,
  bronze,
  butter,
  gold,
  pool,
  jade,
  mint,
  bay,
  light,
  navy,
  sky,
} from './ink.ts'
import { skin, nut, toast, cocoa, biscuit, type Face } from './heads.ts'

export type Joint = [number, number]
type View = Face['direction']

/** @brief 在两个关节之间描出沿线分布、具有统一宽度的圆头笔划。 */
export function stroke(p: Pixel, [x, y]: Joint, [u, v]: Joint, r: number, color: string) {
  const n = Math.max(Math.abs(x - u), Math.abs(y - v), 1)
  for (let i = 0; i <= n; i++)
    p.oval(Math.round(x + ((u - x) * i) / n), Math.round(y + ((v - y) * i) / n), r, r, color)
}

export function boot(p: Pixel, kit: boolean, side: boolean, from: Joint, ankle: Joint, far = false) {
  const [x, y] = ankle
  stroke(p, from, ankle, 2, ink)
  stroke(p, from, ankle, 1, kit ? nut : iris)
  if (!kit) {
    p.rect(x - 1, y - 3, 3, 2, far ? red : gold)
    p.rect(x - 1, y - 4, 3, 1, far ? apricot : butter)
  }
  p.rect(x - 2, y - 1, 5 + Number(side), 3, ink)
  p.rect(x - 1, y - 1, 3 + Number(side), 2, kit ? cocoa : bronze)
  p.rect(x - 1, y, 3 + Number(side), 1, kit ? (far ? nut : toast) : far ? red : apricot)
  p.rect(x + (side ? 2 : 0), y - 1, 1, 1, kit ? peach : light)
}

function parcel(p: Pixel, u: number, v: number, width: number, height: number) {
  box(p, u, v, width, height, ink, bronze)
  box(p, u + 1, v + 1, width - 2, height - 3, cocoa, apricot)
  p.rect(u + 1, v + 1, width - 2, 1, butter)
  p.rect(u + 2, v + 3, width - 4, 1, maroon)
  p.rect(u + (width >> 1) - 1, v + 1, 2, height - 2, scarlet)
  p.rect(u + (width >> 1), v + 2, 1, height - 4, peach)
  p.rect(u + 2, v + 2, 2, 2, white)
}
export function kitTail(p: Pixel, x: number, y: number, wave: number) {
  const a: Joint = [x, y]
  const b: Joint = [x - 6, y + 2]
  const c: Joint = [x - 12, y + wave - 1]
  for (const [r, color] of [
    [3, ink],
    [2, nut],
  ] as const) {
    stroke(p, a, b, r, color)
    stroke(p, b, c, r, color)
  }
  p.oval(x - 10, y + wave, 2, 1, toast)
  p.oval(...c, 2, 2, peach)
  p.oval(...c, 1, 1, biscuit)
}

function streamer(p: Pixel, kit: boolean, side: boolean, wave: number) {
  const y = wave - 3
  const x = side ? -16 : -11
  tile(
    p,
    kit ? scarlet : jade,
    ink,
    [-2, 0],
    [-6, 0],
    [x, y],
    [x + 1, y + 3],
    [x - 2, y + 4],
    [x + 2, y + 5],
    [-7, 4],
    [-3, 4],
  )
  p.line(-6, 1, x + 2, y + 1, kit ? apricot : mint)
  p.line(-5, 3, x + 1, y + 4, kit ? maroon : pool)
  p.line(x + 3, y + 2, x + 3, y + 4, kit ? butter : light)
}
export function trail(p: Pixel, kit: boolean, direction: View, wave: number) {
  if (direction !== 'up') streamer(p, kit, direction === 'right', wave)
}
export function coat(p: Pixel, kit: boolean, direction: View, wave: number) {
  const side = direction === 'right'
  const back = direction === 'up'
  if (kit) {
    p.oval(0, 5, 8, 7, ink)
    p.oval(0, 5, 7, 6, cocoa)
    p.oval(0, 4, 7, 5, nut)
    p.oval(side ? 2 : 0, 6, 5, 4, biscuit)
    tile(p, pool, ink, [-6, 0], [-5, 4], [6, 5], [7, 10], [2, 12], [-6, 11], [-8, 10])
    p.line(-6, 7, 5, 8, bay)
    p.line(-6, 8, 5, 9, jade)
    if (back) parcel(p, -6, 1, 13, 11)
    else {
      p.line(side ? 5 : 4, 1, -5, 7, bronze)
      p.line(side ? 5 : 4, 2, -5, 8, gold)
      if (side) parcel(p, -10, 1, 8, 10)
      else parcel(p, -3, 4, 8, 8)
    }
  } else {
    const span = side ? 6 : 8
    tile(p, peach, ink, [-5, 0], [5, 0], [6, 5], [span, 10], [2, 12], [-span, 11], [-6, 5])
    facet(p, white, [-4, 0], [4, 0], [5, 6], [span - 1, 10], [3, 10], [-4, 9])
    p.line(-5, 2, -5, 7, white)
    p.line(-4, 6, -6, 9, light)
    p.rect(-5, 6, 11, 3, wine)
    p.rect(-5, 6, 11, 2, gold)
    p.rect(-3, 6, 6, 1, butter)
    p.line(-span + 1, 10, 2, 11, red)
    p.line(2, 11, span - 1, 10, scarlet)
    if (back) {
      p.rect(-3, 2, 7, 3, pool)
      p.line(-3, 3, 0, 5, sky)
      p.line(0, 5, 3, 3, sky)
      p.line(-4, 2, 5, 8, bronze)
      box(p, -3, 7, 7, 4, ink, bronze)
      p.rect(-2, 8, 5, 1, gold)
    } else {
      const x = side ? 4 : 0
      p.line(x - 4, 2, x, 5, pool)
      if (!side) p.line(x + 4, 2, x, 5, pool)
      p.line(x, 4, x, 6, bay)
      p.line(x, 9, x - 1, 10, maroon)
      p.rect(-3, 9, 1, 1, sky)
      p.rect(4, 9, 2, 1, bay)
      p.rect(x - 1, 6, 3, 3, bronze)
      p.rect(x - 1, 6, 3, 2, red)
      p.rect(x, 6, 1, 1, butter)
    }
  }
  if (back) streamer(p, kit, side, wave)
  p.oval(0, 1, 7, 2, ink)
  p.oval(0, 1, 6, 1, kit ? scarlet : bay)
  p.line(-4, 1, side ? 6 : 3, 2, kit ? apricot : mint)
  const pin = side ? 5 : back ? -5 : -4
  disc(p, pin, 2, 2, kit ? wine : navy, kit ? gold : jade)
  p.rect(pin, 2, 1, 1, kit ? white : butter)
}

export function sleeve(p: Pixel, kit: boolean, from: Joint, to: Joint, far = false) {
  const wrist: Joint = [to[0], to[1] - 1]
  stroke(p, from, wrist, 3, ink)
  stroke(p, from, wrist, 2, kit ? (far ? cocoa : nut) : far ? peach : light)
  stroke(p, from, wrist, 1, kit ? toast : far ? butter : white)
  const [x, y] = to
  p.rect(x - 2, y - 2, 5, 2, kit ? pool : maroon)
  p.rect(x - 1, y - 2, 3, 1, kit ? mint : gold)
  disc(p, x, y + 1, 2, ink, kit ? nut : skin)
  p.rect(x, y, 2, 1, kit ? peach : light)
}

/** @brief 战斗里手腕的行程较长。上臂是衣袖，前臂更细，肘部根据举手、前推和拉弓分别折叠。 */
export function reaching(p: Pixel, kit: boolean, shoulder: Joint, hand: Joint) {
  const [x, y] = shoulder,
    [u, v] = hand
  const lift = v < y - 3
  const dx = u - x
  const forward = dx >= 0 ? 1 : -1
  const elbow: Joint = [
    x + Math.round(dx * (lift ? 0.78 : 0.46)),
    lift ? Math.max(y - 2, Math.min(y + 1, v + 6)) : Math.max(y + 1, Math.min(y + 5, v + 2)),
  ]
  const wrist: Joint = [u - forward, v + (lift ? 2 : 0)]
  const coat = kit ? nut : peach,
    lit = kit ? toast : white
  stroke(p, shoulder, elbow, 3, ink)
  stroke(p, elbow, wrist, 2, ink)
  stroke(p, shoulder, elbow, 2, coat)
  stroke(p, elbow, wrist, 1, kit ? toast : skin)
  p.line(x, y - 1, elbow[0], elbow[1] - 1, lit)
  p.rect(x - 1, y - 1, 2, 2, lit)
  disc(p, ...elbow, 2, ink, kit ? pool : maroon)
  p.rect(elbow[0], elbow[1] - 1, 1, 2, kit ? mint : gold)
  p.rect(elbow[0] + forward, elbow[1] + 1, 1, 1, kit ? bay : scarlet)
  disc(p, u, v, 2, ink, kit ? nut : skin)
  p.rect(u - 1, v - 1, 2, 1, kit ? peach : light)
}
