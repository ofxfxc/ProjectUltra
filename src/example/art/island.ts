/** @file 灯塔庭院的静态地形和前景装饰。 */
import { Pixel, random } from './pixel.ts'

type Rng = () => number
const ink = '#101935'
const grass = ['#123b49', '#135354', '#156664', '#208375', '#38a683', '#6bd69b']
const leaves = ['#0c1d3b', '#112d49', '#10505a', '#167265', '#24a37a', '#64d291']

/** @brief 用色块和参差的叶缘绘制一簇树叶。 */
function crown(p: Pixel, r: Rng, x: number, y: number, w: number, h: number) {
  p.oval(x, y, w, h, leaves[0])
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    p.oval(
      x + Math.cos(a) * w * 0.8,
      y + Math.sin(a) * h * 0.8,
      Math.ceil(w * 0.32),
      Math.ceil(h * 0.34),
      leaves[0],
    )
  }
  for (let i = 1; i <= 4; i++) {
    const cy = y - h * (0.25 * i - 0.07)
    const size = Math.ceil(w * (1.08 - 0.13 * i))
    const depth = Math.ceil((h + 1) * (0.76 - 0.14 * i))
    if (i < 3) p.oval(x, cy, size, depth, leaves[i])
    for (let j = 0; j < size + 6; j++) {
      const u = r() * 2 - 1
      const dx = x + u * size
      const dy = cy + (r() - 0.5) * depth * 1.8 + u * u * depth * 0.55
      p.oval(dx, dy, 1 + Math.round(r() * size * 0.23), Math.ceil(r() * depth * 0.5), leaves[i])
      if (r() > 0.58) p.rect(dx + 1, dy - 1, 2, 1, leaves[i + 1])
    }
  }
}

/** @brief 枝干分叉并按远近覆盖树冠。 */
function tree(p: Pixel, r: Rng, x: number, y: number, dir: number) {
  p.oval(x, y + 1, 20, 4, '#1016328c')
  for (let i = 0; i < 42; i++) {
    const w = Math.floor(6 - i * 0.09 + Math.max(0, 5 - i))
    const a = x - dir * Math.round(Math.sin(i * 0.12) * 2)
    p.rect(a - w, y - i, w * 2 + 1, 1, ink)
    p.rect(a - w + 2, y - i, w, 1, '#252044')
    p.rect(a + w - 2, y - i, 2, 1, i % 9 < 4 ? '#744163' : '#533256')
  }
  for (const [dx, dy] of [
    [24, 24],
    [-16, 28],
    [14, 39],
  ]) {
    for (let j = 0; j < 6; j++) {
      p.line(x, y - 10 - j, x + dir * dx, y - dy - j, j === 5 ? '#744163' : ink)
    }
  }
  for (const [dx, dy, w, h] of [
    [-13, 31, 16, 10],
    [21, 29, 14, 10],
    [11, 39, 20, 11],
    [-10, 45, 19, 12],
    [27, 37, 11, 7],
    [6, 52, 17, 10],
    [-7, 53, 11, 8],
  ]) {
    const rise = dir < 0 ? Math.round(dy * 0.17) : 0
    crown(p, r, x + dx * dir, y - dy - rise, w, h)
    for (let i = 0; i < 13; i++) {
      const cx = x + dx * dir + (r() - 0.5) * w * 1.6
      const cy = y - dy - rise - h * r()
      p.rect(cx, cy, 2, 1, leaves[i % 3 === 0 ? 3 : 2])
      p.rect(cx + 2, cy - 1, 1, 1, leaves[i % 3 === 0 ? 4 : 3])
    }
  }
  if (dir < 0) crown(p, r, x + 14 * dir, y - 27, 10, 7)
  crown(p, r, x + dir * 6, y - 2, 9, 5)
}

/** @brief 生成山崖的纵向层理、岩缝和垂蔓。 */
function crag(p: Pixel, r: Rng) {
  p.rect(9, 193, 366, 25, '#0a1431')
  for (let x = 6; x < 375; ) {
    const width = 7 + Math.floor(r() * 17)
    const tip = 198 + Math.round(r() * 10)
    for (let y = 193; y < 217; y++) {
      const cut = Math.max(0, Math.floor((y - tip) * 0.43))
      if (cut * 2 >= width) continue
      p.rect(x + cut, y, width - 2 * cut, 1, '#151f40')
      p.rect(x + cut, y, Math.ceil((width - 2 * cut) * 0.46), 1, '#203055')
      if (y > tip - 6 && y < tip + 5) p.rect(x + cut, y, 1, 1, '#374467')
    }
    x += width + Math.round(r() * 2)
  }
  for (let i = 0; i < 80; i++) {
    const x = 11 + r() * 361,
      height = 4 + r() * 15
    p.rect(x, 194, 1, height, leaves[1])
    for (let j = 0; j < height; j += 2) {
      p.rect(x - r() * 2, 194 + j, 1 + r() * 3, 1 + r(), leaves[j > 7 ? 2 : 3])
    }
  }
  for (let i = 0; i < 74; i++) {
    const x = r() * 370 + 6
    const y = 193 + Math.floor(r() * 3)
    p.oval(x, y + 2, 7, 3, leaves[0])
    p.oval(x, y + 1, 7, 2, leaves[2])
    p.oval(x, y, 6, 1, leaves[3])
  }
}

/** @brief 用大小不一的青石铺设曲折的步道。 */
function stone(p: Pixel, r: Rng, x: number, y: number, w: number, h: number) {
  const edge = 1 + Math.floor(r() * 2)
  p.rect(x, y + 1, w, h - 1, '#1a384e')
  p.rect(x + edge, y - 1, w - edge * 2, h + 2, '#1a384e')
  const tint = ['#405875', '#495d7e', '#43637a', '#526985', '#496882'][Math.floor(r() * 5)]
  p.rect(x, y + 1, w, h - 2, tint)
  p.rect(x + edge, y, w - edge * 2, h, tint)
  p.rect(x + edge, y, w - edge * 2 - r() * 3, 1, '#71919d')
  p.rect(x + 1, y + 1, 1, 1, '#89adaf')
  p.rect(x + w * 0.5, y + h - 1, w * 0.25, 1, '#344d6b')
  p.rect(x + 2 + r() * (w - 5), y + 2, 2, 1, '#a9e1fe2e')
}

function trail(p: Pixel, r: Rng) {
  for (let j = 0; j < 6; j++) {
    const y = 132 + j * 5
    const x = 274 - j * 1.5
    stone(p, r, x - 10, y, 9, 4)
    stone(p, r, x, y, 10, 4)
    if (j % 2 === 0) stone(p, r, x - 16, y, 5, 4)
  }
  for (let j = 0; j < 4; j++) stone(p, r, 291 - j * 4, 132 + j * 5, 10, 4)
  for (let row = -1; row <= 1; row++) {
    for (let x = 22 + r() * 8; x < 356; ) {
      const w = Math.floor(8 + r() * 10)
      const y = 161 + 3 * Math.sin(x * 0.036) + row * 6
      if (row === 0 || r() > 0.17) stone(p, r, x, y, w, 5)
      if (row !== 0 && r() > 0.62) stone(p, r, x + r() * 6, y + 6 * row, 6, 3)
      x += w + 1
    }
  }
}

/** @brief 绘制木栏和引路灯。 */
function fence(p: Pixel, start: number, count: number) {
  const end = start + count * 19
  p.rect(start, 135, end - start, 2, '#0e233c70')
  for (const y of [126, 131]) {
    p.rect(start, y, end - start, 3, ink)
    p.rect(start, y, end - start, 1, '#9a6370')
    p.rect(start, y + 1, end - start, 1, '#573c59')
  }
  for (let x = start; x <= end; x += 19) {
    p.rect(x - 2, 123, 5, 13, ink)
    p.rect(x - 1, 124, 2, 11, '#67435e')
    p.rect(x + 1, 124, 1, 10, '#3a2c4b')
    p.rect(x - 2, 123, 5, 1, '#d58474')
    if (x !== end && x !== start) continue
    p.rect(x - 2, 117, 5, 6, ink)
    p.rect(x - 1, 116, 3, 1, '#b8695e')
    p.rect(x - 1, 118, 3, 4, '#ff9342')
    p.rect(x - 1, 118, 2, 3, '#fff1ac')
    p.glow(x, 120, 14, '#ff6823', 0.53)
  }
}

/** @brief 交错的扇形叶片形成近景的轮廓。 */
function frond(p: Pixel, r: Rng, x: number, y: number, scale: number) {
  for (let i = -3; i <= 3; i++) {
    const height = Math.round(scale * (1 + r() * 0.4 - 0.22 * Math.abs(i)))
    const span = Math.round(i * scale * 0.33)
    for (let j = 0; j < height; j++) {
      const t = j / height
      const x1 = x + span * t * t
      const w = Math.ceil(Math.sin(t * Math.PI) * scale * 0.22)
      p.rect(x1 - w, y - j, w + 1, 1, leaves[1])
      p.rect(x1, y - j, w, 1, leaves[t > 0.65 ? 4 : 3])
      if (j === height - 1) p.rect(x1, y - j, 1, 1, leaves[5])
    }
  }
}

function flowers(p: Pixel, r: Rng, x: number, y: number, color: string) {
  for (let i = 0; i < 8; i++) {
    const cx = x + r() * 20 - 10,
      cy = y + r() * 5 - 2
    const h = Math.floor(r() * 4) + 2
    p.rect(cx, cy - h, 1, h, grass[2])
    p.line(cx, cy, cx + 2, cy - 2, grass[4])
    p.rect(cx - 1, cy - h, 3, 1, color)
    p.rect(cx, cy - h - 1, 1, 2, color)
    p.rect(cx, cy - h, 1, 1, '#ffeda7')
  }
}

/**
 * @brief 绘制可步行的海岛庭院，静态图层置于灯塔前、角色后。
 * @param p 使用 384 × 216 网格的像素绘图器。
 */
export function island(p: Pixel): void {
  const r = random(803)
  crag(p, r)
  for (let y = 131; y < 194; y++) {
    const margin = 6 + Math.floor(10 * Math.pow((y - 165) / 36, 4))
    p.rect(margin, y, 384 - 2 * margin, 1, grass[1])
  }
  for (let i = 0; i < 400; i++) {
    const x = 15 + r() * 354,
      y = 134 + r() * 57
    p.oval(x, y, Math.floor(3 + r() * 13), Math.floor(1 + r() * 3), grass[Math.floor(r() * 4)])
  }
  for (let i = 0; i < 1200; i++) {
    const x = 10 + r() * 364,
      y = 132 + r() * 62
    const hue = r() > 0.6 ? grass[3] : grass[1]
    p.rect(x, y, 1 + r() * 5, 1, hue)
    if (r() < 0.2) {
      p.rect(x, y - 2, 1, 3, grass[3])
      p.line(x, y, x + 2, y - 2, r() > 0.5 ? grass[4] : grass[3])
    }
  }
  for (let x = 30; x < 254; x += 2) {
    const height = Math.floor(r() * 3)
    p.rect(x, 131 - height, 2, height + 2, grass[3])
    if (r() > 0.44) p.rect(x, 131 - height, 1 + r() * 2, 1, grass[5])
  }
  trail(p, r)
  for (const x of [0, 384]) {
    const shade = p.c.createRadialGradient(x, 148, 10, x, 148, 65)
    shade.addColorStop(0, '#0a113f9c')
    shade.addColorStop(1, '#0a113f00')
    p.rect(x - 65, 131, 130, 63, shade)
  }
  for (const x of [129, 203, 241, 294]) p.glow(x, 134, 17, '#ff8251', 0.15)
  fence(p, 34, 5)
  fence(p, 203, 2)
  fence(p, 343, 1)
  for (const [x, y, w, h] of [
    [23, 133, 12, 6],
    [83, 136, 9, 5],
    [232, 137, 10, 4],
    [338, 136, 8, 5],
    [9, 164, 8, 6],
    [373, 172, 8, 6],
  ])
    crown(p, r, x, y, w, h)
  tree(p, r, 11, 146, 1)
  tree(p, r, 372, 146, -1)
  for (const [i, x] of [34, 74, 113, 152, 214, 247, 302, 348, 23, 87, 177, 266, 355].entries()) {
    flowers(
      p,
      r,
      x,
      i < 8 ? 139 + r() * 9 : 181 + r() * 8,
      ['#fa718a', '#6ccbeb', '#ffab55', '#b38cff'][i % 4],
    )
  }
  for (const x of [7, 21, 58, 115, 199, 281, 341, 374]) {
    crown(p, r, x, 197, Math.round(8 + r() * 7), Math.round(4 + r() * 3))
  }
  for (const [x, y, h] of [
    [4, 195, 16],
    [16, 193, 9],
    [41, 195, 8],
    [112, 197, 9],
    [186, 197, 8],
    [262, 197, 6],
    [321, 197, 8],
    [360, 193, 9],
    [376, 198, 16],
    [94, 138, 6],
    [207, 138, 6],
    [346, 141, 7],
  ])
    frond(p, r, x, y, h)
  for (const x of [32, 97, 153, 234, 314, 369]) flowers(p, r, x, 194, '#65d9d4')
}
