/** @file 起始图样与短篇范例的示范操作。只生成输入，不能改变战场。 */
import { WaveRun, type Project } from '../engine/index.ts'
import { moonScores } from './examples/moon.ts'
import { bellScores } from './examples/bell.ts'
import { notation } from './recording.ts'
import { preset } from './defaults.ts'
import type { Score } from './project/draft.ts'

const bell = bellScores().map(notation)
const examples = new Set([...bell, ...moonScores().map(notation)])

/** @brief 只有与预设或范例完全一致的波次才展示内置示范。 */
export function original(w: Score) {
  const key = notation(w)
  return key === notation(preset(w.mode)) || examples.has(key)
}

/** @brief 每个操作都通过 WaveRun 的公开录制路径生成，可在编辑器中暂停检查和接手。 */
export function demonstration(project: Project, index: number, score?: Score) {
  const run = new WaveRun(project, 'dusk', index)
  try {
    if (score && notation(score) === bell[0]) {
      const up = new Set(['up']),
        down = new Set(['down'])
      while (!run.done) {
        const f = run.frames
        run.step(f >= 58 && f < 72 ? up : f >= 84 && f < 98 ? down : undefined)
      }
    } else perform(run)
    const tape = run.tape()
    if (!tape || run.hits || run.arena.remaining) throw Error('demo')
    return tape
  } finally {
    run.dispose()
  }
}

function perform(run: WaveRun) {
  const a = run.arena
  while (!run.done) {
    const keys = new Set<string>()
    const next = a.bullets
      .filter((b) => b.x > a.x - 12 && b.rule !== 'tp' && b.rule !== 'heal')
      .sort((l, r) => l.x - r.x)
    switch (a.mode) {
      case 'guard': {
        const b = a.bullets[0]
        if (b) {
          if (Math.abs(a.x - b.x) > 1) keys.add(b.x > a.x ? 'right' : 'left')
          if (Math.abs(a.y - b.y) > 1) keys.add(b.y > a.y ? 'down' : 'up')
        }
        break
      }
      case 'dash':
        if (next.some((b) => Math.abs(b.y - a.y) < 16 && b.x - a.x < 58)) keys.add('ok')
        break
      case 'gravity':
        if (next.some((b) => b.y >= 183 && b.x - a.x < 60)) keys.add('ok')
        break
      case 'light':
        keys.add('ok')
        break
      case 'shot':
        if (run.frames < 43 || (run.frames > 50 && run.frames % 12 === 1)) keys.add('ok')
        if (a.y > 125) keys.add('up')
        break
      case 'free':
      case 'rail': {
        const col = next.length ? Math.floor((next[0].id - 1) / 5) : 0
        // 自由形态故意贴着上方弹体内圈经过。轨道形态走缺口中央。
        const y =
          a.mode === 'free'
            ? 22 + 24 * [3, 4, 5, 4, 3, 2, 3, 4][col]
            : a.soul.rails.point(a.box, [4, 3, 2, 1, 2, 3, 4, 5][col], a.radius).y
        if (Math.abs(a.y - y) > 2) keys.add(y < a.y ? 'up' : 'down')
        break
      }
    }
    run.step(keys)
  }
}
