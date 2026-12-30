/** @file 夜间中继站的远景。云层、潮色、航灯与波光分别采样。 */
import { facet, random, type Pixel } from '../../kit/art/pixel.ts'
import { ink, navy, cream, gold, white, blue, red } from './pose.ts'

function lighthouse(p: Pixel, x: number, y: number) {
  const c = p.c
  c.save()
  c.translate(x, y)
  p.oval(0, 0, 19, 6, ink)
  p.oval(9, 1, 17, 4, navy)
  facet(p, ink, [-4, -36], [3, -36], [7, 0], [-8, 0])
  facet(p, blue, [-2, -34], [1, -34], [3, -3], [-6, -3])
  facet(p, '#807bb1', [-2, -34], [-1, -34], [-3, -4], [-6, -4])
  for (let i = 0; i < 3; i++) p.rect(-5 + i, -13 - i * 8, 10 - i * 2, 3, navy)
  p.rect(-6, -36, 12, 2, ink)
  p.rect(-4, -42, 8, 7, ink)
  p.rect(-3, -40, 6, 4, gold)
  p.rect(-2, -40, 4, 3, cream)
  facet(p, ink, [-6, -41], [0, -46], [6, -41])
  p.rect(-1, -47, 2, 3, ink)
  p.star(0, -47, 2, red)
  p.star(0, -39, 3, white)
  p.glow(0, -39, 24, '#ff9042', 0.6)
  c.restore()
}

/** @brief 静态天际线在两种潮色下各画一次。 */
export function inlet(p: Pixel, day: boolean) {
  const rng = random(917)
  const g = p.c.createLinearGradient(0, 0, 0, 106)
  g.addColorStop(0, day ? '#614477' : '#070628')
  g.addColorStop(0.5, day ? '#e57782' : '#22296c')
  g.addColorStop(0.87, day ? '#feaf7a' : '#226a9f')
  g.addColorStop(1, day ? '#ffde9a' : '#59b0c0')
  p.rect(0, 0, 384, 106, g)
  for (let i = 0; i < 152; i++) {
    const x = rng() * 384,
      y = rng() * 69
    if (i % 14 === 0) p.star(x, y, 1, day ? '#ffe9cb' : '#7288cb')
    else p.rect(x, y, 1, 1, day ? '#ffc898' : '#6372a3')
  }
  const x = day ? 98 : 112,
    y = day ? 80 : 57
  p.glow(x, y, 74, day ? '#ffa348' : '#62adff', 0.6)
  p.oval(x, y, 17, 17, day ? cream : '#dbfcfc')
  if (!day) {
    p.oval(x + 6, y - 5, 15, 15, '#4b6eae')
    p.oval(x + 7, y - 5, 14, 14, '#345597')
  }
  for (let i = 0; i < 12; i++) {
    const x = rng() * 436 - 36,
      y = 22 + rng() * 67
    const color = day ? '#b35976' : '#222d68'
    for (let n = 0; n < 6; n++) {
      const h = Math.ceil(rng() * 6),
        u = x + n * 8
      p.oval(u, y - (n % 3), 5 + h * 2, h, day ? '#f9988d' : '#4063a0')
      p.oval(u, y - 2 - (n % 3), 5 + h * 2, h, color)
      p.rect(u - 7, y + 7, 8 + rng() * 13, 1, day ? '#ffc29b' : '#5489ba')
    }
  }
  // 两岸烟囱与远船。一条断开的小船轮廓在钟塔左侧。
  for (let n = 0; n < 3; n++)
    for (let x = 0; x < 384; ) {
      const y = 102 + 2 * n
      const gap = x > 83 && x < 178
      const h = gap ? 1 : Math.round(3 + rng() * (12 + Math.abs(x - 147) * 0.032))
      const w = 3 + Math.floor(rng() * 14)
      const color = day ? ['#cc757e', '#86436b', '#462655'][n] : ['#2c4e8c', '#1e3268', '#101d4a'][n]
      p.rect(x, y - h, w, h + 4, color)
      if (!gap) {
        if (x % 3 === 0) {
          p.rect(x + 1, y - h - 8, 3, 8, color)
          p.rect(x + 1, y - h - 9, 3, 1, '#fc9395')
        }
        for (let j = 1; j < w - 1; j += 3)
          if (rng() < 0.33) p.rect(x + j, y - h + 2, 2, 1, rng() > 0.48 ? gold : '#feb1a7')
      }
      x += w + Math.round(rng() * 2)
    }
  facet(p, navy, [116, 100], [136, 101], [157, 98], [149, 106], [121, 107])
  p.rect(123, 95, 14, 6, navy)
  p.rect(125, 93, 6, 2, '#34255b')
  p.rect(142, 85, 1, 16, navy)
  p.line(142, 85, 154, 99, navy)
  p.line(129, 95, 142, 86, navy)
  for (let i = 0; i < 4; i++) p.rect(124 + 3 * i, 96, 2, 1, i === 1 ? blue : gold)
  p.star(142, 85, 1, gold)
  lighthouse(p, 63, 106)
  const water = p.c.createLinearGradient(0, 106, 0, 140)
  water.addColorStop(0, day ? '#874677' : '#1d4c8a')
  water.addColorStop(0.3, day ? '#513568' : '#173572')
  water.addColorStop(1, day ? '#251e48' : '#111638')
  p.rect(0, 106, 384, 45, water)
  for (let i = 0; i < 390; i++) {
    const x = rng() * 384,
      y = 106 + rng() * 32
    p.rect(x, y, 1 + Math.round(11 * rng()), 1, day ? '#3b215570' : '#0c164369')
  }
  for (const [x, tint] of [
    [63, '#ffe282'],
    [130, '#ff926b'],
    [289, '#d35297'],
    [346, '#ffbd62'],
  ] as const)
    for (let i = 0; i < 37; i++)
      p.rect(x - 5 + rng() * 7, 106 + rng() * 23, 2 + rng() * 5, 1, tint + '78')
}

/** @brief 活动波光、灯塔扫光与细雨。无随机帧噪点，多次绘制同一时刻不改变世界。 */
export function tide(p: Pixel, time: number, day: boolean) {
  const beam = 0.5 + 0.5 * Math.sin(time * 0.86)
  if (!day) {
    facet(
      p,
      '#ffdf8050',
      [65, 66],
      [65, 69],
      [121 + 78 * beam, 65 + 18 * beam],
      [121 + 78 * beam, 48 + 14 * beam],
    )
    p.star(63, 67, Math.round(3 + beam), cream)
  }
  for (let i = 0; i < 148; i++) {
    const y = 107 + ((i * 19) % 32)
    const x = (i * 139 + 6 * time + Math.floor(3 * Math.sin(i + 3 * time))) % 384
    const k = i % 4
    const color =
      Math.abs(x - 104) < 12 + k * 3 ? (day ? '#ffde9b' : '#89e1ff') : day ? '#de7f8d' : '#3573aa'
    p.rect(x, y, 2 + k * 2, 1, color)
  }
  if (day) return
  for (let i = 0; i < 122; i++) {
    const x = (i * 139 + 408 - ((time * 48) % 408)) % 408,
      y = (i * 191 + time * (87 + (i % 56))) % 142
    p.line(x, y, x - 1, y + 4, i % 8 === 0 ? '#8fcffc99' : '#8fcffc55')
  }
}
