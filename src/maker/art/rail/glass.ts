/** @file 九号站的灯镜。熄灭时可看见破裂的玻璃，点亮时显示厂徽。 */
import {
  type Pixel,
  crest,
  disc,
  ink,
  navy,
  steel,
  indigo,
  wine,
  brown,
  rust,
  amber,
  gold,
  glow,
  cream,
  bay,
  reef,
  sky,
  sw,
} from './ink.ts'
export function glass(p: Pixel, lit: boolean) {
  if (!lit) {
    disc(p, 0, 0, 15, steel, indigo, steel, bay, navy, ink)
    p.line(-13, 3, -1, -13, steel)
    p.line(-13, 5, -4, -7, bay)
    p.line(-3, 13, 11, -6, bay)
    p.line(1, 12, 8, 3, steel)
    crest(p, 0, 0, indigo, reef)
    p.line(6, -15, 1, -7, ink)
    p.line(1, -7, 9, -5, ink)
    p.line(1, -7, -3, -3, ink)
    p.line(1, -6, -3, -2, steel)
    p.rect(-8, -10, 4, 1, sky)
    return
  }
  disc(p, 0, 0, 15, amber, gold, cream, amber, rust, wine, brown, amber)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    p.line(8 * Math.sin(a), 8 * Math.cos(a), 12 * Math.sin(a), 12 * Math.cos(a), gold)
  }
  disc(p, 0, 0, 9, gold, glow, cream)
  crest(p, 0, 0, rust, amber)
}
export function shimmer(p: Pixel, k: number) {
  const n = Number(k >= 5)
  p.star(17, -81, 2 + n, glow)
  p.star(-14, -57, 1 + Number(k < 4), cream)
  p.star(-25, -76, 1 + Number(k === 2), amber)
  for (let i = 0; i < 6; i++) {
    const t = (k + i * 3) % 8
    const dx = 16 + t * 5
    const x = i % 2 ? dx : -dx
    const y = [-86, -88, -61, -72, -64, -71][i] + sw[t]
    p.rect(x, y, 2, 1, t < 4 ? cream : gold)
    if (t < 3) p.line(x, y, x + (i % 2 ? 3 : -3), y, glow)
  }
}
