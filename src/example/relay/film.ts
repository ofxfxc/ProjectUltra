/** @file 三段可快进的表演。音色只由入轨触发，过场重绘不写剧情。 */
import { Cutscene, type Game } from '../../engine/index.ts'
import { Pixel, random } from '../../kit/art/pixel.ts'
import { text, type Ink } from '../../player/paint.ts'
import { playEffect } from '../../player/audio.ts'
import { cassette, tideClock } from './instruments.ts'
import { cream, gold, ink, mint, navy, white } from './pose.ts'
import { clickReceiver, ringPhone } from './receiver.ts'

function matte(c: Ink, f: number, draw: (p: Pixel) => void) {
  c.save()
  c.globalAlpha = Math.min(1, f * 10, (1 - f) * 8)
  c.fillStyle = '#03020c'
  c.fillRect(0, 0, 768, 432)
  c.scale(2, 2)
  draw(new Pixel(c))
  c.restore()
}
function lines(p: Pixel, t: number) {
  for (let i = 0; i < 66; i++) {
    const x = (i * 57 + Math.floor(t * 44)) % 384
    const y = (i * 47 + t * (104 + (i % 33))) % 169
    p.line(x, y, x - 2, y + 6, '#2e3b66')
  }
}
function caption(c: Ink, f: number, line: string, color: string) {
  c.save()
  c.globalAlpha = Math.min(1, f * 7, (1 - f) * 7)
  text(c, line, 384, 369, 24, color, 'center', 644)
  c.restore()
}
function incoming(g: Game) {
  return new Cutscene<Ink>(
    {
      at: 0,
      duration: 2.9,
      draw(c, f, t) {
        matte(c, f, (p) => {
          const zoom = 1 - (1 - Math.min(1, t * 1.6)) ** 3
          const phase = (t + 0.1) % 1.2
          p.glow(192, 87, 125, '#24559f', 0.56)
          lines(p, t)
          for (let sign = -1; sign <= 1; sign += 2) {
            for (let i = 0; i < 63; i++) {
              const q = i - 72 * phase
              const h = Math.round(16 * Math.exp((-q * q) / 97) * Math.cos(i * 2))
              p.rect(192 + sign * (66 + i * 2), 87 - Math.abs(h), 1, 1 + 2 * Math.abs(h), mint)
            }
          }
          c.translate(192, 87)
          const scale = 1 + zoom
          c.scale(scale, scale)
          tideClock(p, 0, 0, 197 + Math.floor(Math.cos(17 * t) * 3) * (1 - zoom), false)
        })
        caption(c, f, '03:17   /   ' + g.i18n.t('relay.incoming'), cream)
      },
    },
    ...[0.2, 1.4].map((at) => ({ at, duration: 0.15, enter: () => ringPhone(3) })),
  )
}

function recording(g: Game) {
  return new Cutscene<Ink>(
    {
      at: 0,
      duration: 2.64,
      enter: () => clickReceiver(true),
      draw(c, f, t) {
        matte(c, f, (p) => {
          const progress = Math.min(1, f * 1.35)
          for (let i = 0; i < 80; i++) {
            const x = 30 + i * 4
            const a = 0.55 + 0.44 * Math.sin(i * 0.97 + t * 7)
            const h = 1 + Math.round(a * (1 + Math.sin(i * 2.316 + t * 19)) * 14)
            p.rect(x, 148 - h / 2, 3, h, i < 80 * progress ? mint : navy)
          }
          p.glow(192, 76, 102, '#4e3c9a', 0.7)
          c.translate(192, 81)
          c.scale(3, 3)
          cassette(p, Math.min(t, 1.9), progress, g.world.has('relay.recovered') ? mint : gold)
        })
        caption(c, f, g.i18n.t('relay.record') + '    /    00:07', cream)
      },
    },
    {
      at: 0.24,
      duration: 1.86,
      enter: () =>
        playEffect([
          ['noise', 3870, 1680, 1.92, 0.054],
          ['sine', 92, 87, 1.72, 0.028],
        ]),
    },
    { at: 2.13, duration: 0.1, enter: () => clickReceiver() },
  )
}

function daybreak(g: Game) {
  return new Cutscene<Ink>(
    {
      at: 0,
      duration: 3.8,
      draw(c, f, t) {
        // 水线变化与指针跨过一分钟同时发生。
        matte(c, f, (p) => {
          const sun = Math.max(0, Math.min(1, (f - 0.25) * 2))
          const g = c.createLinearGradient(0, 0, 0, 132)
          g.addColorStop(0, '#171640')
          g.addColorStop(0.55, '#90548a')
          g.addColorStop(0.93, '#f68f72')
          g.addColorStop(1, cream)
          c.save()
          c.globalAlpha *= 0.18 + sun * 0.82
          p.rect(0, 19, 384, 113, g)
          p.glow(192, 131, 152, '#ff9652', 0.46)
          p.oval(192, 130 - sun * 11, 19, 18, cream)
          const r = random(731)
          for (let i = 0; i < 42; i++) {
            const x = ((r() * 414 + t * 3) % 414) - 25,
              y = 41 + r() * 74
            p.rect(x, y, 7 + r() * 24, 1 + r() * 2, '#e17d8c5c')
            p.rect(x + 9, y - 2, 5 + r() * 19, 2, '#ffc2a23a')
          }
          for (const side of [-1, 1]) {
            for (let i = 0; i < 31; i++) {
              const x = r() * 136
              p.oval(
                side < 0 ? x : 384 - x,
                133,
                17,
                Math.round((142 - x) * 0.085 * (r() + 0.1)),
                '#6a3861',
              )
            }
          }
          c.restore()
          p.rect(0, 132, 384, 35, navy)
          c.save()
          c.globalAlpha *= 0.18 + sun * 0.82
          for (let i = 0; i < 296; i++) {
            const y = 132 + r() * 34,
              x = ((r() * 400 + t * (1 + r() * 3)) % 400) - 14
            p.rect(
              x,
              y,
              2 + r() * 12,
              1,
              Math.abs(x - 188) < r() * 17 + 5 ? gold : r() > 0.3 ? '#4a3467' : '#8b4a73',
            )
          }
          for (let i = 0; i < 35; i++) {
            p.rect(
              181 + r() * 15 + Math.sin(i + t * 4) * 4,
              132 + r() * 29,
              3 + r() * 11,
              1,
              i % 3 ? gold : cream,
            )
          }
          p.rect(0, 131, 384, 1, '#ffc899')
          p.glow(192, 132, 54, '#ff7062', 0.45)
          c.restore()
          for (let i = 0; i < 5; i++) {
            const x = 80 + i * 21 + 104 * f,
              y = 83 - i * 6 + Math.sin(7 * f + i) * 6
            const h = Math.sin(12 * t + i) * 3
            p.line(x - 4, y - h, x, y, ink)
            p.line(x, y, x + 4, y - h, ink)
          }
        })
        caption(c, f, (t < 1.45 ? '03:17' : '03:18') + '   /   ' + g.i18n.t('relay.daybreak'), white)
      },
    },
    { at: 1.45, duration: 0.1, enter: () => clickReceiver() },
    { at: 1.68, duration: 0.15, enter: () => ringPhone(1) },
  )
}

/** @brief 三条时间线只管理表现，跳过、回放与恢复存档不重复发奖。 */
export function relayScene(id: string, g: Game) {
  if (id === 'incoming') return incoming(g)
  if (id === 'playback') return recording(g)
  if (id === 'daybreak') return daybreak(g)
}
