/** @file 岬角远景。天空、灯火和海水独立横移，镜头转向时保留远近层次。 */
import { facet, layer, Pixel, random } from '../../kit/art/pixel.ts'
import type { Ink } from '../../player/paint.ts'
import type { CameraPose } from '../../engine/index.ts'

const sunX = 91,
  sunY = 53,
  surf = 98
let sky: HTMLCanvasElement | undefined,
  cliffs: HTMLCanvasElement | undefined,
  water: HTMLCanvasElement | undefined

/** @brief 带状云。先画云底、再画侧光与晚霞，轮廓用确定的弧度取样。 */
function bank(p: Pixel, x: number, y: number, w: number, h: number, colors: string[], seed: number) {
  const rnd = random(seed)
  const arches = Array.from({ length: 8 }, () => ({
    x: rnd(),
    r: 0.09 + rnd() * 0.19,
    h: 0.46 + rnd() * 0.64,
  }))
  for (let i = 0; i < w; i++) {
    const u = i / w
    let thick = 0
    for (const a of arches) {
      const q = (u - a.x) / a.r
      if (Math.abs(q) < 1) thick = Math.max(thick, Math.sqrt(1 - q * q) * a.h)
    }
    const z = Math.round(h * thick * Math.sin(Math.PI * u) ** 0.45)
    if (z < 1) continue
    p.rect(x + i, y - z, 1, z, colors[0])
    p.rect(x + i, y - Math.ceil(z * 0.48), 1, Math.ceil(z * 0.48), colors[1])
    p.rect(x + i, y - 1, 1, 1, colors[2])
    if (z > 4 && i % 8 > 2) p.rect(x + i, y - z, 1, 1, colors[3])
  }
  for (let i = 0; i < 10; i++)
    p.rect(x - 3 + rnd() * w, y + 1 + Math.floor(rnd() * 5), 2 + rnd() * w * 0.25, 1, colors[i % 3])
}

function gradient(p: Pixel, y: number, h: number, stops: [number, string][]) {
  const g = p.c.createLinearGradient(0, y, 0, y + h)
  for (const [pos, color] of stops) g.addColorStop(pos, color)
  p.rect(0, y, 448, h, g)
}

function sunset(p: Pixel) {
  const rnd = random(169)
  gradient(p, 0, 108, [
    [0, '#110f3e'],
    [0.28, '#33206f'],
    [0.55, '#83397f'],
    [0.74, '#e3608b'],
    [0.9, '#ffac91'],
    [1, '#ffb78c'],
  ])
  for (let i = 0; i < 226; i++) {
    const x = rnd() * 440,
      y = rnd() * 70
    if (i % 17 === 0) p.star(x, y, i % 3 === 0 ? 2 : 1, '#ffe3ca')
    else p.rect(x, y, 1, 1, ['#9986ec', '#f0c0dc', '#885ac1'][i % 3])
  }
  // 两道断开的流星轨迹。
  for (const [x, y] of [
    [175, 32],
    [282, 25],
    [254, 13],
  ]) {
    for (let i = 0; i < 22; i++)
      p.rect(x + i, y - i * 0.53, 1, 1, i < 3 ? '#ffeac0' : i < 9 ? '#f789a2' : '#9353b4')
    p.star(x, y, 1, '#ffe3bb')
  }
  p.glow(sunX, sunY, 79, '#ff7957', 0.5)
  p.glow(sunX, sunY, 44, '#ff763b', 0.52)
  // 厚薄不一的边光和月海。
  const disc = 28
  for (let j = -disc; j <= disc; j++) {
    const dx = Math.floor(Math.sqrt((disc + 0.22) ** 2 - j * j))
    const color =
      j < -11 ? '#fff6b6' : j < 1 ? '#ffdfa3' : j < 11 ? '#ffb483' : j < 19 ? '#ff907e' : '#fb757f'
    p.rect(sunX - dx, sunY + j, dx * 2 + 1, 1, color)
    if (j < 8) p.rect(sunX - dx, sunY + j, 1, 1, '#fffdd9')
    if (j > 3 && j % 5 === 0) p.rect(sunX - dx - 3, sunY + j, 2 * dx + 6, 1, '#e7758a')
  }
  for (let i = 0; i < 22; i++) {
    const x = rnd() * 45 - 22,
      y = rnd() * 23 - 14
    if (x * x + y * y < 526) p.rect(sunX + x, sunY + y, 1 + rnd() * 3, 1, '#ffb88180')
  }
  const dark = ['#432068', '#812d73', '#ed729a', '#72338b'],
    light = ['#b5437c', '#de577e', '#ffad8d', '#df6083']
  bank(p, -42, 46, 111, 21, dark, 657)
  bank(p, 126, 56, 141, 23, dark, 161)
  bank(p, 258, 36, 196, 32, dark, 366)
  bank(p, 37, 69, 58, 5, light, 981)
  bank(p, 90, 74, 80, 6, light, 82)
  bank(p, 180, 66, 142, 9, light, 423)
  bank(p, 311, 74, 105, 12, light, 95)
  for (let i = 0; i < 37; i++)
    p.rect(rnd() * 420, 76 + rnd() * 21, 3 + rnd() * 23, 1, i % 3 ? '#ffac8e' : '#ff8398')
}

/** @brief 海面下弦线，暖色落日与冷色灯影共用同一份静态纹理。 */
function sea(p: Pixel) {
  const rnd = random(251)
  gradient(p, surf, 126, [
    [0, '#9e4c9b'],
    [0.17, '#4b4391'],
    [0.41, '#214276'],
    [0.75, '#193055'],
    [1, '#0d1331'],
  ])
  for (let i = 0; i < 1810; i++) {
    const y = Math.pow(rnd(), 1.5) * 125,
      x = rnd() * 440
    const band =
      y < 19
        ? ['#cc6096', '#ff9b97', '#623984']
        : y < 43
          ? ['#7162b0', '#38387e', '#5378af']
          : ['#23477a', '#376793', '#171f54']
    p.rect(x, y + surf, (1 + y * 0.03) * (1 + rnd() * 6), 1, band[i % 3])
  }
  for (let i = 0; i < 248; i++) {
    const y = rnd() ** 2 * 88
    const x = (rnd() - 0.5) * (24 + y * 0.72) + (rnd() - 0.5) * 30
    const w = 1 + rnd() * 14
    p.rect(
      sunX + x - w / 2,
      surf + y,
      w,
      1,
      Math.abs(x) > 16 || y > 38 ? '#f97d89' : y > 18 ? '#ff976d' : '#ffdb8d',
    )
  }
  for (const x of [24, 158, 179, 221, 278, 336, 366]) {
    for (let i = 0; i < 18; i++)
      p.rect(x - 5 + rnd() * 8, surf + rnd() ** 2 * 26, rnd() * 6, 1, i % 2 ? '#e37498' : '#ffc29f')
  }
}

function coast(p: Pixel) {
  const rnd = random(412)
  const far = '#bc5282',
    port = '#54307c',
    near = '#261b50'
  for (let x = 0; x < 444; x++) {
    const h =
      11 + 8 * Math.sin(x * 0.053) + 4 * Math.sin(x * 0.09) + 1.5 * Math.sin(x * 0.255) + rnd() * 2
    p.rect(x, surf - h, 1, h + 1, far)
    const f = 9 + 4 * Math.sin(x * 0.08 + 1) + 6 * Math.sin(x * 0.031) + Math.sin(x * 0.455) + rnd() * 2
    p.rect(x, surf - f, 1, f + 1, '#803977')
  }
  // 列车海桥的拱券和标灯。
  for (let k = 0; k < 16; k++) {
    const x = 123 + k * 21
    for (let i = -10; i <= 10; i++) {
      const h = 17 - Math.round(Math.sqrt(Math.max(0, 85 - i * i)))
      p.rect(x + i, 85, 1, h, port)
      if (i === -8) p.rect(x + i, 93, 1, 5, '#fd8585')
    }
    p.rect(x - 10, 84, 21, 1, '#fd8585')
    p.rect(x - 10, 81, 1, 4, port)
    p.rect(x - 10, 81, 1, 1, '#fff7b4')
  }
  for (const [start, end, scale] of [
    [0, 63, 1.08],
    [137, 199, 0.63],
    [241, 436, 1.16],
  ]) {
    for (let x = start; x < end; ) {
      const w = Math.round(5 + rnd() * 10),
        h = Math.floor((7 + rnd() * 20) * scale)
      const y = surf - h
      p.rect(x, y, w, h, port)
      p.rect(x + w - 3, y, 3, h, near)
      facet(p, near, [x - 1, y], [x + w * 0.42, y - 3 - w * 0.3], [x + w, y])
      p.rect(x, y, w, 1, '#cd598b')
      if (rnd() < 0.36) p.rect(x + 2, y - 10, 1, 10, near)
      for (let j = y + 2; j < surf - 2; j += 4)
        for (let a = 1; a < w - 2; a += 3)
          if (rnd() < 0.58) p.rect(x + a, j, 1, 2, rnd() < 0.45 ? '#ffdc98' : '#fb8a8f')
      x += w
    }
    for (let x = start - 12; x < end + 16; x++) {
      const d = (x - start + 12) / (end - start + 28)
      const h = Math.round((4 + 3 * rnd() + Math.sin(x * 0.22) * 1.6) * Math.sin(d * Math.PI))
      if (h > 0) p.rect(x, surf - h, 1, h + 2, near)
    }
  }
  for (const [x, y] of [
    [26, 46],
    [165, 63],
    [261, 53],
    [341, 47],
  ]) {
    p.rect(x - 2, y, 5, surf - y, port)
    p.rect(x + 1, y, 2, surf - y, near)
    p.rect(x - 4, y + 5, 9, 2, near)
    p.rect(x - 2, y + 1, 5, 3, '#ffac76')
    p.rect(x, y - 12, 1, 9, near)
    facet(p, near, [x - 4, y], [x, y - 7], [x + 4, y])
    p.star(x, y - 12, 1, '#fff4b5')
    p.glow(x, y + 2, 9, '#ff994f', 0.47)
  }
  for (let i = 0; i < 53; i++) p.rect(rnd() * 417, surf + 2 + rnd() * 4, 1 + rnd() * 9, 1, port)
}

function flight(p: Pixel, t: number) {
  for (let i = 0; i < 7; i++) {
    const x = 448 - ((t * 8 + i * 11) % 498)
    const y = 59 + i * 2.2 + Math.sin(i * 3 + t * 0.98) * 5
    const lift = Math.round(Math.sin(t * 4 + i * 0.9) * 1.4)
    p.line(x - 2, y - lift, x, y, '#30193d')
    p.line(x, y, x + 3, y - lift - 1, '#30193d')
  }
}

/** @brief 镜头位置改变日落的构图。静态图层只在第一次进入地图时绘制。 */
export function horizon(c: Ink, pose: Readonly<CameraPose>, time: number) {
  sky ??= layer(sunset, 896, 480)
  water ??= layer(sea, 896, 480)
  cliffs ??= layer(coast, 896, 480)
  const yaw = pose.yaw,
    dy = Math.round((pose.tilt - 0.84) * 21)
  const shift = (factor: number) => Math.round(16 + yaw * factor)
  c.save()
  c.imageSmoothingEnabled = false
  c.drawImage(sky, -2 * shift(18), -dy * 2)
  c.drawImage(water, -2 * shift(18), -dy * 2)
  c.drawImage(cliffs, -2 * shift(39), -dy * 2)
  c.scale(2, 2)
  c.translate(-shift(18), -dy)
  const p = new Pixel(c)
  for (let i = 0; i < 19; i++) {
    const r = Math.sin(i * 13 + time * 2.1)
    if (r > 0.5) p.star((i * 109) % 413, 8 + ((i * 13) % 29), r > 0.93 ? 2 : 1, '#ffeabf')
  }
  flight(p, time + 37)
  for (let i = 0; i < 109; i++) {
    const x = (i * 117 + time * ((i % 3) - 1)) % 434,
      y = 104 + ((i * 17) % 124)
    const width = Math.round(Math.cos(i * 2 + time * 2.7) * 4)
    if (width > 0)
      p.rect(x, y, width, 1, Math.abs(x - sunX) < 22 ? '#fff5ba' : y < 128 ? '#ffab9d' : '#65c7c5')
  }
  c.restore()
}
