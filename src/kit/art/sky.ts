import { Pixel, random } from './pixel.ts'

/** @brief 通过多层不同色调的云团形成远近层次。 */
function cloud(p: Pixel, x: number, y: number, size: number, palette: string[], seed: number) {
  const rand = random(seed)
  for (let i = 0; i < 14; i++) {
    const w = size * (0.16 + rand() * 0.21)
    const h = Math.round(w * (0.45 + rand() * 0.34))
    const cx = x + size * (rand() - 0.5)
    const cy = y - rand() * Math.max(1, size * 0.18 - Math.abs(cx - x) * 0.32)
    palette.forEach((col, j) => {
      const off = [0, 0.14, 0.47, 0.88][j]
      p.oval(cx + w * off * 0.35, cy + h * off, Math.round(w), Math.max(1, h), col)
    })
  }
  for (let i = 0; i < 14; i++)
    p.rect(
      x + (rand() - 0.65) * size * 1.8,
      y + size * rand() * 0.28,
      2 + rand() * size * 0.4,
      1 + rand(),
      palette[2],
    )
}

function archipelago(p: Pixel, base: number, shade: string, seed: number) {
  const rand = random(seed)
  for (let i = 0; i < 10; i++) {
    const x = Math.round(rand() * 384)
    const w = Math.round(rand() * 23 + 3)
    const h = rand() * w * 0.8
    for (let j = -w; j <= w; j++) {
      const height = Math.floor((1 - Math.abs(j) / w) ** 0.5 * h * (0.85 + rand() * 0.2))
      p.rect(x + j, base - height, 1, height, shade)
      if (rand() < 0.15) p.rect(x + j, base - 2 - rand() * 2, 1, 1, '#ffbd96')
    }
  }
}

/** @brief 生成星空、月亮、云海与远处岛屿。 */
export function sky(p: Pixel) {
  const rand = random(928)
  const g = p.c.createLinearGradient(0, 0, 0, 163)
  const colors = ['#070e30', '#122558', '#204885', '#4576ac', '#9283bf', '#f39eb0', '#ffc49c']
  colors.forEach((col, i) => g.addColorStop([0, 0.28, 0.56, 0.74, 0.86, 0.95, 1][i], col))
  p.rect(0, 0, 384, 216, g)
  p.glow(254, 63, 103, '#0089ae', 0.36)
  p.glow(73, 70, 110, '#4c208f', 0.45)
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 384
    const y = 108 - x * 0.4 + (rand() + rand() + rand() - 1.5) * 42
    p.rect(x, y, rand() < 0.08 ? 2 : 1, 1, rand() < 0.5 ? '#82eaff15' : '#b5a3fb15')
  }
  for (let i = 0; i < 630; i++) {
    const x = rand() * 384,
      y = rand() * 145
    p.c.globalAlpha = (0.25 + rand() * 0.75) * (1 - y / 175)
    p.rect(x, y, 1, 1, rand() < 0.25 ? '#ffdcaa' : '#c6f8ff')
  }
  p.c.globalAlpha = 1
  for (const [x, y, r] of [
    [31, 24, 1],
    [120, 21, 2],
    [171, 33, 1],
    [268, 18, 1],
    [344, 67, 2],
    [240, 89, 1],
    [373, 84, 1],
    [64, 101, 2],
    [202, 76, 2],
  ]) {
    p.glow(x, y, 8, '#52cfed', 0.42)
    p.star(x, y, r, '#83dffb')
  }
  for (const [x, y, len] of [
    [151, 40, 46],
    [244, 78, 28],
    [44, 46, 20],
    [319, 23, 26],
  ]) {
    for (let i = 0; i < len; i++) {
      p.c.globalAlpha = (1 - i / len) ** 2
      p.rect(x + i, y - i * 0.53, 2, 1, '#8bebff')
    }
    p.c.globalAlpha = 1
    p.glow(x, y, 5, '#60f5ff', 0.4)
    p.star(x, y, 1, '#b3fdff')
  }
  const mx = 222,
    my = 36
  p.glow(mx, my, 34, '#70cefa', 0.24)
  p.glow(mx, my, 22, '#78e4fe', 0.32)
  for (let y = -14; y <= 14; y++)
    for (let x = -14; x <= 14; x++) {
      if (Math.hypot(x, y) < 14.5 && Math.hypot(x - 6, y + 5) > 13.8)
        p.rect(mx + x, my + y, 1, 1, Math.hypot(x, y) > 13.6 ? '#ffddb1' : '#fff6d5')
    }
  p.star(227, 31, 2, '#ffd996')
  const far = ['#ffc5b1', '#f4a2b4', '#cd89b2', '#987bb1']
  const mid = ['#faabb7', '#b383b0', '#746aa0', '#605e9a']
  const near = ['#9276ad', '#635e98', '#414d86', '#37467b']
  cloud(p, 209, 144, 68, far, 3)
  cloud(p, 322, 125, 87, far, 6)
  cloud(p, 132, 139, 56, far, 8)
  cloud(p, 10, 126, 88, mid, 17)
  cloud(p, 190, 151, 51, mid, 18)
  cloud(p, 358, 115, 85, mid, 4)
  cloud(p, 387, 118, 75, near, 9)
  cloud(p, 42, 142, 85, near, 10)
  for (let i = 0; i < 88; i++) {
    const x = rand() * 384,
      y = rand() * 57 + 99
    p.rect(x, y, rand() * 20 + 1, 1, y > 130 ? '#ffbba669' : '#ffaabb36')
  }
  p.rect(0, 161, 384, 55, '#706eaa')
  archipelago(p, 162, '#70609a', 71)
  archipelago(p, 166, '#444e88', 41)
  const sea = p.c.createLinearGradient(0, 163, 0, 212)
  sea.addColorStop(0, '#ac81ac')
  sea.addColorStop(0.24, '#576ca5')
  sea.addColorStop(1, '#122a5b')
  p.rect(0, 166, 384, 50, sea)
  for (let i = 0; i < 1200; i++) {
    const y = rand() * 49,
      x = rand() * 384
    const lit = Math.abs(x - 211) < rand() * (45 - y * 0.65)
    p.rect(x, y + 166, 1 + rand() * 10, 1, lit ? '#ffceabab' : rand() > 0.5 ? '#ffd5c542' : '#282c692e')
  }
  cloud(p, 12, 177, 84, ['#7f6e9b', '#425285', '#28386a', '#1c2e5b'], 14)
  cloud(p, 103, 201, 78, ['#6d6198', '#3f4b80', '#253368', '#182755'], 21)
  cloud(p, 167, 221, 92, ['#59588c', '#354978', '#1c2b55', '#112040'], 23)
}

/** @brief 叠加闪烁星点和偶尔掠过的流星。 */
export function twinkle(p: Pixel, t: number) {
  const rand = random(2142)
  for (let i = 0; i < 54; i++) {
    const x = rand() * 384,
      y = rand() * 105
    const power = Math.sin(i * 37 + t * (1 + rand()))
    p.c.globalAlpha = 0.48 + power * 0.47
    if (power > 0.88 && i % 5 === 0) p.star(x, y, 1, '#90dfff')
    else p.rect(x, y, 1, 1, '#ffecda')
  }
  const phase = (t % 8) * 0.85
  if (phase < 1) {
    for (let i = 0; i < 36; i++) {
      p.c.globalAlpha = Math.sin(phase * Math.PI) * (1 - i / 36) ** 2
      p.rect(282 - 102 * phase + i, 8 + 54 * phase - i * 0.53, 2, 1, '#bdfafe')
    }
  }
  p.c.globalAlpha = 1
}
