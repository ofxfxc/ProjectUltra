import { SpriteCache } from '../player/cache.ts'
import { Pixel } from '../kit/art/pixel.ts'

const armor = new SpriteCache(60, 100, 16)
const feathers = new SpriteCache(46, 68, 108)
const clock = new SpriteCache(40, 40, 1)

const ink = '#080618',
  shade = '#241541',
  lilac = '#9680fa',
  ice = '#e3faff',
  gold = '#ffc650',
  pink = '#ff4696'

// 每条轮廓都在整数网格上封闭。逐行填充，避免浏览器多边形边缘模糊。
type Vertex = [number, number]
function facet(p: Pixel, color: string, ...v: Vertex[]) {
  const rows = v.map((t) => t[1])
  for (let y = Math.ceil(Math.min(...rows)); y <= Math.max(...rows); y++) {
    const cuts: number[] = []
    v.forEach(([x1, y1], i) => {
      const [x2, y2] = v[(i + 1) % v.length]
      if ((y1 <= y && y2 > y) || (y1 > y && y2 <= y)) cuts.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1))
    })
    cuts.sort((a, b) => a - b)
    for (let i = 0; i + 1 < cuts.length; i += 2)
      p.rect(Math.round(cuts[i]), y, Math.round(cuts[i + 1]) - Math.round(cuts[i]) + 1, 1, color)
  }
}

function mantle(p: Pixel, t: number) {
  const flow = Math.round(2 * Math.sin(t * 3))
  facet(p, ink, [0, -22], [20, -11], [28, 17], [39 + flow, 37], [19, 32], [11, 46], [0, 38])
  facet(p, '#5630ae', [2, -17], [18, -10], [32 + flow, 32], [18, 26], [11, 42], [2, 31])
  facet(p, '#251746', [2, -13], [13, -11], [26 + flow, 27], [12, 18], [10, 33], [2, 29])
  facet(p, lilac, [16, -8], [19, -7], [24, 17], [34 + flow, 33], [22, 20])
  facet(p, pink, [9, 14], [17, 23], [11, 40], [12, 26])
  p.line(16, 24, 11, 40, gold)
  p.line(20, 23, 33 + flow, 33, gold)
}

function wing(p: Pixel, t: number) {
  // 三片彼此错动的发条叶片。
  for (let i = 2; i >= 0; i--) {
    const tipX = 53 - i * 4 + Math.round(2 * Math.sin(t * 2 + i))
    const tipY = -40 + i * 19 + Math.round(3 * Math.sin(t * 2.8 + i))
    const x = 23 + i * 3,
      y = -10 + i * 10
    const key = (i * 100 + tipX) * 100 + tipY
    feathers.draw(p.c, key, 14, -46, (c) => {
      c.translate(-14, 46)
      const p = new Pixel(c)
      facet(
        p,
        ink,
        [x - 7, y - 3],
        [x + 8, y - 8],
        [tipX + 1, tipY - 2],
        [tipX - 2, tipY + 13],
        [x + 12, y + 4],
        [x, y + 9],
      )
      facet(
        p,
        '#654bc6',
        [x - 4, y - 2],
        [x + 7, y - 6],
        [tipX, tipY],
        [tipX - 4, tipY + 11],
        [x + 10, y + 2],
        [x, y + 7],
      )
      facet(
        p,
        '#bfafff',
        [x, y - 1],
        [x + 8, y - 6],
        [tipX, tipY],
        [tipX - 4, tipY + 7],
        [x + 10, y],
        [x + 2, y + 3],
      )
      p.line(x + 7, y - 6, tipX, tipY, ice)
      p.line(x + 4, y - 2, tipX - 5, tipY + 6, shade)
      p.line(x + 7, y + 1, tipX - 6, tipY + 8, ink)
      p.line(x + 12, y + 3, tipX - 4, tipY + 11, gold)
      p.star(x + 7, y - 2, 1, ice)
    })
  }
  // 肩甲与垂落的钟摆。
  const swing = Math.round(Math.sin(t * 2.7) * 4)
  armor.draw(p.c, 's' + swing, 0, -50, (c) => {
    c.translate(0, 50)
    const p = new Pixel(c)
    facet(p, ink, [10, -15], [25, -22], [32, -4], [21, 6], [11, -2])
    facet(p, lilac, [11, -13], [24, -20], [30, -5], [20, 3])
    facet(p, ice, [11, -13], [24, -20], [26, -16], [18, -10], [29, -5], [20, -6])
    facet(p, shade, [18, -10], [25, -16], [28, -7])
    facet(p, ink, [19, -9], [24, -14], [28, -7], [23, -1])
    p.star(23, -8, 3, pink)
    p.line(34, 6, 38 + swing, 21, gold)
    p.line(36, 6, 40 + swing, 21, '#ab664f')
    p.star(39 + swing, 23, 4, gold)
    p.star(39 + swing, 23, 2, ice)
    facet(p, '#f67887', [39 + swing, 25], [41 + swing, 28], [39 + swing, 34], [37 + swing, 28])
  })
}

function helm(p: Pixel) {
  facet(p, ink, [0, -32], [10, -28], [19, -46], [18, -26], [12, -19], [9, -8], [0, -1])
  facet(p, lilac, [6, -21], [18, -43], [16, -26], [11, -18])
  facet(p, ice, [9, -23], [18, -43], [14, -24], [10, -20])
  facet(p, '#ee6c57', [7, -19], [14, -29], [11, -18])
  facet(p, gold, [0, -36], [6, -29], [12, -28], [9, -13], [0, -4])
  facet(p, ice, [0, -31], [5, -27], [11, -26], [8, -14], [0, -6])
  facet(p, '#9a80df', [0, -29], [6, -25], [10, -26], [7, -19], [0, -17])
  facet(p, ink, [0, -21], [10, -25], [7, -14], [0, -8])
  facet(p, pink, [1, -17], [8, -21], [5, -16], [2, -14])
  p.line(2, -17, 6, -19, '#fffac8')
  p.line(1, -10, 6, -14, lilac)
  facet(p, shade, [0, -29], [4, -23], [0, -18])
  p.line(0, -34, 3, -28, '#fff9c0')
}

function dial(p: Pixel, t: number, lit: boolean) {
  clock.draw(p.c, 0, -20, -10, (c) => {
    c.translate(20, 10)
    const p = new Pixel(c)
    for (const [r, col] of [
      [17, ink],
      [15, '#c76c55'],
      [14, gold],
      [13, ink],
      [11, '#483374'],
      [10, ink],
    ] as const)
      p.oval(0, 10, r, r, col)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      const r = i % 3 === 0 ? 9 : 11
      p.line(
        Math.cos(a) * r,
        10 + Math.sin(a) * r,
        Math.cos(a) * 13,
        10 + Math.sin(a) * 13,
        i % 3 === 0 ? ice : gold,
      )
    }
  })
  for (const a of [t * 0.74, t * -0.18 + 2]) {
    p.line(0, 10, Math.cos(a) * 10, 10 + Math.sin(a) * 10, ice)
  }
  p.star(0, 10, 4, lit ? '#43ffdf' : pink)
  p.glow(0, 10, 11, lit ? '#33ffce' : '#ff277d', 0.45)
}

/** @brief 原创首领。分层绘制浮动铠甲、摆锤、时钟与收拢的光翼。 */
export function drawWarden(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  mercy: number,
  hurt = false,
) {
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(2, 2)
  const p = new Pixel(c)
  p.glow(0, -4, 55, '#642fad', 0.42)
  for (let i = 0; i < 120; i++) {
    const angle = t * 0.14 + (i * Math.PI) / 60
    const u = Math.sin(angle),
      v = Math.cos(angle)
    const r = i % 10 === 0 ? 38 : 41
    p.line(r * u, r * v, 42 * u, 42 * v, i % 10 === 0 ? gold : '#5c407d')
  }
  c.translate(0, Math.round(Math.sin(t * 2.7) * 2))
  for (const draw of [mantle, wing, helm]) {
    for (const sign of [-1, 1]) {
      c.save()
      c.scale(sign, 1)
      if (hurt) {
        if (draw === wing) c.translate(-7, 8)
        if (draw === helm) c.translate(0, 4)
        if (draw === mantle) c.translate(2, -2)
      }
      if (draw === wing) wing(p, t)
      else
        armor.draw(c, draw === helm ? 'helm' : Math.round(2 * Math.sin(t * 3)), 0, -50, (ctx) => {
          ctx.translate(0, 50)
          draw(new Pixel(ctx), t)
        })
      c.restore()
    }
  }
  p.star(0, -24, 2, pink)
  p.star(0, -41, 4, gold)
  p.glow(0, -41, 9, '#ff7753', 0.45)
  dial(p, t, mercy >= 60)
  if (hurt) {
    p.line(-8, 1, 1, 8, '#fffcda')
    p.line(1, 8, -4, 12, '#fff')
    p.line(-4, 12, 4, 20, '#fff')
    for (const side of [-1, 1]) p.line(side * 2, -13, side * 6, -14, pink)
  }
  c.restore()
}
