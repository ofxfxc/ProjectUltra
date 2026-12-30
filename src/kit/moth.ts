import { wingPrint } from './art/wing.ts'
import { SpriteCache } from '../player/cache.ts'
const rim = new SpriteCache(100, 100, 1)
type Ctx = CanvasRenderingContext2D

const cyan = '#71ffea'
const gold = '#ffd785'
const navy = '#10142d'

/** @brief 在指定中心绘制发光菱形，半径单位为画布像素。 */
function diamond(c: Ctx, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  for (let i = 0; i < r; i++) {
    c.fillRect(x - i, y - r + i, 2 * i + 1, 2 * (r - i) - 1)
  }
}

function line(c: Ctx, x: number, y: number, u: number, v: number, color: string) {
  c.fillStyle = color
  const n = Math.max(Math.abs(x - u), Math.abs(y - v), 1)
  for (let i = 0; i <= n; i++) {
    c.fillRect(Math.round(x + ((u - x) * i) / n), Math.round(y + ((v - y) * i) / n), 1, 1)
  }
}

function orbit(c: Ctx, r: number, color: string, step = 1, angle = 0) {
  c.fillStyle = color
  for (let i = 0; i < 360; i += step) {
    const a = (i * Math.PI) / 180 + angle
    c.fillRect(Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a)), 1, 1)
  }
}

// 两翼共享一张程序生成的贴图。缩放整幅图，避免逐列缩放产生半透明缝隙。
const wings: HTMLCanvasElement[] = []
function makeWing() {
  const image = document.createElement('canvas')
  image.width = 65
  image.height = 84
  const c = image.getContext('2d')!
  c.translate(0, 48)
  // 通过逐列变化的羽片高度绘制两片互相遮挡的金属翅膀。
  for (let i = 3; i < 47; i++) {
    const end = Math.floor(32 - Math.abs(i - 23) * 0.8 + 2 * Math.sin(i * 0.6))
    const top = Math.floor(i / 4) - 4
    c.fillStyle = navy
    c.fillRect(i, top, 1, end - top + 2)
    c.fillStyle = i % 9 < 2 ? '#213059' : '#387099'
    c.fillRect(i, top, 1, end - top)
    c.fillStyle = i % 9 < 2 ? '#396d8a' : '#63caba'
    c.fillRect(i, end - 5, 1, 4)
    c.fillStyle = gold
    c.fillRect(i, end - 1, 1, 1)
  }
  diamond(c, 25, 17, 9, navy)
  diamond(c, 25, 17, 6, '#c37d4b')
  diamond(c, 25, 17, 4, gold)
  diamond(c, 25, 17, 2, '#fffbd2')
  for (let i = 4; i <= 64; i++) {
    const top = Math.floor(-8 - 0.85 * i + Math.max(0, i - 37) * 0.58 + Math.max(0, i - 57) * 0.84)
    const end = Math.floor(7 + 0.08 * i - Math.max(0, i - 32) * 0.6 - Math.max(0, i - 49) * 1.06)
    c.fillStyle = navy
    c.fillRect(i, top - 1, 1, end - top + 3)
    c.fillStyle = i < 22 ? '#27506d' : '#387e95'
    c.fillRect(i, top + 1, 1, end - top - 1)
    c.fillStyle = '#63caba'
    c.fillRect(i, top, 1, Math.floor((end - top) / 3))
    c.fillStyle = '#bf7940'
    c.fillRect(i, top, 1, 4)
    c.fillStyle = gold
    c.fillRect(i, top, 1, 2)
    c.fillStyle = '#9cf8dc'
    c.fillRect(i, end - 3, 1, 3)
  }
  for (const [x, y] of [
    [41, -39],
    [57, -44],
    [62, -31],
    [56, -14],
    [47, -1],
    [32, 9],
    [15, 8],
  ]) {
    line(c, 5, -4, x, y, '#142849')
    line(c, 5, -3, x, y + 1, '#245677')
  }
  for (let i = 0; i < 4; i++) {
    diamond(c, 52 - i * 4, -33 + i * 3, 2, '#ffebac')
  }
  c.translate(33, -15)
  diamond(c, 0, 0, 15, navy)
  orbit(c, 10, '#bd7448')
  orbit(c, 9, gold)
  orbit(c, 7, '#76604d', 30)
  diamond(c, 0, 0, 6, '#418ebb')
  diamond(c, 0, 0, 4, cyan)
  diamond(c, 0, 0, 2, '#fafff2')
  return image
}

function moth(c: Ctx, time: number, charged: boolean, hurt: boolean, tired: boolean, form: number) {
  c.save()
  c.translate(0, 5 + Math.round(3 * Math.sin(time * 2.3)))
  c.imageSmoothingEnabled = false
  const wing = (wings[form] ??= form ? wingPrint(form) : makeWing())
  const shine = ['#ffd785', '#ff9abb', '#ffaf58'][form]
  const glow = ['#71ffea', '#ff6da1', '#ff9440'][form]
  const span = hurt ? 37 : tired ? 51 : 62 + Math.round(3 * Math.sin(time * (5.2 + form)))
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    c.drawImage(wing, 0, hurt ? -36 : tired ? -42 : -48, span, wing.height)
    if (form === 1) {
      line(c, 3, -16, 6, -27, '#ffdfeb')
      diamond(c, 7, -29, 4, glow)
      diamond(c, 7, -29, 2, '#ffdfeb')
    } else if (form === 2) {
      line(c, 6, -15, 19, -21, shine)
      line(c, 19, -21, 22, -25, shine)
    }
    line(c, 2, -13, 10, -24, shine)
    line(c, 10, -24, 15, -26, shine)
    diamond(c, 16, -26, 3, '#cb8252')
    diamond(c, 16, -27, 2, gold)
    for (let i = 0; i < 3; i++) {
      const x = 16 - 2 * i
      const y = (hurt ? 2 : 9) + 5 * i
      line(c, 3, 4, x, y, navy)
      line(c, 3, 5, x, y + 1, gold)
      line(c, x, y + 1, x - 2, y + 6, gold)
    }
    c.restore()
  }
  for (let i = 0; i < 4; i++) {
    diamond(c, 0, 25 - i * 5, 6 + i, navy)
    diamond(c, 0, 24 - i * 5, 4 + i, '#c27742')
    diamond(c, 0, 23 - i * 5, 3 + i, gold)
  }
  diamond(c, 0, 1, 14, navy)
  diamond(c, 0, 2, 11, '#d28040')
  diamond(c, 0, 1, 10, shine)
  diamond(c, 0, 1, 8, navy)
  diamond(c, 0, 1, 5, charged ? cyan : form ? glow : '#fa8c4d')
  diamond(c, 0, 1, 3, '#fffada')
  diamond(c, 0, -12, 10, navy)
  c.fillStyle = '#29334d'
  c.fillRect(-8, -15, 17, 7)
  for (const side of [-1, 1]) {
    if (hurt) {
      line(c, side * 6, -14, side * 3, -12, 'white')
      line(c, side * 6, -10, side * 3, -12, 'white')
    } else if (tired) line(c, side * 2, -11, side * 6, -11, cyan)
    else diamond(c, 4 * side, -12, 3, charged ? cyan : shine)
    line(c, side, -18, side * 8, -21, gold)
    line(c, side, -17, side * 8, -20, '#e59644')
  }
  diamond(c, 0, -17, 3, '#ffe7a1')
  c.restore()
}

/** @brief 示例敌人绘制钩子，坐标为中心。 */
export function drawEnemy(
  c: Ctx,
  i: number,
  x: number,
  y: number,
  time: number,
  mercy: number,
  hurt = false,
  tired = false,
) {
  c.save()
  const form = Number.isSafeInteger(i) ? Math.abs(i) % 3 : 0
  c.translate(x, y)
  c.scale(2, 2)
  rim.draw(c, 0, -50, -50, (c) => {
    c.translate(50, 50)
    orbit(c, 49, '#383270')
    orbit(c, 45, '#494085', 2)
  })
  orbit(c, 41, '#9074ae', 6, time * 0.07)
  for (let i = 0; i < 8; i++) {
    const angle = time * 0.14 + (Math.PI * i) / 4
    diamond(c, Math.round(49 * Math.cos(angle)), Math.round(49 * Math.sin(angle)), 3, gold)
  }
  moth(c, time, mercy >= 50, hurt, tired, form)
  c.restore()
}
