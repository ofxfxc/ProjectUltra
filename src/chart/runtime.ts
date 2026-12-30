/** @file 将可编辑的发射、战斗框和心形编译为标准 Pattern。源工程可单独复用，播放时不依赖 DOM。 */
import { regularOutline, type Arena, type Pattern } from '../engine/index.ts'
import { pictureKind, markPicture } from './image.ts'
import { readChart } from './read.ts'
import { ChartClock } from './clock.ts'
import { perform, type Played } from './events.ts'
import { origin, radians, shotAt } from './aim.ts'
import type { Chart, Cue } from './model.ts'
import type { Entry } from './queue.ts'

/** @brief 合奏时由领奏决定空间和能力，所有人仍有各自的子弹、时钟与标记。 */
export interface ChartOptions {
  damage: number
  round: number
  actor?: string
  wave?: number
  mirror?: boolean
  lead?: boolean
}

function execute(a: Arena, clock: ChartClock, o: ChartOptions, row: Entry, c: Cue): Played {
  switch (c.kind) {
    case 'fire': {
      const center = origin(c, row.part, a.box, a.soul, row.impact, o.mirror)
      const watch = clock.watch(c.id)
      if (c.image) Object.freeze(c.image)
      let count = 0
      for (let i = 0; i < c.count && !a.scope.disposed; i++) {
        const shot = shotAt(a, c, center, i, o.damage)
        if (watch?.contacts.length) shot.onEvent = (e, b) => clock.touch(watch.contacts, e, b)
        if (c.image) shot.brush = pictureKind
        const b = a.emit(shot)
        if (c.image && b.id) markPicture(b, c.image)
        if (b.id) count++
        if (watch?.timed.length) clock.arm(c, b, watch.timed)
      }
      return count === c.count ? 'applied' : count ? 'partial' : 'blocked'
    }
    case 'frame': {
      const left = c.cx - c.w / 2,
        top = c.cy - c.h / 2
      if (
        !a.reshape(
          { left, right: left + c.w, top, bottom: top + c.h, rotation: c.rotation * radians },
          c.duration / 1000,
        )
      )
        return 'blocked'
      return a.morph(c.sides ? regularOutline(c.sides) : undefined, c.duration / 1000)
        ? 'applied'
        : 'partial'
    }
    case 'heart':
      if (!a.setMode(c.mode)) return 'blocked'
      if (a.mode === 'gravity' && c.mode === 'gravity') a.soul.redirect(c.pull, c.impulse)
      return 'applied'
    case 'mark':
      // 实际声音和剧情写入由宿主订阅 user:pier.cued。在验收回放和拖动预览里不会触碰存档。
      return 'applied'
  }
}

/** @brief 即使复用同一个 Pattern，多次试跑和多个发射来源也不会共享执行进度。 */
export function chartPattern(input: Chart, options: ChartOptions): Pattern {
  const chart = readChart(input)
  const o = { ...options }
  if (!Number.isFinite(o.damage) || o.damage < 0) throw RangeError('chart.damage')
  if (!Number.isSafeInteger(o.round)) throw RangeError('chart.round')
  const running = new WeakMap<Arena, Map<number, (time: number, dt: number) => void>>()
  return (arena, dt) => {
    let actors = running.get(arena)
    if (!actors) running.set(arena, (actors = new Map()))
    const source = arena.source ?? -1
    let play = actors.get(source)
    if (!play) {
      const clock = new ChartClock(chart, o.round, o.actor ?? String(source), o.lead !== false)
      const act = (row: Entry) =>
        perform(arena, row, (c) => execute(arena, clock, o, row, c), o.wave, o.actor)
      play = (time, step) => clock.step(time, step, act)
      actors.set(source, play)
    }
    play(arena.time, dt)
  }
}
