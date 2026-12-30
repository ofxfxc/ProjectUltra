/** @file 灯塔窗口看出去的最后一班船。每个运动轨迹只依赖局部时间，快进或倒带不会重复投放物件。 */
import { clamp } from '../../engine/arena/geometry.ts'
import { Cutscene, type Game } from '../../engine/index.ts'
import { Pixel, facet } from '../../kit/art/pixel.ts'
import { text, type Ink } from '../../player/paint.ts'
import { playEffect, sfx } from '../../player/audio.ts'
import { horizon } from './horizon.ts'
import { views } from './layout.ts'
import { gold, gull, ink, mint, navy, orange, paper, pink, red, sky, steel, white } from './figures.ts'

/** @brief 三角纸帆。先折起两端，再将上层推成船帆。 */
function launch(p: Pixel, fold: number, stain: boolean, t: number) {
  const height = Math.floor(7 + fold * 31),
    dy = Math.floor(6 - 6 * fold)
  const radius = Math.round(31 + fold * 12)
  const c = p.c
  c.save()
  c.translate(0, dy)
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1
    const n = (i * 0.291 + t * 1.2) % 1
    p.rect(side * (14 + n * 47) + n * 10, 1 + n * 7, 1 + 5 * (1 - n), 1, n > 0.65 ? sky : paper)
  }
  p.oval(0, 1, 26, 3, '#39265aa0')
  const keel = 10 + fold * 11
  facet(p, ink, [-radius, -keel], [radius, -keel], [22, 0], [-21, 0])
  facet(p, paper, [-radius + 3, -keel + 1], [radius - 3, -keel + 1], [21, -1], [-20, -1])
  facet(p, sky, [radius - 4, -keel + 1], [21, -1], [-20, -1], [-13, -keel + 1])
  facet(p, gold, [-radius + 3, -keel + 1], [-11, -keel + 1], [17, -1], [-20, -1])
  facet(p, white, [-radius + 6, -keel + 2], [radius - 5, -keel + 2], [0, -3])
  facet(p, ink, [-23, -keel + 1], [4, -keel - height], [26, -keel + 1])
  facet(p, paper, [-21, -keel], [4, -keel - height + 3], [24, -keel])
  facet(p, white, [-20, -keel], [4, -keel - height + 3], [2, -keel])
  facet(p, gold, [3, -keel], [4, -keel - height + 5], [12, -keel])
  facet(p, red, [5, -keel - height + 2], [17, -keel - height + 5], [6, -keel - height + 9])
  p.line(-11, -keel + 1, 0, -3, orange)
  p.line(0, -3, 13, -keel + 1, orange)
  p.oval(0, -8, 4, 4, red)
  p.star(-1, -9, 1, pink)
  if (stain) {
    for (let i = 0; i < 7; i++) p.oval(i * 2 - 19, -keel + 5 + (i % 2) * 2, 3, (i % 3) + 1, navy)
    p.rect(-9, -keel + 8, 2, 6, navy)
    p.line(-2, -keel - 6, 9, -keel - 8, steel)
  }
  c.restore()
}

function windowFrame(p: Pixel) {
  for (const flip of [0, 1]) {
    const c = p.c
    c.save()
    if (flip) {
      c.translate(384, 0)
      c.scale(-1, 1)
    }
    for (let i = 0; i < 3; i++) {
      const l = 17 - i * 3
      facet(
        p,
        [gold, '#804058', ink][i],
        [0, 0],
        [70 - i * 8, 0],
        [l, 54],
        [l, 160],
        [58 - i * 7, 183],
        [0, 201],
      )
      p.line(0, 76, l, 76, navy)
      p.rect(l - 2, 82 + i * 7, 1, 11, pink)
    }
    p.rect(0, 160, 27, 21, ink)
    p.rect(0, 160, 27, 3, '#73385a')
    p.rect(6, 163, 3, 18, navy)
    p.line(27, 160, 27, 176, orange)
    p.line(31, 177, 86, 177, orange)
    c.restore()
  }
  p.rect(0, 0, 384, 16, ink)
  p.rect(0, 16, 384, 1, '#5e2d54')
  p.rect(0, 178, 384, 40, ink)
  p.rect(0, 179, 384, 3, navy)
  p.rect(32, 179, 320, 1, '#82485d')
}

function vignette(c: Ink, t: number, held: boolean, stain: boolean) {
  const n = clamp((t - 0.48) / 1.1, 0, 1),
    fold = n * n * (3 - 2 * n)
  const progress = clamp((t - 1.44) / 4, 0, 1)
  const speed = progress * progress * (3 - 2 * progress)
  const p = new Pixel(c)
  horizon(c, { ...views.pier, yaw: -0.35 + speed * 0.43, tilt: 0.84 + 0.258 * speed }, t)
  c.save()
  c.scale(2, 2)
  const x = Math.round(252 - 156 * speed)
  const y = Math.round(154 - 41 * speed + Math.sin(t * 3.5) * 1.65)
  const scale = 1 - speed * 0.66
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  launch(p, fold, stain, t)
  c.restore()
  // 鸥从右侧掠过船舷。未寄信时会扑回窗沿。
  const k = clamp((t - 1.72) / 2.52, 0, 1)
  const turn = held && k > 0.34
  const path = held ? Math.sin(k * Math.PI) * 173 : k * 113
  c.save()
  c.translate(
    Math.round(339 - 76 * fold - path),
    Math.round(88 - 33 * Math.sin(t * 0.94) + k * 3 + (held ? 31 : 0) * k),
  )
  const size = 1.54 - (held ? 0.15 : 0.84) * k
  c.scale(turn ? size : -size, size)
  gull(p, Math.sin(t * 9.5) * (1 - 0.7 * k), false, t % 3.1 < 0.09)
  if (stain) p.line(-4, 2, -6, -2, steel)
  c.restore()
  windowFrame(p)
  if (held) {
    facet(p, paper, [255, 182], [302, 171], [322, 180], [274, 191])
    p.line(256, 182, 301, 185, pink)
    p.line(301, 185, 302, 171, pink)
    p.oval(298, 183, 4, 3, red)
    p.star(297, 182, 1, white)
  }
  c.restore()
}

/** @brief 结局从地图提交过的状态推导。自定义主题可替换这一段或仅替换字幕。 */
export function postflight(game: Game) {
  const sent = game.world.has('tide.sent')
  const stain = game.world.has('tide.missed')
  const held = !stain && !sent
  const duration = 5.8
  return new Cutscene<Ink>(
    {
      at: 0,
      duration,
      enter() {
        sfx('bellLow')
      },
      draw(c, f, t) {
        c.save()
        c.globalAlpha = Math.min(1, f * 11, (1 - f) * 10)
        c.imageSmoothingEnabled = false
        vignette(c, t, held, stain)
        c.restore()
      },
    },
    {
      at: 0.6,
      duration: 1.5,
      enter() {
        playEffect([
          ['noise', 420, 5200, 0.46, 0.05, 0, 0.32],
          ['noise', 3200, 740, 0.52, 0.061, 0.33, -0.41],
        ])
      },
    },
    {
      at: 1.69,
      duration: 3.68,
      enter() {
        playEffect([
          ['triangle', 186, 184, 1.48, 0.105, 0, -0.5, 0.26],
          ['sine', 278, 276, 1.46, 0.064, 0.06, -0.4, 0.29],
          ['noise', 155, 113, 1.5, 0.071],
        ])
      },
      draw(c, f) {
        c.save()
        c.globalAlpha = Math.min(1, f * 6, (1 - f) * 6)
        text(
          c,
          game.i18n.t(held ? 'tide.held' : sent ? 'tide.carried' : 'tide.smudged'),
          384,
          396,
          25,
          stain ? sky : held ? gold : mint,
          'center',
          540,
        )
        c.restore()
      },
    },
  )
}
