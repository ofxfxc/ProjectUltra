/** @file 近景的表情。眉毛、眼睑与嘴形分开绘制，元音变化不改变情绪。 */
import type { CloseUp } from '../expressions.ts'
import {
  type Pixel,
  ink,
  plum,
  white,
  wine,
  maroon,
  scarlet,
  red,
  peach,
  butter,
  mint,
  jade,
  pool,
  sky,
} from './ink.ts'
import { blush, cocoa } from './heads.ts'

export function gaze(p: Pixel, m: CloseUp, x: number, y: number, sign: number, kit = false) {
  const { mood } = m
  const sad = mood === 'sad',
    shock = mood === 'shock',
    sharp = mood === 'angry'
  const lid = kit ? cocoa : ink
  const u = x + 1
  const w = kit ? 2 : 3
  p.oval(x, y + 5, w, 1, blush)
  p.line(x - 2, y + 6, x - 1, y + 5, peach)
  p.line(x, y + 6, x + 1, y + 5, peach)
  const brow = y - 4 - (shock ? 2 : 0)
  if (sad) p.line(x - 3 * sign, brow - 1, x + 2 * sign, brow + 2, lid)
  else if (sharp) {
    p.line(x - 3 * sign, brow + 2, x + 3 * sign, brow - 1, ink)
    p.line(x - 3 * sign, brow + 3, x + 2 * sign, brow + 1, ink)
  } else {
    p.rect(x - 2, brow, 4, 1, lid)
    p.rect(x + 2 * sign, brow + 1, 2, 1, lid)
  }
  if (m.blink || mood === 'smile') {
    const a = mood === 'smile' ? -1 : 2
    p.line(x - 3, y + 1, x - 1, y + a, lid)
    p.line(x - 1, y + a, x + 1, y + a, lid)
    p.line(x + 1, y + a, x + 3, y + 1, lid)
    if (!kit) p.rect(x + 1, y + a + 1, 2, 1, lid)
    return
  }
  if (shock) {
    p.oval(x, y, w + 1, 4, lid)
    p.oval(x, y, w, 3, white)
    p.oval(u, y, 1, 2, ink)
    p.rect(u, y, 1, 1, peach)
    return
  }
  if (kit) {
    p.oval(x, y + 1, 2, 3, ink)
    p.rect(x - 1, y + 2, 3, 1, cocoa)
    p.rect(x, y + 3, 2, 1, red)
    p.rect(x - 1, y - 1, 2, 1, white)
    p.rect(u, y + 2, 1, 1, butter)
    p.rect(x, y + 1, 1, 1, ink)
  } else {
    p.rect(x - 3, y - 1, 7, 4, white)
    p.rect(x - 2, y - 2, 6, 6, white)
    p.rect(u - 2, y - 2, 5, 5, pool)
    p.rect(u - 1, y - 2, 3, 4, ink)
    p.rect(u - 2, y + 2, 5, 1, jade)
    p.rect(u - 1, y + 3, 3, 1, ink)
    p.rect(u, y + 2, 2, 1, mint)
    p.rect(x - 1, y - 2, 2, 2, white)
    p.rect(u + 1, y, 1, 1, sky)
    p.rect(x - 3, y - 3, 7, 2, ink)
    p.line(x + 2 * sign, y - 1, x + 4 * sign, y - 3, ink)
    p.rect(x + 3 * sign, y - 1, 1, 2, ink)
    if (sharp) p.line(x - 3 * sign, y, x + 3 * sign, y - 3, ink)
  }
  if (sad) {
    p.rect(x - 1, y + 3, 3, 1, sky)
    p.rect(x + 2 * sign, y + 4, 1, 2, white)
  }
}

export function mouth(p: Pixel, m: CloseUp, x: number, y: number, kit = false) {
  const mood = m.mood
  const width = mood === 'shock' ? 2 : mood === 'smile' ? 5 : kit ? 2 : 3
  const open = m.mouth + (mood === 'shock' || mood === 'smile' ? 2 : 0)
  if (!open) {
    if (mood === 'sad' || mood === 'angry') {
      p.rect(x - 2, y - 1, 5, 1, wine)
      p.rect(x - 3, y, 1, 1, wine)
      p.rect(x + 3, y, 1, 1, wine)
      if (mood === 'angry') p.rect(x - 2, y, 5, 1, white)
    } else {
      p.rect(x - 1, y, 3, 1, wine)
      if (!kit) p.rect(x - 2, y - 1, 1, 1, wine)
      p.rect(x + 2, y - 1, 1, 1, wine)
    }
    return
  }
  const top = y - (mood === 'smile' ? 1 : 0)
  p.oval(x, top + 1, width, Math.max(1, Math.floor(open / 2)), plum)
  p.rect(x - width + 1, top, 2 * width - 1, open, wine)
  if (mood === 'smile' || mood === 'angry') p.rect(x - width + 1, top, width * 2 - 1, 1, white)
  if (open > 1) {
    p.rect(x - width + 1, top + open - 1, width * 2 - 1, 1, maroon)
    p.rect(x - 1, top + open - 1, 3, 1, scarlet)
    p.rect(x, top + open - 1, 1, 1, peach)
  }
  if (kit) p.rect(x - 1, top, 2, 1, white)
}
