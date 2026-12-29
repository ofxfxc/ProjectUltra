/** @file 入站、鸣铃、首领登台与终曲。导演只控制画面，跳过演出不会跳过剧情的事件结算。 */
import { ActorTrack, Cutscene, curve, type Game } from '../../engine/index.ts'
import { sfx, type Cue } from '../../player/index.ts'
import { text, type Ink } from '../../player/paint.ts'
import { Pixel, layer } from '../../kit/art/pixel.ts'
import { drawWalker } from '../../kit/walkers.ts'
import { drawMaestro } from '../maestro.ts'
import { drawSniplet } from './sniplet.ts'
import { platform } from './platform.ts'
import { carriage } from './carriage.ts'
import { ink, indigo, lilac, white, rose, aqua, warm } from './city.ts'

function border(c: Ink, alpha: number) {
  c.fillStyle = ink
  c.fillRect(0, 0, 768, 45)
  c.fillRect(0, 387, 768, 45)
  if (alpha > 0) {
    c.save()
    c.globalAlpha = Math.min(1, alpha)
    c.fillRect(0, 0, 768, 432)
    c.restore()
  }
}

function carriageSide(p: Pixel) {
  for (let j = 0; j < 3; j++) {
    const x = j * 152
    p.rect(x + 1, 3, 148, 59, ink)
    p.rect(x + 4, 1, 142, 2, lilac)
    p.rect(x + 2, 7, 146, 47, '#332657')
    p.rect(x + 2, 9, 146, 2, rose)
    p.rect(x + 2, 45, 146, 5, '#b03a53')
    p.rect(x + 2, 46, 146, 1, warm)
    for (let i = 0; i < 6; i++) {
      const a = x + 7 + i * 24
      const door = i === 1 || i === 4
      p.rect(a - 2, 14, 22, door ? 43 : 25, ink)
      p.rect(a, 16, 18, 20, j === 1 ? aqua : warm)
      p.rect(a, 16, 18, 3, white)
      p.rect(a, 35, 18, 1, '#f69358')
      if (door) {
        p.rect(a + 8, 15, 2, 41, ink)
        for (let k = 0; k < 2; k++) p.rect(a + k * 10, 38, 8, 17, indigo)
      } else if ((i + j) % 3 !== 2) {
        p.oval(a + 6, 27, 4, 4, indigo)
        p.rect(a + 2, 31, 11, 5, indigo)
        p.rect(a + 4, 25, 5, 1, ink)
      }
    }
    p.rect(x + 2, 60, 146, 1, lilac)
    if (!j) p.star(x + 3, 42, 3, white)
  }
}
let train: HTMLCanvasElement | undefined
function arrival(g: Game) {
  const duration = 3.25
  const tracks = [0, 1, 2].map(
    (i) =>
      new ActorTrack(
        { x: 345 - 52 * i, y: 310, dir: 'right' },
        { duration: 0.35 + i * 0.12 },
        {
          to: { x: 384 - 54 * i, y: 319 },
          duration: 0.35,
          dir: 'up',
          pace: 'slide',
          jump: 26 - i * 4,
          emote: '!',
        },
        { dir: 'up', duration: 0.95 },
        { duration: 1.2, dir: 'right' },
      ),
  )
  const sweep = curve([0, 875, 'out'], [2.25, -56, 'hold'], [duration, -56])
  return new Cutscene<Ink>(
    {
      at: 0,
      duration,
      enter: () => sfx('railway'),
      draw(c, f, t) {
        platform(c, 0, t, false, false)
        train ??= layer(carriageSide, 930, 138)
        c.drawImage(train, Math.round(sweep(t)), 98)
        tracks.forEach((track, i) => {
          const a = track.sample(t)
          drawWalker(c, i, a, t, false, a.elevation)
          if (a.emote) {
            const p = new Pixel(c)
            const y = a.y - a.elevation - 79
            p.oval(a.x, y, 12, 16, ink)
            p.oval(a.x, y, 10, 14, white)
            p.rect(a.x - 2, y + 13, 4, 5, white)
            text(c, a.emote, a.x, y, 24, rose)
          }
        })
        border(c, Math.max(1 - f * 9, f * 8 - 7))
      },
    },
    {
      at: 1.05,
      duration: 2,
      enter: () => sfx('bellHigh'),
      draw(c, f) {
        c.save()
        c.globalAlpha = Math.min(1, f * 4, (1 - f) * 8)
        text(c, g.i18n.t('scene.arrive'), 384, 408, 24, white)
        c.restore()
      },
    },
  )
}

function ring(id: string) {
  const ice = id === 'crack',
    high = id === 'high',
    color = ice ? '#b5feff' : high ? aqua : warm
  return new Cutscene<Ink>({
    at: 0,
    duration: ice ? 1.2 : 0.66,
    enter: () => sfx(ice ? 'freeze' : high ? 'bellHigh' : 'bellLow'),
    draw(c, f) {
      const p = new Pixel(c)
      const r = 18 + f * 112
      c.save()
      c.globalAlpha = 1 - f
      p.glow(384, 216, r, color, 0.6)
      for (let j = 0; j < 12; j++) {
        const rad = (j * Math.PI) / 6 + f
        const dx = Math.sin(rad),
          dy = Math.cos(rad)
        p.star(384 + r * dx, 216 + r * dy, Math.round(3 + 8 * f), color)
        if (ice) p.line(384 + dx * r, 216 + dy * r, 384 + dx * r * 1.7, 216 + dy * r * 1.7, color)
      }
      c.restore()
    },
  })
}

function debut(g: Game) {
  const rise = curve([0, -154, 'in'], [0.72, 197, 'out'], [0.89, 157, 'in'], [1.03, 184], [2.7, 184])
  return new Cutscene<Ink>(
    {
      at: 0,
      duration: 2.65,
      enter: () => sfx('notice'),
      draw(c, f, t) {
        const p = new Pixel(c)
        c.fillStyle = ink
        c.fillRect(0, 0, 768, 432)
        const shift = Math.round(115 * Math.sin(f * 8) * (1 - f) ** 3)
        for (let i = 0; i < 2; i++) {
          const aim = 384 + (i ? 1 : -1) * shift
          const source = i ? 580 : 188
          for (let j = 0; j < 350; j += 2) {
            const w = 11 + j * 0.27
            p.rect(source + ((aim - source) * j) / 350 - w, j, 2 * w, 2, i ? '#625be02e' : '#fd387331')
          }
        }
        p.oval(384, 312, 120, 12, indigo)
        p.glow(384, 228, 172, '#dc3256', 0.28)
        for (let j = 0; j < 5; j++) {
          const y = 144 + j * 22
          for (let x = 0; x < 768; x += 4)
            p.rect(x, y + Math.sin(x * 0.023 + t * 4) * 19, 4, 2, '#715382')
        }
        drawMaestro(c, 384, rise(t), t, 0, false, t > 1)
        border(c, Math.max(0, f * 6 - 5))
      },
    },
    {
      at: 0.72,
      duration: 1.73,
      enter: () => sfx('critical'),
      draw(c, f) {
        c.save()
        c.globalAlpha = Math.min(1, (1 - f) * 7)
        text(c, g.i18n.t('scene.baton'), 384, 360, 36, white)
        if (f < 0.13) {
          c.globalAlpha = 0.8 - f * 6
          c.fillStyle = 'white'
          c.fillRect(0, 0, 768, 432)
        }
        c.restore()
      },
    },
  )
}

function finale(id: string, g: Game) {
  const group = id === 'choir',
    frozen = id === 'snow',
    dark = id === 'railDark'
  const special = group && !g.world.has('overture')
  const duration = special ? 2.15 : 3.8
  const cue: Cue = frozen ? 'freeze' : dark ? 'door' : group ? 'win' : 'bellHigh'
  const tracks = [0, 1, 2].map(
    (i) =>
      new ActorTrack(
        { x: 224 - 52 * i, y: 309, dir: 'right' },
        { duration: 0.1 + i * 0.09 },
        { duration: 1.2, to: { x: 370 - 56 * i, y: 325 } },
        { dir: group ? 'down' : 'right', duration: 0.28, jump: group ? 24 : 0, pace: 'slide' },
        { dir: 'down', duration: 2.5 },
      ),
  )
  const title = 'map.' + (frozen ? 'ice' : dark ? 'stop' : group ? 'choir' : 'ride')
  return new Cutscene<Ink>({
    at: 0,
    duration,
    enter: () => sfx(cue),
    draw(c, f, t) {
      carriage(c, 0, t, frozen || dark)
      const p = new Pixel(c)
      if (frozen || dark) {
        c.fillStyle = frozen ? '#19396ed1' : '#13091db3'
        c.fillRect(0, 0, 768, 432)
      }
      if (!dark && !special) drawMaestro(c, 573, 225, frozen ? 0 : t, 100, frozen)
      if (frozen) {
        p.rect(489, 113, 170, 185, '#67d4f579')
        p.rect(489, 113, 170, 5, '#a3faff')
        p.rect(489, 113, 4, 185, '#dfffff')
        p.rect(655, 113, 4, 185, '#68cafa')
        for (let j = 0; j < 8; j++) p.line(495, 222 + j, 595, 120 + j, '#cffaff70')
        p.line(528, 295, 652, 171, '#eefeff')
        p.star(509, 132, 10, '#dcfbff')
        p.oval(572, 302, 100, 8, '#88fff7')
      }
      if (group) {
        c.save()
        c.translate(472, 289 + Math.sin(t * 7) * 10)
        c.scale(1.8, 1.8)
        drawSniplet(c, t, { friendly: true, speak: true })
        c.restore()
        for (let j = 0; j < 15; j++)
          p.star(
            440 + 130 * Math.sin(j * 7 + 2 * t),
            137 + 42 * Math.cos(j + t * 3),
            3,
            j % 2 ? rose : aqua,
          )
      }
      tracks.forEach((track, i) => {
        const a = track.sample(t)
        drawWalker(c, i, a, t, false, a.elevation)
      })
      if (frozen)
        for (let i = 0; i < 80; i++)
          p.star((i * 47 + 27 * t) % 768, (i * 89 + 51 * t) % 390, 1, '#a5ffff')
      border(c, Math.max(0, 1 - f * 9, f * 7 - 6))
      if (!special && t > 1.35 && f < 0.92) text(c, g.i18n.t(title), 384, 409, 24, white)
    },
  })
}

/** @brief 同一演出键对应一个新时间线，不在地图上保存活动音效或绘图回调。 */
export function railScene(id: string, g: Game) {
  if (id === 'arrive') return arrival(g)
  if (['low', 'high', 'crack'].includes(id)) return ring(id)
  if (id === 'baton') return debut(g)
  if (['snow', 'dawn', 'choir', 'railDark'].includes(id)) return finale(id, g)
}
