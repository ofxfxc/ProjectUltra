/** @file 跑动、持针、后仰时可以分别落脚、伸手和调整披肩。坐标相对髋部。 */
import { type Pixel, type Dot, type Facing, at, k, tile, disc, seam } from './ink.ts'
export function boot(p: Pixel, [x, y]: Dot, [u, v]: Dot, side: boolean, far: boolean) {
  const { ink, port, bark, brick, peach, plum } = k
  tile(p, far ? port : plum, ink, [x - 2, y], [x + 2, y], [u + 2, v - 1], [u - 2, v - 1])
  at(p, u, v, () => {
    tile(
      p,
      far ? bark : brick,
      ink,
      [-3, -4],
      [2, -4],
      [2, -2],
      [side ? 5 : 3, -1],
      [side ? 5 : 3, 1],
      [-3, 1],
    )
    p.line(-2, 0, side ? 4 : 2, 0, far ? plum : bark)
    p.rect(-2, -3, 4, 1, far ? brick : peach)
    if (!far) {
      p.rect(1, -2, 2, 1, k.honey)
      p.rect(side ? 3 : 1, -1, 2, 1, k.apricot)
    }
  })
}
export function paw(p: Pixel, [x, y]: Dot, [u, v]: Dot, far = false) {
  const { ink, pool, deep, teal, ice, jade } = k
  tile(
    p,
    far ? deep : pool,
    ink,
    [x - 1, y - 2],
    [x + 2, y - 2],
    [u + 2, v],
    [u - 1, v + 2],
    [u - 3, v],
    [x - 2, y + 1],
  )
  p.line(x, y, u, v, far ? pool : teal)
  disc(p, u, v, 3, ink, far ? deep : teal, far ? pool : jade)
  p.rect(u - 1, v - 2, 2, 1, far ? teal : ice)
  p.rect(u + 1, v, 1, 2, deep)
}
export function tails(p: Pixel, f: Facing, w: number, reach = 0) {
  const { ink, pool, deep, teal, jade } = k
  if (f === 'right') {
    const tx = -14 - reach
    tile(
      p,
      deep,
      ink,
      [-3, -7],
      [-10, -7],
      [tx - 4, -11 + w],
      [tx - 3, -8 + w],
      [tx - 6, -6 + w],
      [tx, -4 + w],
      [-9, -3],
      [-4, -1],
    )
    p.line(tx - 2, -9 + w, -9, -6, teal)
    seam(p, [tx - 2, -8 + w], [-10, -5], jade, 1, 2, 1)
    tile(
      p,
      pool,
      ink,
      [-4, -6],
      [-10, -4],
      [tx, -3 + w],
      [tx - 4, w],
      [tx, w],
      [tx - 1, 3 + w],
      [-12, 1],
      [-5, -2],
    )
    p.line(tx, -2 + w, -6, -4, teal)
    p.line(tx, -2 + w, tx + 1, w, jade)
  } else {
    for (const j of [-1, 1]) {
      const end = j * 9 + w
      tile(
        p,
        pool,
        ink,
        [j * 4, -5],
        [j * 6 + 2 * w, 1],
        [end, 6],
        [end - j * 4, 5],
        [end - j * 5, 8],
        [j * 2, 4],
        [0, -5],
      )
      p.line(j * 3, -3, end - 3 * j, 5, teal)
      p.line(end - 4 * j, 4, end - 2 * j, 3, jade)
    }
  }
}
export function vest(p: Pixel, f: Facing) {
  const { ink, pool, deep, teal, jade, ice, honey } = k
  const side = f === 'right',
    back = f === 'back'
  tile(p, deep, ink, [-5, -7], [-8, 2], [-1, 4], [7, 2], [5, -7])
  p.rect(-3, -4, 7, 6, pool)
  p.line(-4, 1, 3, 1, teal)
  if (back) p.oval(0, 3, 3, 2, k.bone)
  else {
    const ox = side ? 4 : 0
    p.rect(ox, -5, 2, 7, teal)
    p.rect(ox, 0, 1, 1, honey)
    p.line(ox - 1, 0, -1, 3, jade)
    p.line(-3, -5, side ? 0 : 5, 0, k.bark)
    p.line(-3, -4, side ? -1 : 4, 0, k.ochre)
  }
  const x = side ? -5 : back ? -4 : 5
  at(p, x, 1, () => {
    tile(p, k.brick, ink, [-3, -3], [3, -3], [3, 2], [1, 3], [-2, 3], [-3, 2])
    p.rect(-2, -2, 5, 2, k.rose)
    p.rect(-1, -2, 3, 1, k.peach)
    p.rect(-2, 0, 5, 1, k.bark)
    p.rect(0, 0, 1, 2, honey)
  })
  p.oval(0, -5, 8, 4, ink)
  p.oval(0, -5, 7, 3, deep)
  p.oval(0, -6, 7, 3, pool)
  p.oval(0, -7, 6, 3, teal)
  p.line(-4, -5, 3, -4, jade)
  p.rect(-5, -6, 3, 1, ice)
  disc(p, side ? 3 : 0, -4, 2, ink, honey, k.bone)
}
