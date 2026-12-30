/** @file 从八拍时间表生成引擎原生弹幕。预览和正式战斗共用本文件。 */
import {
  continuousGraze,
  sequence,
  type Arena,
  type Shot,
  type WaveFactory,
} from '../../engine/index.ts'
import type { Part } from './members.ts'
import type { Score, Brush } from './draft.ts'

const box = { left: 266, right: 502, top: 40, bottom: 232 }
const cx = (box.left + box.right) / 2,
  cy = (box.top + box.bottom) / 2
const rules = { o: 'always', b: 'moving', a: 'still', '+': 'heal', '*': 'tp' } as const

function path(w: Score, row: number) {
  if (w.mode === 'guard') {
    const angle = (row * Math.PI) / 4 - Math.PI / 2,
      x = Math.cos(angle),
      y = Math.sin(angle)
    return { x: cx + x * 87, y: cy + y * 87, dx: -w.speed * x, dy: -w.speed * y }
  }
  // 轨道用灵魂中心的可达宽度，行距与 Rails.point 的 8 轨等距坐标一致。
  const y =
    w.mode === 'rail'
      ? box.top + 4 + ((row + 1) * (box.bottom - box.top - 8)) / 9
      : box.top + 12 + row * 24
  return { x: box.right, y, dx: -w.speed, dy: 0 }
}
function launch(a: Arena, w: Score, column: number, row: number, mark: Brush, part?: Part) {
  if (mark === '.') return
  const at = path(w, (row + (part?.shift ?? 0)) % 8)
  if (part?.direction === 'left') {
    at.x = cx * 2 - at.x
    at.dx = -at.dx
  }
  const shot: Shot = {
    ...at,
    trace: `score/${column}/${row}`,
    radius: w.mode === 'guard' ? 6 : 8.5,
    damage: w.damage,
    rule: rules[mark],
  }
  if (mark !== '+' && mark !== '*') {
    if (w.mode === 'shot') shot.durability = 1
    if (w.mode === 'dash') shot.dash = 'parry'
    if (w.mode === 'light') {
      shot.exposure = 0.095
      shot.reward = 0
      shot.onEvent = (e, b, arena) => {
        if (e.kind === 'purify')
          arena.emit({
            x: b.x,
            y: b.y,
            dx: part?.direction === 'left' ? 18 : -18,
            dy: 0,
            rule: 'tp',
            reward: 4,
            radius: 7,
            lifetime: 1.6,
          })
      }
    }
  }
  a.emit(shot)
}

/** @brief 按列发射。最后一列穿过战斗框后才收场，给初学者留出反应时间。 */
export function scoreWave(w: Score, part?: Part): WaveFactory {
  const interval = w.beat / 1000
  const lead = 0.36
  const last = lead + (w.columns.length - 1) * interval
  const duration = last + (w.mode === 'guard' ? 125 : 252) / w.speed + 0.15
  return () => ({
    box,
    duration,
    mode: w.mode,
    lanes: 8,
    guardSides: 8,
    grazeRules: continuousGraze,
    jumpWindow: 0.09,
    shortHop: true,
    pattern: sequence({
      at: lead,
      interval,
      repeat: w.columns.length,
      fire(a, col) {
        if (w.tilt) {
          const degrees = col === 7 ? 0 : Math.sin(((col + 1) * Math.PI) / 4) * w.tilt
          a.reshape({ rotation: (degrees * Math.PI) / 180 }, interval)
        }
        for (const [row, mark] of Array.from(w.columns[col]).entries())
          launch(a, w, col, row, mark as Brush, part)
      },
    }),
  })
}
