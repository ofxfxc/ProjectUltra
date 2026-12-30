/** @file 《散场以后》的像素工具。胶片场景限制在一组靛蓝、柿红和钨丝灯色阶内。 */
import { random } from '../../../kit/art/pixel.ts'
import { strip, type Strip } from '../strip.ts'
import { type Pixel, facet, tile } from '../iris/ink.ts'
export { random, facet, tile, type Pixel }
export const ink = '#09091b',
  coal = '#17152b',
  navy = '#242340',
  denim = '#343962',
  fog = '#697aaa',
  ice = '#a5cadd',
  aqua = '#53eecc',
  pool = '#1e939b',
  lake = '#175373',
  chalk = '#fff8df',
  butter = '#ffdf83',
  gold = '#ffad3f',
  brown = '#b55735',
  port = '#552037',
  wine = '#8d223b',
  tango = '#e03749',
  tomato = '#ff634e',
  blush = '#ffa47b',
  plum = '#3b1a36',
  dust = '#654465',
  mauve = '#9e6580'
export const cycle = [0, 1, 2, 3, 4, 5, 6, 7]
export const sway = [0, 1, 2, 3, 4, 3, 2, 1]
export function sheet(art: Strip, tags: Parameters<typeof strip>[1]) {
  return strip(art, tags, 'One More Frame · ProjectUltra / MIT')
}
export function scene(paint: Strip['paint'], count: 4 | 8 = 8) {
  return sheet(
    { w: 384, h: 108, count, columns: 4, paint: (p, n) => paint(p, n * (8 / count)) },
    { idle: [cycle.slice(0, count), count === 4 ? 4 : 6] },
  )
}
export function local(p: Pixel, x: number, y: number, flip: boolean, draw: () => void) {
  p.c.save()
  p.c.translate(x + (flip ? 1 : 0), y)
  if (flip) p.c.scale(-1, 1)
  draw()
  p.c.restore()
}
export function disc(p: Pixel, x: number, y: number, r: number, ...colors: string[]) {
  for (const color of colors) {
    p.oval(x, y, r, r, color)
    r--
  }
}
/** @brief 六孔卷盘。每个周期转过一个孔距，最后一帧与第一帧连续。 */
export function wheel(p: Pixel, x: number, y: number, r: number, n: number, lit = false) {
  disc(p, x, y, r, ink, lit ? butter : ice, lit ? brown : denim, lit ? gold : fog)
  const a = Math.floor(r * 0.22)
  for (let i = 0; i < 6; i++) {
    const t = (Math.PI * (i + n / 8)) / 3
    const u = x + Math.round((r - 3) * 0.68 * Math.cos(t)),
      v = y + Math.round((r - 3) * 0.68 * Math.sin(t))
    disc(p, u, v, a, lit ? port : ink)
  }
  disc(p, x, y, Math.max(2, a), ink, lit ? chalk : ice)
  p.rect(x, y, 1, 1, ink)
}
