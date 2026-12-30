/** @file 月池石材、木栈与地灯。在 12 × 12 的像素网格上绘制，颜色明度低于角色与交互标记。 */
import { type Pixel, random } from '../art/pixel.ts'

/** @brief 错缝石板。每格的切口和含铁纹由种子决定，不随时钟抖动。 */
export function stone(p: Pixel, seed: number, pale = false) {
  const r = random(9231 + seed * 54267)
  const c = pale
    ? ['#24395e', '#365575', '#476788', '#547997', '#7094a7', '#96b3bc']
    : ['#101f3a', '#1b3351', '#244260', '#294b67', '#396380', '#558693']
  p.rect(0, 0, 12, 12, c[2])
  let y = 0
  while (y < 12) {
    const w = y === 0 ? (seed % 2 ? 5 : 7) : 12 - y
    p.rect(0, y, 12, 1, c[0])
    p.rect(0, y + w - 1, 12, 1, c[1])
    p.rect(0, y + 1, 12, 1, c[3])
    p.rect(0, y + 1, 2 + 7 * r(), 1, c[4])
    const joint = Math.floor(2 + r() * 9)
    p.rect(joint, y, 1, w, c[0])
    p.rect(joint - 1, y + 1, 1, w - 2, c[1])
    p.rect(joint + 1, y + 1, 1, w - 2, c[3])
    p.rect(joint + 1, y + 1, 1, 1, c[5])
    p.rect(joint - 2, y + w - 1, 2, 1, c[0])
    p.rect(2 + r() * 7, y + 2, 2, 1, r() > 0.55 ? c[1] : c[3])
    p.rect(r() * 9, y + 3, 3, 1, c[3])
    y += w
  }
}

/** @brief 木栈的横梁与铜包角，最外侧才打入铆钉。 */
export function timber(p: Pixel, seed: number, edges: number) {
  const r = random(764 + seed * 7819)
  p.rect(0, 0, 12, 12, '#291f36')
  for (let y = 0; y < 12; y += 4) {
    p.rect(0, y, 12, 3, r() > 0.3 ? '#814748' : '#74414b')
    p.rect(0, y, 12, 1, '#a26150')
    p.rect(r() * 6, y, 4, 1, '#c6845b')
    p.rect(r() * 5, y + 2, 6, 1, '#583348')
    p.rect(r() * 7, y + 1, 3, 1, '#995350')
  }
  for (const x of [0, 10]) {
    if (!(edges & (x === 0 ? 8 : 2))) continue
    p.rect(x, 0, 2, 12, '#3e2c42')
    p.rect(x, 0, 1, 12, '#a56e52')
    for (const y of [1, 9]) {
      p.rect(x, y, 2, 2, '#292439')
      p.rect(x, y, 1, 1, '#ffd58a')
    }
  }
}

export function inlay(p: Pixel, brass: boolean, seal: boolean) {
  const [line, rim, a, b, c] = brass
    ? ['#382632', '#744555', '#a06a52', '#dca363', '#ffe49e']
    : ['#1b2145', '#333b6f', '#455487', '#687fc0', '#9dd9e2']
  p.rect(0, 0, 12, 12, line)
  p.rect(1, 1, 10, 10, rim)
  p.rect(1, 1, 10, 1, b)
  p.rect(1, 2, 1, 8, a)
  p.rect(2, 2, 8, 8, brass ? '#473344' : '#282d56')
  p.line(2, 6, 6, 2, a)
  p.line(3, 6, 7, 2, rim)
  p.line(5, 9, 9, 5, rim)
  if (seal) {
    p.line(5, 1, 9, 5, b)
    p.line(6, 1, 2, 5, b)
    p.line(5, 10, 9, 6, a)
    p.line(6, 10, 2, 6, a)
    p.rect(5, 4, 2, 4, c)
    p.rect(4, 5, 4, 2, b)
    p.rect(5, 5, 2, 2, '#ffeed1')
  } else for (const x of [1, 10]) for (const y of [1, 10]) p.rect(x, y, 1, 1, c)
}

/** @brief 只表示画面上的两种姿态。发信、触发或持续发光由地面数据独立指定。 */
export function medallion(p: Pixel, on: boolean, frame: number) {
  p.rect(0, 0, 12, 12, '#223454')
  const rim = on ? '#ffd67c' : '#8aa3b3'
  p.rect(2, 0, 8, 12, '#0c1d35')
  p.rect(0, 2, 12, 8, '#0c1d35')
  p.rect(2, 1, 8, 10, rim)
  p.rect(1, 2, 10, 8, rim)
  p.rect(2, 2, 8, 8, '#283355')
  p.rect(3, 3, 6, 6, on ? '#924448' : '#1b2240')
  p.line(5, 2, 2, 5, rim)
  p.line(6, 2, 9, 5, rim)
  p.line(2, 6, 5, 9, rim)
  p.line(6, 9, 9, 6, rim)
  p.rect(5, 3, 2, 6, on ? '#ffb35d' : '#657f9d')
  p.rect(3, 5, 6, 2, on ? '#ffb35d' : '#657f9d')
  p.rect(5, 5, 2, 2, on ? '#ffffc9' : '#a8bbc8')
  if (on) {
    p.glow(5, 5, 7, '#ffad43', 0.4 + 0.18 * Math.sin((frame * Math.PI) / 4))
    if (frame === 3 || frame === 4) p.rect(5, 4, 2, 4, '#fff6bc')
  }
}
