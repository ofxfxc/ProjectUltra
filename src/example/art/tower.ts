import { Pixel, random } from './pixel.ts'

const ink = '#111937',
  iron = '#243057',
  rust = '#94324a',
  vermilion = '#eb6046'
function windowPane(p: Pixel, x: number, y: number, w: number, h: number) {
  p.rect(x - 2, y - 2, w + 4, h + 4, ink)
  p.rect(x - 1, y - 1, w + 2, h + 2, '#a8554a')
  p.rect(x, y, w, h, '#ff963e')
  p.rect(x, y, w - 1, h - 1, '#ffdf77')
  p.rect(x, y + 1, w - 1, h * 0.5, '#fff9bd')
  p.rect(x - 2, y + h + 1, w + 4, 1, '#df8e62')
  if (w >= 5) p.rect(x + Math.floor(w / 2), y, 1, h, '#a0473f')
  p.rect(x, y + Math.floor(h / 2), w, 1, '#c86b44')
  p.glow(x + w / 2, y + h / 2, 9, '#ff882e', 0.35)
}

function cottage(p: Pixel, x: number, y: number) {
  p.rect(x + 27, y - 40, 7, 18, ink)
  p.rect(x + 28, y - 39, 4, 16, rust)
  p.rect(x + 26, y - 41, 9, 3, ink)
  p.rect(x + 26, y - 41, 8, 1, '#ef8061')
  p.rect(x, y - 20, 44, 20, ink)
  p.rect(x + 1, y - 19, 41, 19, '#49496b')
  for (let i = 0; i < 5; i++) p.rect(x, y - i * 4, 42, 1, iron)
  for (let i = 0; i < 16; i++) {
    p.rect(x - 2, y - 35 + i, 39 + Math.floor(i * 0.6), 2, ink)
    if (i < 14) {
      p.rect(x - 1, y - 35 + i, 36 + Math.floor(i * 0.6), 1, i % 4 === 0 ? '#77364d' : '#b24449')
      for (let j = 0; j < 5; j++)
        p.rect(x + 1 + j * 7 + Math.floor(i * 0.5), y - 35 + i, 2, 1, '#d15345')
    }
  }
  p.rect(x - 2, y - 35, 38, 1, '#ff8b54')
  p.rect(x, y - 19, 45, 2, ink)
  for (let i = 0; i < 14; i++) {
    p.rect(x + 11 - i, y - 31 + i, i * 2 + 1, 1, '#e49a6b')
    p.rect(x + 10 - i, y - 33 + i, 3, 3, ink)
    p.rect(x + 10 + i, y - 33 + i, 3, 3, ink)
    p.rect(x + 10 - i, y - 33 + i, 2, 1, '#ffc27b')
  }
  p.rect(x + 1, y - 20, 21, 20, '#c88262')
  p.rect(x + 2, y - 19, 18, 19, '#e8af78')
  p.rect(x + 7, y - 15, 9, 15, ink)
  p.rect(x + 8, y - 14, 6, 14, '#77354a')
  windowPane(p, x + 9, y - 24, 4, 4)
  windowPane(p, x + 10, y - 12, 3, 5)
  windowPane(p, x + 27, y - 13, 8, 7)
}

/**
 * @brief 绘制塔楼与附属小屋。
 * @param x 塔楼中心位置。
 * @param y 塔楼地基高度。
 */
export function tower(p: Pixel, x: number, y: number) {
  const rand = random(7812)
  cottage(p, x + 11, y)
  const red = ['#ff9a67', '#e95843', '#ba3947', '#812e50', '#4d2c52']
  const cream = ['#fff3c2', '#f4c68f', '#cf8f79', '#866383', '#47476d']
  for (let j = 0; j < 77; j++) {
    const w = 10 + Math.floor(j / 11)
    const yy = y - 77 + j
    const cols = (j > 15 && j < 31) || (j > 50 && j < 67) ? red : cream
    p.rect(x - w - 1, yy, 2 * w + 3, 1, ink)
    const seg = [-1, -0.84, -0.28, 0.27, 0.7, 1.01]
    for (let i = 0; i < 5; i++) {
      const left = Math.round(w * seg[i])
      p.rect(x + left, yy, Math.round(w * seg[i + 1]) - left, 1, cols[i])
    }
    if (rand() > 0.36)
      p.rect(
        x - w + 2 + rand() * (2 * w - 6),
        yy,
        1 + rand() * 3,
        1,
        rand() < 0.5 ? '#ffdc992b' : '#241d441c',
      )
  }
  p.rect(x - 18, y - 5, 36, 6, ink)
  p.rect(x - 18, y - 5, 36, 2, '#424365')
  for (const j of [39, 73]) windowPane(p, x - 5, y - j, 4, 7)
  p.rect(x - 5, y - 17, 11, 17, ink)
  p.rect(x - 4, y - 16, 8, 16, '#733048')
  p.rect(x - 3, y - 14, 6, 14, '#af5145')
  p.rect(x + 1, y - 8, 2, 2, '#ffda7f')
  // 承重托架、灯室与环形栏杆。
  for (let i = 0; i < 6; i++) p.rect(x - 15 + i, y - 79 + i, 31 - i * 2, 1, iron)
  p.rect(x - 17, y - 83, 35, 5, ink)
  p.rect(x - 17, y - 82, 34, 1, '#bd6155')
  p.rect(x - 16, y - 80, 30, 1, '#584064')
  p.rect(x - 10, y - 101, 21, 18, ink)
  p.rect(x - 9, y - 100, 19, 16, '#f07839')
  p.rect(x - 8, y - 99, 16, 14, '#ffb73d')
  p.rect(x - 6, y - 98, 12, 12, '#ffed81')
  p.rect(x - 3, y - 97, 7, 10, '#ffffcf')
  for (const i of [-9, -6, 6, 9]) p.rect(x + i, y - 100, 1, 17, '#642e36')
  p.rect(x - 11, y - 85, 23, 2, '#6e3743')
  for (let i = -16; i <= 16; i += 4) p.rect(x + i, y - 89, 1, 7, ink)
  p.rect(x - 16, y - 89, 33, 1, ink)
  p.rect(x - 16, y - 90, 33, 1, '#f49353')
  p.rect(x - 13, y - 102, 27, 3, ink)
  for (let j = 0; j < 10; j++) {
    const w = Math.round(12 * (j / 9) ** 0.75)
    p.rect(x - w - 1, y - 112 + j, 2 * w + 3, 1, ink)
    p.rect(x - w, y - 112 + j, 2 * w + 1, 1, rust)
    p.rect(x - w, y - 112 + j, w, 1, vermilion)
    p.rect(x - w, y - 112 + j, Math.floor(w * 0.3), 1, '#ffa359')
    p.rect(x + Math.round(w * 0.5), y - 112 + j, Math.ceil(w * 0.5), 1, '#562750')
  }
  p.rect(x - 1, y - 120, 2, 10, ink)
  p.rect(x - 2, y - 114, 4, 3, '#ffb950')
  for (let j = 0; j < 13; j++)
    p.rect(x - 2 - j, y - 120 + Math.sin(j * 0.5), 1, j < 10 ? 5 : 3, '#fe6541')
  p.rect(x - 10, y - 120, 5, 1, '#ffb348')
}

/** @brief 绘制灯塔的方向光和脉冲高光。 */
export function light(p: Pixel, x: number, y: number, time: number, power = 1) {
  const cy = y - 92
  const phase = Math.sin(time * 0.52)
  const c = p.c
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (const side of [-1, 1]) {
    const reach = 156
    const gradient = c.createLinearGradient(x, cy, x + side * reach, cy)
    gradient.addColorStop(0, '#ffb45598')
    gradient.addColorStop(0.32, '#ffb96647')
    gradient.addColorStop(1, '#ffc19700')
    c.globalAlpha = power * (0.67 + phase * 0.19)
    for (let i = 0; i < reach; i++) {
      const mid = cy + side * i * (phase * 0.09 + 0.06)
      const w = 3 + i * 0.13
      p.rect(x + side * i, mid - w, 1, 2 * w, gradient)
    }
  }
  c.globalAlpha = power
  p.glow(x, cy, 36, '#ff6733', 0.46)
  p.glow(x, cy, 19, '#ff9d36', 0.64)
  p.glow(x, cy, 10, '#fff665', 0.88)
  p.star(x, cy, 5, '#fffbd2')
  c.restore()
}
