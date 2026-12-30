/** @file 夜间回线的角色、手绘插头与铜铃、两款不同排版的气泡组件。 */
import type { Bullet, EnemyPose, Encounter } from '../../engine/index.ts'
import { Pixel } from '../../kit/art/pixel.ts'
import type { Ink } from '../../player/paint.ts'
import { SpriteCache } from '../../player/cache.ts'
import type { BubbleTheme } from '../../player/bubbles.ts'
import { cloche } from './cloche.ts'
import { reel } from './reel.ts'
import { type Movement, motion, white, mint, cyan, cream, gold, brass, rust, navy, ink } from './pose.ts'

const actors = new SpriteCache(80, 64, 152)
/** @brief 命令阶段每个源像素占两格，弹幕展开时和角色一起退到侧面。 */
export function drawOperator(
  c: Ink,
  i: number,
  x: number,
  y: number,
  t: number,
  _mercy: number,
  b: Encounter,
  pose: EnemyPose,
) {
  operator(c, i, x, y, 100 / 27, motion(b, i, t, pose))
}

/** @brief 复用战斗姿势缓存来画地图值班员和会说话的近景。 */
export function attendant(
  c: Ink,
  i: number,
  x: number,
  y: number,
  t: number,
  scale: number,
  speak = false,
) {
  const frame = Math.floor(t * 12) % 36
  operator(c, i, x, y, scale, {
    frame,
    float: 0,
    sway: Math.round(2 * Math.sin(frame * 0.35)),
    cast: 0,
    hurt: false,
    speak: speak && frame % 3 !== 0,
    blink: frame === 7,
    friendly: false,
    alone: false,
    angry: false,
  })
}

function operator(c: Ink, i: number, x: number, y: number, scale: number, m: Movement) {
  const key = [
    i,
    // 只有卷盘需要连续角度。铜铃可复用具有相同摆幅与表情的早期帧。
    i ? m.frame : 0,
    m.float,
    m.sway,
    m.cast,
    +m.hurt,
    +m.speak,
    +m.blink,
    +m.friendly,
    +m.alone,
    +m.angry,
  ].join('/')
  c.save()
  c.translate(x, y)
  c.imageSmoothingEnabled = false
  c.scale(scale, scale)
  actors.draw(c, key, -40, -32, (ctx) => {
    ctx.translate(40, 32)
    const p = new Pixel(ctx)
    if (i) reel(p, m)
    else cloche(p, m)
  })
  c.restore()
}

export const relayKinds = ['jack', 'clapper']
// 只缓存不透明弹身。闪烁的半透明预警在目标画布直接混色，避免两次取整。
const projectiles = new SpriteCache(20, 20, 3)
function projectile(c: Ink, bell: boolean, heavy: boolean) {
  c.translate(10, 10)
  const p = new Pixel(c)
  if (bell) {
    p.oval(0, -2, 7, 7, cream)
    p.oval(0, -2, 6, 6, brass)
    p.oval(-1, -3, 5, 5, gold)
    p.rect(-4, -6, 3, 5, white)
    p.rect(-9, 1, 18, 5, cream)
    p.rect(-8, 2, 16, 2, rust)
    p.rect(-6, 3, 12, 1, gold)
    p.rect(-2, 6, 4, 3, white)
  } else {
    p.rect(-8, -6, 11, 12, white)
    p.rect(-7, -5, 9, 10, navy)
    p.rect(-7, -4, 6, 8, cyan)
    p.rect(-7, -4, 6, 2, mint)
    p.rect(2, -3, 7, 6, cream)
    p.rect(2, 1, 7, 2, gold)
    p.rect(5, -3, 1, 6, navy)
    if (heavy) p.star(-3, 0, 5, '#ff679a')
  }
}

/** @brief 预警到发射沿用同一位置。仅弹种和耐久参与缓存键。 */
export function callBullet(c: Ink, b: Bullet) {
  if (!relayKinds.includes(b.kind)) return false
  const bell = b.kind === 'clapper'
  const warning = b.age < b.warning
  const heavy = typeof b.blocks === 'number' && b.blocks > 1
  c.save()
  c.translate(Math.round(b.x), Math.round(b.y))
  if (!bell) c.rotate(b.angle - (warning ? Math.PI / 2 : 0))
  if (warning) {
    c.globalAlpha = 0.6 + 0.38 * Math.sin(b.age * 39)
    const shift = Math.floor((b.age / b.warning) * 4)
    c.fillStyle = bell ? gold : mint
    for (let n = 0; n < 3; n++)
      for (let i = -5; i <= 5; i++) c.fillRect(i, shift + 1 + n * 6 - Math.abs(i), 1, 3)
  } else {
    projectiles.draw(c, bell ? 0 : heavy ? 1 : 2, -10, -10, (ctx) => projectile(ctx, bell, heavy))
  }
  c.restore()
  return true
}

export const relayBubbles: BubbleTheme = {
  variants: {
    'relay-copper': {
      size: 18,
      background: '#fff6d6',
      border: '#703025',
      color: '#28102a',
      padding: 11,
      align: 'center',
      draw(c, view) {
        view.drawDefault()
        const { x, y } = view.body
        const p = new Pixel(c)
        p.oval(x + 4, y + 4, 6, 6, ink)
        p.oval(x + 4, y + 4, 4, 4, gold)
        p.rect(x + 2, y + 3, 5, 2, rust)
      },
    },
    'relay-cable': {
      size: 17,
      lineHeight: 21,
      padding: 12,
      tail: 18,
      color: '#ecfffd',
      align: 'center',
      draw(c, view) {
        const { x, y, w, h } = view.body
        const p = new Pixel(c)
        for (const border of [5, 3, 0]) {
          const color = border === 5 ? ink : border ? mint : '#09202f'
          p.rect(x - border, y + 5 - border, w + border * 2, h - 10 + border * 2, color)
          p.rect(x + 5 - border, y - border, w - 10 + border * 2, h + border * 2, color)
        }
        const end = x + w,
          dy = view.tip.y
        p.rect(end, dy - 2, 17, 4, mint)
        p.rect(end + 6, dy - 5, 8, 10, cyan)
        p.rect(end + 6, dy - 5, 8, 3, white)
        p.rect(end + 14, dy - 2, 6, 4, gold)
        for (let n = 0; n < 3; n++) p.rect(x + 8 + 6 * n, y - 3, 3, 3, navy)
        view.drawText()
      },
    },
  },
}
