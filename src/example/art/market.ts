/** @file 港湾夜市。所有细节在静态背景缓存中一次绘制。 */
import { Pixel, random } from '../../kit/art/pixel.ts'

const ink = '#100d2b',
  dusk = '#271743',
  wine = '#5c2859',
  gold = '#ffad49',
  ivory = '#fff3ac',
  cyan = '#67fff2'
type Rng = () => number

function diamond(p: Pixel, x: number, y: number, w: number, h: number, color: string) {
  for (let i = -h; i <= h; i++) {
    const dx = Math.floor((1 - Math.abs(i) / h) * w)
    p.rect(x - dx, y + i, 2 * dx + 1, 1, color)
  }
}

/** @brief 裂隙的切面与折线均按像素绘制，内部星屑比外环细。 */
function rift(p: Pixel, r: Rng) {
  const x = 216,
    y = 39
  p.glow(x, y, 74, '#1c6ceb', 0.76)
  for (const path of [
    [
      [210, 33],
      [181, 19],
      [167, 21],
      [150, 7],
      [130, 4],
    ],
    [
      [217, 35],
      [244, 27],
      [252, 15],
      [270, 11],
      [277, -1],
    ],
    [
      [209, 48],
      [196, 62],
      [183, 63],
      [169, 73],
    ],
    [
      [219, 46],
      [238, 61],
      [258, 60],
      [268, 69],
    ],
    [
      [248, 21],
      [263, 22],
      [270, 28],
    ],
    [
      [182, 19],
      [179, 6],
      [167, -3],
    ],
    [
      [235, 58],
      [241, 71],
      [237, 75],
    ],
  ]) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [u, v] = path[i]
      p.line(a, b + 1, u, v + 1, '#3785ed')
      p.line(a, b, u, v, i < 3 ? '#75fdff' : '#67b5f6')
    }
  }
  for (let i = 0; i < 40; i++) {
    const dx = r() * 100 - 50,
      dy = r() * 59 - 30
    if (Math.abs(dx) + Math.abs(dy) < 22) continue
    diamond(
      p,
      x + dx,
      y + dy,
      Math.ceil(r() * 1.4),
      Math.ceil(r() * 3),
      r() < 0.4 ? '#40daf0' : '#623acf',
    )
  }
  diamond(p, x, y, 22, 36, '#25baf7')
  diamond(p, x, y, 19, 34, '#81ffff')
  diamond(p, x, y, 17, 33, '#1787de')
  diamond(p, x, y, 15, 32, ink)
  diamond(p, x, y, 12, 29, '#241344')
  diamond(p, x, y, 9, 24, '#100929')
  for (let i = 0; i < 56; i++) {
    const dx = r() * 16 - 8,
      dy = r() * 39 - 19
    p.rect(x + dx, y + dy, 1, 1, '#624fa4')
  }
  for (let i = 0; i < 180; i++) {
    const a = (i * Math.PI) / 90
    if (i % 15 < 12) p.rect(x + Math.cos(a) * 25, y + Math.sin(a) * 25, 1, 1, '#72f5ff')
  }
  for (const side of [-1, 1]) {
    p.line(x + side * 19, y, x + side * 34, y, '#62e6ff')
    diamond(p, x + side * 26, y, 3, 5, cyan)
    diamond(p, x + side * 26, y, 1, 2, '#ffffff')
  }
  diamond(p, x, y, 5, 11, '#408aff')
  diamond(p, x, y, 3, 9, cyan)
  p.glow(x, y, 19, '#06eaff', 0.68)
  p.star(x, y, 3, '#fffbd1')
}

/** @brief 两层城廓暗影、远处舷灯、潮水和倒影。 */
function bay(p: Pixel, r: Rng) {
  const sky = p.c.createLinearGradient(0, 0, 0, 110)
  for (const [i, c] of ['#100830', '#271459', '#582ca1', '#b851b0', '#ff997a'].entries())
    sky.addColorStop(i / 4, c)
  p.rect(0, 0, 384, 110, sky)
  for (let i = 0; i < 470; i++) {
    const x = r() * 384,
      y = r() * 94
    if (i % 39 === 0) p.star(x, y, 1, '#ffc3c8')
    else p.rect(x, y, 1, 1, r() < 0.5 ? '#edd4ff94' : '#93a8ffd9')
  }
  for (let i = 0; i < 47; i++) {
    const x = r() * 405 - 15,
      y = 49 + r() * 49
    p.rect(x, y, 3 + r() * 31, 1 + r() * 2, '#ff97e029')
    p.rect(x + 5, y - 2, 2 + r() * 17, 1, '#ee9df01e')
  }
  rift(p, r)
  for (const [k, col] of ['#633275', '#35215e'].entries()) {
    for (let x = -5; x < 384; ) {
      const w = 4 + Math.floor(r() * 11)
      const h = (r() ** 2 * 28 + 5) * (Math.abs(x - 213) < 50 ? 0.48 : 1) * (k ? 0.68 : 1)
      const y = 105 - h + k * 3
      p.rect(x, y, w, h + 5, col)
      const peak = r() > 0.5
      if (peak) {
        for (let i = 0; i < w + 3; i++) p.rect(x - 1 + i / 2, y - i, w + 2 - i, 1, col)
        p.line(x + w / 2, y - 2, x + w / 2, y - w - 9, col)
      }
      for (let j = 0; j < 5; j++)
        p.rect(
          x + 1 + r() * (w - 3),
          y + 2 + r() * (h - 2),
          1,
          k ? 2 : 1,
          r() > 0.5 ? '#ffbc8b' : '#f97abd',
        )
      x += w - 1
    }
  }
  const sea = p.c.createLinearGradient(0, 107, 0, 135)
  sea.addColorStop(0, '#5b4899')
  sea.addColorStop(0.54, '#332571')
  sea.addColorStop(1, '#1a1647')
  p.rect(0, 107, 384, 30, sea)
  for (let i = 0; i < 570; i++) {
    const x = r() * 384,
      y = 107 + r() * 26
    const color =
      Math.abs(x - 215) < r() * (y - 79) ? '#82efff9e' : r() > 0.7 ? '#eb77a870' : '#1811388a'
    p.rect(x, y, 1 + r() * 9, 1, color)
  }
  for (const [x, y] of [
    [243, 119],
    [46, 116],
  ]) {
    p.line(x, y, x, y - 40, ink)
    p.line(x - 15, y - 3, x, y - 35, ink)
    p.line(x + 19, y - 2, x, y - 32, ink)
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 8; i++) {
        const dx = Math.floor(3 * Math.sin(i * 0.36))
        p.rect(x + 2, y - 32 + j * 9 + i, 5 + j * 3 + dx, 1, j % 2 ? '#503174' : '#34285f')
      }
      p.rect(x - 3, y - 33 + j * 9, 16 + j * 3, 1, ink)
    }
    for (let i = 0; i < 5; i++) p.rect(x - 17 + i * 2, y - 3 + i, 38 - i * 4, 1, ink)
    for (let i = -2; i <= 3; i++) p.rect(x + i * 4, y - 2, 2, 1, ivory)
    p.rect(x - 9, y - 40, 9, 3, '#dc4467')
    p.glow(x, y, 12, '#ee6b4f', 0.34)
  }
}

function lantern(p: Pixel, x: number, y: number, cool: boolean) {
  p.rect(x - 2, y - 5, 5, 12, ink)
  p.oval(x, y, 4, 5, cool ? '#146da6' : '#bf384f')
  p.oval(x, y, 3, 4, cool ? '#23dbfc' : '#ff802c')
  p.oval(x, y, 2, 3, cool ? '#b6ffff' : '#fff094')
  p.rect(x - 2, y - 5, 5, 1, gold)
  p.rect(x - 2, y + 5, 5, 1, gold)
  p.rect(x, y + 6, 1, 3, cool ? cyan : gold)
  p.glow(x, y, 16, cool ? '#11ddfd' : '#ff7737', 0.46)
}

/** @brief 等间距灯笼悬挂在弧形缆绳上。 */
function garland(p: Pixel, x: number, y: number, x2: number, y2: number, sag: number) {
  const width = x2 - x
  const height = (i: number) =>
    y + ((y2 - y) * i) / width + (sag * 4 * i * (width - i)) / (width * width)
  for (let i = 0; i < width; i++) p.rect(x + i, height(i), 1, 2, ink)
  for (let i = 8; i < width; i += 9) {
    const cy = height(i)
    if (i % 36 === 17) {
      p.rect(x + i, cy, 1, 6, ink)
      lantern(p, x + i, cy + 8, i % 72 === 17)
    } else {
      const color = i % 2 ? ivory : '#ff809e'
      p.rect(x + i - 1, cy + 2, 3, 2, color)
      p.rect(x + i, cy + 4, 1, 1, '#ffed94')
      p.glow(x + i, cy + 3, 6, '#ff677a', 0.48)
    }
  }
}

/** @brief 占星商铺的条纹帐篷、灯架、药剂与星章。 */
function stall(p: Pixel, r: Rng, x: number, y: number, bright: boolean) {
  const facade = bright ? '#92364d' : '#204074'
  const panel = bright ? '#64203f' : '#23204e'
  const paints = bright ? ['#e84c65', '#ffc550'] : ['#174686', '#43c3bd']
  const folds = bright ? ['#962653', '#dd7027'] : ['#172853', '#127384']
  p.rect(x - 35, y - 44, 71, 45, ink)
  p.rect(x - 31, y - 42, 63, 40, panel)
  for (const k of [-32, -12, 12, 30]) {
    p.rect(x + k, y - 43, 4, 43, ink)
    p.rect(x + k + 1, y - 43, 2, 41, '#803049')
    p.rect(x + k + 1, y - 41, 1, 38, '#e58d4a')
  }
  for (let j = 0; j < 2; j++) {
    const shelf = y - 14 - 11 * j
    p.rect(x - 30, shelf, 61, 4, ink)
    p.rect(x - 30, shelf, 61, 1, '#d77048')
    for (let i = -3; i <= 3; i++) {
      const bx = x + i * 8
      const col = [cyan, '#ff5e91', '#fcad46', '#b497fe'][Math.floor(r() * 4)]
      const h = 2 + Math.floor(r() * 2)
      p.rect(bx - 1, shelf - h * 2 - 2, 3, 5, '#ffe598')
      p.oval(bx, shelf - h - 1, 3, h, ink)
      p.oval(bx, shelf - h - 1, 2, h - 1, col)
      p.rect(bx - 1, shelf - h - 2, 1, 2, '#fffab5')
    }
  }
  p.rect(x - 39, y - 14, 79, 15, ink)
  p.rect(x - 38, y - 12, 76, 11, facade)
  for (let i = x - 35; i < x + 37; i += 6) p.rect(i, y - 12, 2, 11, panel)
  p.rect(x - 39, y - 14, 78, 2, gold)
  p.rect(x - 37, y - 4, 74, 2, '#351337')
  for (let i = 0; i < 23; i++) {
    const half = 4 + Math.round(Math.sqrt(i / 22) * 38)
    const h = y - 63 + i
    p.rect(x - half - 2, h, 2 * half + 5, 2, ink)
    for (let j = 0; j < 9; j++) {
      const left = Math.round(x + ((j - 4.5) * 2 * half) / 9)
      const right = Math.round(x + ((j - 3.5) * 2 * half) / 9)
      p.rect(left, h, right - left, 1, paints[j % 2])
      p.rect(left, h, Math.ceil(half * 0.037), 1, folds[j % 2])
    }
  }
  p.rect(x - 44, y - 41, 89, 2, ink)
  p.rect(x - 44, y - 40, 89, 1, ivory)
  for (let i = -4; i <= 4; i++) {
    const cx = x + i * 10
    p.oval(cx, y - 38, 5, 5, ink)
    p.oval(cx, y - 38, 4, 4, folds[Math.abs(i % 2)])
    p.rect(cx - 3, y - 35, 7, 1, gold)
    p.rect(cx, y - 37, 1, 1, ivory)
  }
  diamond(p, x, y - 62, 10, 12, ink)
  diamond(p, x, y - 62, 8, 10, gold)
  diamond(p, x, y - 62, 6, 8, panel)
  p.star(x, y - 62, 4, ivory)
  for (const side of [-1, 1]) {
    p.rect(x + side * 35, y - 37, 1, 10, ink)
    lantern(p, x + side * 35, y - 24, !bright)
  }
  p.glow(x, y - 37, 42, bright ? '#ff822a' : '#00bed8', 0.24)
}

/** @brief 钟门的穹顶、齿轮、表针和传送门。 */
function gate(p: Pixel) {
  const x = 354
  for (let i = 0; i < 46; i++) {
    const w = 3 + Math.round(25 * (i / 45) ** 1.7)
    p.rect(x - w, 10 + i, w * 2 + 1, 1, ink)
    p.rect(x - w + 1, 10 + i, w - 1, 1, i % 8 === 0 ? '#5d3675' : '#342051')
    p.rect(x - w + 1, 10 + i, 1, 1, i % 4 === 0 ? gold : '#d57460')
  }
  p.rect(x, 1, 1, 16, ink)
  diamond(p, x, 8, 3, 5, gold)
  p.star(x, 8, 1, ivory)
  p.rect(x - 24, 52, 49, 85, ink)
  for (const y of [52, 86]) {
    p.rect(x - 29, y, 60, 6, ink)
    p.rect(x - 29, y, 60, 1, gold)
    p.rect(x - 27, y + 2, 55, 2, wine)
  }
  for (const s of [-1, 1]) {
    const cx = x + s * 21
    p.rect(cx - 2, 57, 6, 81, '#433072')
    p.rect(cx - 2 * s, 58, 1, 79, '#bc5680')
    for (let j = 0; j < 6; j++) p.rect(cx - 3, 61 + j * 13, 7, 2, dusk)
    p.rect(cx - 5, 126, 11, 10, ink)
    p.rect(cx - 4, 128, 9, 2, '#974868')
    p.rect(cx - 3, 130, 7, 5, '#483367')
    p.rect(cx, 89, 1, 12, ink)
    lantern(p, cx, 106, true)
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    p.rect(x + Math.sin(a) * 19 - 2, 68 + Math.cos(a) * 19 - 2, 5, 5, gold)
  }
  for (const [r, c] of [
    [20, ink],
    [18, '#be5f51'],
    [17, gold],
    [16, ink],
    [14, '#29426e'],
    [13, '#15204a'],
  ] as const)
    p.oval(x, 68, r, r, c)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    p.line(
      x + Math.sin(a) * 11,
      68 + Math.cos(a) * 11,
      x + Math.sin(a) * 14,
      68 + Math.cos(a) * 14,
      i % 3 ? gold : ivory,
    )
  }
  p.line(x, 68, x - 5, 65, cyan)
  p.line(x, 68, x + 6, 61, cyan)
  p.star(x, 68, 1, ivory)
  p.glow(x, 68, 17, '#0ef4ff', 0.26)
  for (let i = 0; i < 4; i++) {
    const color = ['#874e7c', gold, ink, '#115393'][i]
    p.oval(x, 112, 16 - i, 16 - i, color)
    p.rect(x - 16 + i, 112, 33 - i * 2, 24, color)
  }
  p.rect(x - 11, 112, 23, 25, '#163375')
  p.oval(x, 112, 11, 11, '#163375')
  for (let i = -11; i <= 11; i += 3) {
    const y = 104 + Math.abs(i) * 0.74
    p.rect(x + i, y, 1, 137 - y, '#39aff6')
  }
  diamond(p, x, 119, 7, 14, ink)
  diamond(p, x, 119, 6, 12, cyan)
  diamond(p, x, 119, 4, 10, '#15387b')
  p.star(x, 119, 3, cyan)
  p.glow(x, 119, 24, '#11eaff', 0.46)
  for (let j = 0; j < 3; j++) {
    p.rect(x - 15 - j, 134 + j * 2, 31 + 2 * j, 2, ink)
    p.rect(x - 14 - j, 134 + j * 2, 29 + 2 * j, 1, cyan)
  }
}

/** @brief 木栈道的横梁、返光、系缆柱与近景锚链。 */
function dock(p: Pixel, r: Rng) {
  p.rect(0, 132, 384, 84, ink)
  for (let j = 0; j < 10; j++) {
    const y = 132 + j * 6
    for (let x = -(r() * 52); x < 384; ) {
      const w = 38 + Math.round(r() * 30)
      p.rect(x, y, w, 6, ['#322147', '#362958', '#3e2a57', '#2e2042'][Math.floor(r() * 4)])
      p.rect(x, y, w, 1, '#513768')
      p.rect(x, y, 1, 6, '#1e1537')
      p.rect(x + 2, y + 3, 1, 1, '#82608f')
      p.rect(x + w - 3, y + 3, 1, 1, '#17102b')
      for (let i = 0; i < 5; i++) {
        p.rect(
          x + 4 + r() * (w - 21),
          y + 1 + r() * 4,
          4 + r() * 12,
          1,
          r() < 0.5 ? '#281a4270' : '#78548947',
        )
      }
      x += w
    }
  }
  for (let i = 0; i < 480; i++) {
    const x = 384 * r(),
      y = 134 + r() * 52
    const warm = x > 63 && x < 166
    if (r() > 0.9 - (y - 130) * 0.014) continue
    const lit = Math.abs(220 - x) < 30 || x > 337 || x < 60
    if (lit || warm) p.rect(x, y, 1 + r() * 8, 1, warm ? '#ff944851' : '#00dffa40')
  }
  for (const x of [26, 114, 215, 354]) {
    p.glow(x, 132, 49, x === 114 ? '#ff741a' : '#047ce5', 0.38)
  }
  for (let x = 0; x < 384; x += 13) {
    p.rect(x, 192, 12, 4, '#503364')
    p.rect(x, 192, 12, 1, '#aa6582')
    p.rect(x, 196, 12, 2, dusk)
    p.rect(x, 199, 3, 17, dusk)
  }
  for (let i = 0; i < 9; i++) {
    const x = i * 48
    if (i < 8)
      for (let j = 0; j < 48; j++) {
        const y = 194 + (j * (48 - j)) / 52
        p.rect(x + j, y, 1, 3, ink)
        p.rect(x + j, y, 1, 1, '#9d5a74')
      }
    p.rect(x - 5, 193, 11, 23, ink)
    p.rect(x - 4, 194, 9, 22, '#311c3c')
    p.rect(x - 3, 194, 2, 22, '#583054')
    p.oval(x, 194, 5, 2, ink)
    p.oval(x, 193, 4, 2, '#8e5167')
    p.rect(x - 5, 198, 11, 3, '#be6d56')
    p.rect(x - 5, 199, 11, 1, wine)
    if (i % 2 === 1) lantern(p, x, 205, false)
  }
}

function crate(p: Pixel, x: number, y: number) {
  p.rect(x, y - 15, 17, 16, ink)
  p.rect(x + 1, y - 14, 15, 14, '#682c46')
  for (let j = 1; j < 16; j += 4) p.rect(x + j, y - 14, 1, 14, dusk)
  p.line(x + 1, y - 13, x + 14, y - 1, '#c46848')
  p.line(x + 2, y - 13, x + 15, y - 1, '#84454e')
  p.rect(x + 1, y - 14, 15, 2, '#e39051')
  p.rect(x + 1, y - 2, 15, 2, '#984349')
}

/**
 * @brief 绘制第二间房的夜市、贸易港与钟塔入口。行走带和摊主位置预留给角色层。
 * @param p 采用 384 × 216 网格的背景绘图器。
 */
export function market(p: Pixel): void {
  const r = random(17316)
  bay(p, r)
  for (let x = 160; x < 332; x += 24) {
    p.rect(x, 123, 3, 12, ink)
    p.rect(x, 123, 3, 1, gold)
    p.rect(x, 126, 24, 2, ink)
  }
  dock(p, r)
  garland(p, -25, 18, 116, 60, 17)
  garland(p, 116, 60, 276, 49, 23)
  garland(p, 276, 49, 354, 30, 16)
  p.rect(274, 46, 5, 89, ink)
  p.rect(275, 47, 1, 87, wine)
  p.rect(265, 69, 23, 3, ink)
  for (const x of [266, 286]) {
    p.rect(x, 69, 1, 13, ink)
    lantern(p, x, 86, x < 270)
  }
  diamond(p, 276, 48, 4, 7, gold)
  diamond(p, 276, 48, 2, 4, '#fff799')
  stall(p, r, 24, 135, false)
  stall(p, r, 116, 136, true)
  crate(p, 53, 137)
  crate(p, 72, 137)
  crate(p, 61, 122)
  crate(p, 154, 136)
  crate(p, 281, 134)
  gate(p)
}
