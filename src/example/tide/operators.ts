/** @file 实际发射脉冲驱动臂部前伸，受伤和同伴离场改变表情。 */
import type { Skin } from '../../player/battle.ts'
import type { BubbleTheme } from '../../player/bubbles.ts'
import { SpriteCache } from '../../player/cache.ts'
import { Pixel } from '../../kit/art/pixel.ts'
import { carrier, type DeliveryPose } from './carrier.ts'
import { stamper } from './stamper.ts'
import { ink, plum, paper, sky, red, pink, gold, white } from './figures.ts'

const frames = new SpriteCache(88, 78, 192)
export const drawPost: Skin['drawEnemy'] = (c, i, x, y, t, mercy, b, pose) => {
  const loss = b.combat.agents[i].memory.get('parting')
  const stamp = b.combat.agents[i].id === 'return'
  const cast = pose.cast
  const arm =
    cast?.phase === 'release'
      ? Math.round(cast.progress * 4) - 1
      : cast?.phase === 'recover'
        ? Math.round((1 - cast.progress) * 3)
        : cast?.phase === 'prepare'
          ? -Math.round(cast.progress)
          : 0
  const f = Math.floor(t * 12) % 48
  const m: DeliveryPose = {
    beat: Math.round(Math.sin((f * Math.PI) / 8)),
    flying: Math.round(Math.sin((f * Math.PI) / 6) * 2),
    hand: Math.floor(f / 4),
    arm,
    angry: loss === 'defeated' || loss === 'frozen',
    fall: ['hurt', 'frozen', 'defeated'].includes(pose.state),
    friendly: mercy >= 100 || pose.state === 'spared' || pose.state === 'pacified',
    tired: pose.tired,
    blink: f === 7 || f === 8,
    talk: !!pose.talking && f % 3 !== 1,
  }
  const id = (stamp ? 's' : 't') + Object.values(m).map(Number).join('/')
  c.save()
  c.translate(x, y)
  c.imageSmoothingEnabled = false
  c.scale(3, 3)
  frames.draw(c, id, -44, -39, (ctx) => {
    ctx.translate(44, 39)
    const painter = stamp ? stamper : carrier
    painter(new Pixel(ctx), m)
  })
  c.restore()
}

export const postalBubbles: BubbleTheme['variants'] = {
  post: {
    size: 19,
    padding: 13,
    lineHeight: 24,
    background: paper,
    color: ink,
    border: plum,
    maxWidth: 230,
    draw(c, v) {
      v.drawDefault()
      const { x, y, w, h } = v.body
      const p = new Pixel(c)
      for (let j = 0; j < Math.floor((w - 14) / 11); j++) {
        for (const k of [0, h - 7]) p.rect(x + 8 + j * 11, y + k + 2, 7, 3, j % 2 ? red : '#387691')
      }
    },
  },
  seal: {
    size: 18,
    padding: 13,
    lineHeight: 22,
    align: 'center',
    color: white,
    background: '#421636',
    border: pink,
    draw(c, v) {
      v.drawDefault()
      const { x, y, w, h } = v.body,
        p = new Pixel(c)
      for (const j of [x + 5, x + w - 6])
        for (const k of [y + 5, y + h - 6]) {
          p.oval(j, k, 4, 4, ink)
          p.star(j, k, 2, gold)
        }
      p.rect(x + 14, y + h - 7, w - 28, 2, sky)
    },
  },
}
