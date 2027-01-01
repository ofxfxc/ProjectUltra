/** @file 送线员栎。橙色绒帽两只耳朵不同长，折耳上的线圈随方向转到后侧。 */
import { type Pixel, type Acting, type Mood, k, at, tile, disc, seam } from './ink.ts'

function loopEar(p: Pixel, w: number) {
  const { ink, brick, peach, apricot, sand } = k
  tile(
    p,
    brick,
    ink,
    [-3, -9],
    [-7, -14],
    [-8 + w, -20],
    [-7 + w, -23],
    [-4 + w, -22],
    [-2 + w, -18],
    [1, -11],
  )
  p.line(-6 + w, -21, -4, -14, peach)
  p.line(-5 + w, -20, -3, -14, apricot)
  p.line(-5 + w, -21, -4 + w, -21, sand)
  p.rect(-7 + w, -19, 4, 2, k.honey)
  p.rect(-7 + w, -19, 2, 1, k.bone)
  p.rect(-7 + w, -18, 4, 1, k.rust)
}
function flop(p: Pixel, w: number, back: boolean) {
  const { ink, brick, peach } = k
  tile(
    p,
    k.rose,
    ink,
    [0, -11],
    [2, -17],
    [6, -20 + w],
    [10, -19 + w],
    [13, -15 + w],
    [13, -12 + w],
    [10, -12 + w],
    [7, -14],
    [4, -9],
  )
  tile(p, brick, k.bark, [7, -17 + w], [10, -17 + w], [12, -14 + w], [10, -13 + w], [7, -14 + w])
  p.line(3, -16, 6, -19 + w, peach)
  p.rect(6, -19 + w, 3, 1, k.apricot)
  p.rect(8, -18 + w, 2, 1, k.sand)
  p.rect(10, -16 + w, 1, 2, peach)
  if (!back) p.rect(5, -16, 2, 1, k.peach)
}
export function eye(p: Pixel, m: Mood, right: boolean) {
  const { ink, ice, deep } = k
  if (m === 'blink' || m === 'thinking') {
    p.rect(-1, 1, 4, 1, ink)
    if (right) p.rect(2, 0, 1, 1, ink)
  } else if (m === 'laugh' || m === 'cheer') {
    p.rect(0, -1, 3, 1, ink)
    p.rect(-1, 0, 1, 2, ink)
    p.rect(3, 0, 1, 1, ink)
  } else if (m === 'hit') {
    p.line(-1, -1, 2, 0, ink)
    p.line(2, 0, -1, 2, ink)
  } else {
    p.rect(-1, -2, 4, 2, ink)
    p.rect(0, -1, 3, 4, ink)
    p.rect(0, 1, 2, 1, deep)
    p.rect(1, 2, 1, 1, k.pool)
    p.rect(right ? 2 : 1, -1, 1, 1, ice)
    if (m === 'worry') p.line(0, -4, 2, -5, k.bark)
  }
}
function muzzle(p: Pixel, { face, mood }: Acting) {
  const { ink, peach, bone, paper, sand } = k
  const side = face === 'right'
  if (side) {
    tile(
      p,
      bone,
      ink,
      [-4, -3],
      [0, -7],
      [6, -8],
      [9, -6],
      [9, -1],
      [11, 0],
      [10, 3],
      [7, 5],
      [0, 5],
      [-4, 1],
    )
    p.oval(5, 1, 4, 2, paper)
    at(p, 5, -2, () => eye(p, mood, true))
    p.rect(1, 1, 3, 1, k.apricot)
    p.rect(10, 0, 2, 1, ink)
  } else {
    tile(p, bone, ink, [-8, -2], [-6, -6], [0, -8], [6, -6], [8, -2], [7, 2], [4, 5], [-4, 5], [-7, 2])
    p.rect(-4, 1, 9, 3, paper)
    for (const sign of [-1, 1]) {
      at(p, sign * 5, -1, () => eye(p, mood, false), sign > 0)
      p.rect(sign === 1 ? 5 : -6, 2, 2, 1, peach)
      p.rect(sign * 6, 0, 1, 2, sand)
    }
    p.rect(-1, 1, 2, 1, k.bark)
    p.rect(0, 2, 1, 1, k.bark)
  }
  const x = side ? 8 : 0
  if (mood === 'call' || mood === 'hit' || mood === 'laugh') {
    p.rect(x - 1, 2, 3, 2, ink)
    p.rect(x, 3, 1, 1, k.rose)
  } else if (mood === 'worry') p.line(x - 2, 3, x, 3, k.wine)
  else if (!side) p.rect(x - 1, 3, 3, 1, k.rind)
}

export function roan(p: Pixel, f: Acting) {
  const { ink, bark, brick, rose, peach, apricot, sand, port } = k
  const side = f.face === 'right',
    back = f.face === 'back',
    w = f.wave
  at(p, side ? -2 : 0, 0, () => loopEar(p, w), back)
  at(p, 0, 0, () => flop(p, Math.sign(w), back), back)
  p.oval(-1, -4, 11, 11, ink)
  p.oval(-1, -4, 10, 10, bark)
  p.oval(-1, -6, 10, 8, brick)
  p.oval(0, -7, 9, 7, rose)
  p.rect(-6, -12, 9, 2, peach)
  p.rect(-3, -14, 5, 2, peach)
  p.rect(-2, -14, 3, 1, apricot)
  p.line(-9, -10, -6, -12, apricot)
  p.rect(-8, -9, 2, 1, sand)
  if (back) {
    seam(p, [-10, -4], [8, -4], k.apricot, 0, 2, 2)
    p.oval(0, -2, 6, 3, brick)
    p.line(0, -12, 2, 4, k.bark)
    seam(p, [-1, -12], [1, 3], peach, 0, 1, 2)
  } else {
    muzzle(p, f)
    const x = side ? 3 : 0
    tile(
      p,
      rose,
      bark,
      [x - 9, -5],
      [x - 6, -10],
      [x - 2, -11],
      [x + 3, -10],
      [x + 6, -7],
      [x + 3, -8],
      [x, -7],
      [x - 2, -4],
      [x - 3, -6],
      [x - 7, -3],
    )
    p.rect(x - 5, -10, 4, 1, peach)
    p.rect(x - 4, -9, 2, 1, apricot)
    p.rect(x, -9, 3, 1, peach)
    p.rect(x - 7, -7, 1, 2, peach)
    if (!side) {
      p.line(7, -6, 9, -4, k.bark)
      p.line(9, -4, 9, 0, k.peach)
    }
  }
  const x = back ? 8 : side ? -6 : -9
  disc(p, x, -3, 3, ink, k.rust, k.honey)
  p.rect(x - 1, -4, 2, 1, k.bone)
  p.rect(x, -2, 1, 1, port)
  p.line(x - 1, -3, x + 1, -3, k.wine)
  p.rect(x - 1, -6, 2, 1, k.honey)
}
