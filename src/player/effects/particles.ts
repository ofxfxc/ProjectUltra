/** @file 使用场景当前坐标系绘制粒子。出生和生命周期只在逻辑步推进。 */
import type { Particle, Particles } from '../../engine/index.ts'
import { layers } from '../layers.ts'
import { glint, type Ink } from '../paint.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'

/** @brief 返回 true 接管本粒子。progress 从 0 增至 1。 */
export type ParticlePainter<T = unknown> = (
  c: Ink,
  p: Readonly<Particle<T>>,
  progress: number,
) => boolean

function basic(c: Ink, p: Particle, t: number) {
  const alpha = c.globalAlpha
  c.globalAlpha = alpha * Math.min(1, Math.max(0, p.alpha * (1 - t * t)))
  const x = Math.round(p.x),
    y = Math.round(p.y),
    s = Math.max(1, Math.round(p.size))
  if (p.kind === 'star') glint(c, x, y, s, p.color)
  else {
    c.fillStyle = p.color
    if (p.angle || p.kind === 'streak') {
      c.save()
      c.translate(x, y)
      c.rotate(p.angle)
      c.fillRect(-Math.floor(s / 2), 0, s, p.kind === 'streak' ? 1 : s)
      c.restore()
    } else c.fillRect(x - Math.floor(s / 2), y - Math.floor(s / 2), s, s)
  }
  c.globalAlpha = alpha
}

/** @brief 默认支持 point、star、streak，像素取整，不调用脚本的 update。 */
export function drawParticles<T>(c: Ink, field: Particles<T>, paint?: ParticlePainter<T>) {
  const events = field.scope.events,
    custom = layers.particle.active(events)
  const sprite = (p: Particle<T>, progress: number) => {
    if (paint) {
      c.save()
      try {
        const done = paint(c, p, progress)
        synchronous(done)
        if (done) return
      } catch (error) {
        events.diagnostics.fault('particle:draw', field.name, error, field.scope.owner)
        paint = undefined
      } finally {
        c.restore()
      }
    }
    basic(c, p, progress)
  }
  c.save()
  try {
    for (const p of field.items) {
      if (!p.alive || p.size <= 0) continue
      const progress = p.age / p.lifetime
      if (custom) layers.particle.draw(events, { c, particle: p, progress }, () => sprite(p, progress))
      else sprite(p, progress)
    }
  } finally {
    c.restore()
  }
}
