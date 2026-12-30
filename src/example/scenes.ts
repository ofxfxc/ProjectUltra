/** @file 码头篇过场脚本。分轨控制背景、角色、音效、字幕与转场。 */
import { Cutscene, type Track, type Game, type I18n } from '../engine/index.ts'
import { relayScene } from './relay/film.ts'
import { postflight } from './tide/flight.ts'
import { undertow } from './angler/scene.ts'
import { railScene } from './railway/scenes.ts'
import { sfx } from '../player/index.ts'
import { text, type Ink } from '../player/paint.ts'
import { Pixel } from '../kit/art/pixel.ts'
import { drawCover } from './map.ts'
import { drawWarden } from './warden.ts'
import { drawParty } from '../kit/party.ts'

function tint(c: Ink, color: string, alpha: number) {
  c.save()
  c.globalAlpha = Math.min(1, Math.max(0, alpha))
  c.fillStyle = color
  c.fillRect(0, 0, 768, 432)
  c.restore()
}

function letterbox(c: Ink, height: number) {
  c.fillStyle = '#05020e'
  c.fillRect(0, 0, 768, height)
  c.fillRect(0, 432 - height, 768, height)
}

/** @brief 倒计时。刻度从外向内收拢，逆行指针指向正上方。 */
function strike(tr: I18n) {
  const duration = 2.3
  return new Cutscene<Ink>(
    {
      at: 0,
      duration,
      enter: () => sfx('pulse'),
      draw(c, f, t) {
        const p = new Pixel(c)
        const a = 1 - (1 - f) ** 4
        tint(c, '#090220', a * 0.95)
        const r = 146 + Math.round(260 * (1 - a))
        p.glow(384, 192, 230, '#8524d5', a * 0.6)
        for (let i = 0; i < 60; i++) {
          const angle = (i * Math.PI) / 30
          const x = Math.sin(angle),
            y = Math.cos(angle)
          const d = r - (i % 5 === 0 ? 19 : 7)
          p.line(384 + x * d, 192 + y * d, 384 + x * r, 192 + y * r, i % 5 === 0 ? '#ffd16a' : '#908bff')
        }
        const b = (1 - a) * Math.PI * 6
        p.line(384, 192, 384 + Math.sin(b) * r, 192 - Math.cos(b) * r, '#fff9ba')
        c.save()
        c.globalAlpha = a
        c.translate(384, 192 - 172 * (1 - a))
        c.scale(1.4, 1.4)
        drawWarden(c, 0, 0, t, 0)
        c.restore()
        letterbox(c, Math.round(48 * a))
      },
    },
    {
      at: 0.54,
      duration: duration - 0.54,
      enter: () => sfx('magic'),
      draw(c, f, t) {
        tint(c, '#ffe59e', 0.3 - t * 1.8)
        text(c, tr.t('scene.strike'), 384, 368, 32, '#fff4ac')
        text(c, tr.t('scene.lastHour'), 384, 401, 12, '#bfafff')
        tint(c, '#04020d', f * 7 - 6)
      },
    },
  )
}

function ending(sun: boolean, tr: I18n) {
  const duration = 5.4
  const actors: Track<Ink>[] = [2, 1, 0].map((i) => ({
    at: 0,
    duration,
    draw(c, _f, t) {
      const walk = Math.min(1, Math.max(0, (t - 0.25 - i * 0.2) / 2.4))
      const x = Math.round(-70 + walk * (514 - 66 * i))
      drawParty(c, i, x, 319, t, walk === 1 ? 'idle' : 'walk')
    },
  }))
  return new Cutscene<Ink>(
    {
      at: 0,
      duration,
      enter: () => sfx(sun ? 'heal' : 'door'),
      draw(c, f, t) {
        drawCover(c, t)
        const p = new Pixel(c)
        if (sun) {
          const a = Math.min(1, f * 2)
          tint(c, '#ff9766', 0.27 * a)
          const y = 277 - 127 * a
          p.glow(340, y, 330, '#ff9951', a * 0.9)
          p.glow(340, y, 150, '#ffdc88', a * 0.8)
          p.oval(340, y, 25, 25, '#fff9c7')
          for (let i = 0; i < 6; i++) {
            const x = 120 + t * 36 + i * 29,
              top = 138 + ((i * 77) % 57)
            const dy = 4 * Math.sin(i + t * 5)
            p.line(x - 7, top + dy, x, top, '#231938')
            p.line(x + 7, top + dy, x, top, '#231938')
          }
        } else {
          tint(c, '#060323', 0.35 + f * 0.58)
          for (let i = 0; i < 34; i++) {
            const x = (i * 137 + 18 * t) % 768,
              y = (i * 81 + 47 * t) % 420
            p.star(Math.round(x), Math.round(y), (i % 3) + 1, '#99d8ff')
          }
        }
      },
    },
    ...actors,
    {
      at: 0,
      duration,
      draw(c, f, t) {
        letterbox(c, 48)
        tint(c, '#04020d', Math.max(1 - t * 2, f * 9 - 8))
      },
    },
    {
      at: 2.9,
      duration: 2.5,
      enter: () => sfx(sun ? 'win' : 'save'),
      draw(c, f, t) {
        c.save()
        c.globalAlpha = Math.min(1, t * 2, 4 * (1 - f))
        tint(c, '#07011c', 0.46 * c.globalAlpha)
        const title = sun ? tr.t('scene.sun') : tr.t('scene.dark')
        c.shadowColor = '#120f38'
        c.shadowOffsetY = 3
        text(c, title, 384, 152, 60, sun ? '#fff1ad' : '#c6d3ff')
        text(c, sun ? tr.t('scene.ferry') : tr.t('scene.clock'), 384, 210, 20, '#fff')
        c.restore()
      },
    },
  )
}

/** @brief 每次进入含 scene 字段的台词创建一条独立时间线。 */
export function scene(id: string, g: Game) {
  if (id === 'postflight') return postflight(g)
  if (id === 'undertow') return undertow(g.i18n)
  if (id === 'strike') return strike(g.i18n)
  if (id === 'sunrise' || id === 'midnight') return ending(id === 'sunrise', g.i18n)
  return relayScene(id, g) ?? railScene(id, g)
}
