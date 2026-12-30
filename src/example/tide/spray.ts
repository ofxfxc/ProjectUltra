/** @file 小纸屑在地图横向和离地高度上运动。切换相机时重投影，暂停时不多走一步。 */
import { Particles, type GameScope, type Point, type World } from '../../engine/index.ts'
import { Pixel } from '../../kit/art/pixel.ts'
import type { Ink } from '../../player/paint.ts'
import type { PixelStage } from '../../player/space/stage.ts'
import { drawParticles } from '../../player/effects/particles.ts'
import { gold, mint, paper, pink, sky, white } from './figures.ts'
import { stand, stepPlate } from './layout.ts'
import { address } from './room.ts'
import { stamped } from './cast.ts'
import type { TideScene } from './scene.ts'

/** @brief 用 data 保留飞溅起点的纵深。x 为横向位置，y 为相对脚底的高度。 */
export function flecks(w: World, scope: GameScope) {
  const field = new Particles<number>(scope, {
    name: 'tide/flecks',
    capacity: 72,
    seed: 67,
    active: (phase) => phase === 'world',
  })
  const spread = (origin: Point, kind: 'bell' | 'mail' | 'fall' | 'leap') => {
    const note = kind === 'mail'
    const high = note || kind === 'bell'
    const colors = note
      ? [gold, pink, paper, white]
      : high
        ? [gold, mint, paper]
        : [mint, sky, paper, white]
    field.burst(high ? 24 : kind === 'leap' ? 6 : 11, (i, d) => {
      const sign = i % 2 === 0 ? 1 : -1
      return {
        x: origin.x + sign * (3 + 12 * d.roll()),
        data: origin.y,
        y: note ? 27 : 4,
        dx: sign * (15 + d.roll() * (high ? 82 : 53)),
        dy: (high ? 86 : 24) + d.roll() * (high ? 114 : 60),
        ay: -388,
        lifetime: high ? 0.52 + d.roll() * 0.42 : 0.17 + d.roll() * 0.22,
        size: high ? 2 + (i % 3) : 1 + (i % 2),
        kind: high && i % 3 === 0 ? 'star' : 'flurry',
        spin: sign * 6,
        color: colors[i % 4],
      }
    })
  }
  scope.on('platform:contact', ({ data }) => {
    if (w.has('tide.side')) spread(w.hero, data.kind === 'land' ? 'fall' : 'leap')
  })
  scope.on(
    'pickup:result',
    ({ data }) => {
      if (data.result === 'taken' && data.game.world === w) spread(address, 'mail')
    },
    { target: 'letter' },
  )
  scope.on(
    'animation:cue',
    ({ data }) => {
      if (data.cue === 'turn') spread(stepPlate, 'bell')
    },
    { target: 'tide-clock' },
  )
  return field
}

/** @brief 与地图角色用同一投影。调用画笔不会发事件或影响取信。 */
export function flurry(c: Ink, stage: PixelStage, scene: TideScene, fold: number) {
  const p = new Pixel(c)
  drawParticles(c, scene.flecks, (_, fleck, t) => {
    const at = stage.camera.project(stand({ x: fleck.x, y: fleck.data ?? 0 }, fold, fleck.y))
    if (at && fleck.y >= 0) {
      c.globalAlpha *= Math.min(1, fleck.alpha * (1 - t) * 2)
      const size = Math.max(1, Math.round(at.scale * fleck.size))
      if (fleck.kind === 'star') p.star(at.x, at.y, size, fleck.color)
      else
        p.rect(at.x, at.y, 1 + size, Math.ceil(Math.abs(Math.sin(fleck.angle)) * size) + 1, fleck.color)
    }
    return true
  })
  const rise = scene.works.pose.rise
  if (rise < 0.5) return
  const pos = stage.camera.project(stand(address, fold, 34 + rise * 1.5))
  if (!pos) return
  c.save()
  c.translate(Math.round(pos.x), Math.round(pos.y))
  c.globalAlpha *= Math.min(1, rise / 9)
  const s = pos.scale * (1.65 + rise / 76)
  c.scale(s, s)
  p.glow(0, -7, 27, gold, 0.5)
  stamped(p, true)
  c.restore()
}
