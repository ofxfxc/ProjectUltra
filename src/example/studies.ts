/** @file 节拍长的练习曲。波次均可在训练页独立使用。 */
import { beam, continuousGraze, sequence, type RailMap, type WaveFactory } from '../engine/index.ts'

import { springs } from './railway/springs.ts'
import { lift } from './railway/platforms.ts'
import { syncopation } from './railway/syncopation.ts'

const center = { x: 384, y: 132 }
const box = { left: 244, right: 524, top: 42, bottom: 222 }
const base = { box, grazeRules: continuousGraze, radius: 5, duration: 6, invincibility: 0.85 }

/** @brief 拍点。蓝障碍可突进击碎，粉色弹可弹反，白色音符必须绕过。 */
export const downbeat: WaveFactory = () => ({
  ...base,
  mode: 'dash',
  duration: 7.4,
  pattern: sequence(
    {
      at: 0,
      repeat: 5,
      interval: 1.26,
      fire(a, i) {
        if (i % 2 === 0)
          a.emit({
            x: box.right + 5,
            y: 132,
            dx: -131,
            dy: 0,
            shape: { type: 'rect', width: 10, height: 182 },
            dash: 'break',
            damage: 10,
          })
        else
          a.emit({ x: box.right + 12, y: a.y, dx: -163, dy: 0, radius: 12, dash: 'parry', damage: 13 })
      },
    },
    {
      at: 0.48,
      repeat: 5,
      interval: 1.26,
      fire(a, i) {
        for (let j = 0; j < 3; j++) {
          if (i % 3 === j) continue
          a.emit({ x: box.right + 8, y: 72 + j * 60, dx: -126, dy: 0, radius: 8, damage: 9 })
        }
      },
    },
  ),
})

/** @brief 回响。八个方向依次来弹，双色弹需要二次防御。 */
export const counterpoint: WaveFactory = () => ({
  ...base,
  mode: 'guard',
  guardSides: 8,
  duration: 8,
  pattern: sequence({
    at: 0.15,
    repeat: 9,
    interval: 0.8,
    fire(a, i) {
      const angle = (Math.PI * [0, 4, 2, 6, 1, 5, 3, 7, 0][i]) / 4
      const u = Math.cos(angle),
        v = Math.sin(angle)
      const distance = Math.min(138 / (Math.abs(u) || 0.001), 86 / (Math.abs(v) || 0.001))
      a.emit({
        x: a.x + distance * u,
        y: a.y + distance * v,
        dx: -u * distance * 1.55,
        dy: -v * distance * 1.55,
        radius: 8,
        blocks: i === 3 || i === 8 ? 2 : 1,
        damage: 11,
      })
    },
  }),
})

/** @brief 破拍。瞄准蓝色音栓，长按蓄力可以一次击碎大目标。 */
export const targets: WaveFactory = () => ({
  ...base,
  mode: 'shot',
  start: { x: 290, y: 132 },
  duration: 7,
  pattern: sequence(
    {
      at: 0,
      repeat: 7,
      interval: 0.77,
      fire(a, i) {
        a.emit({
          x: box.right + 12,
          y: 132 + Math.round(Math.sin(i * 1.9) * 56),
          dx: -92,
          dy: 0,
          durability: i % 3 === 0 ? 4 : 1,
          radius: i % 3 === 0 ? 15 : 9,
          damage: 12,
        })
      },
    },
    {
      at: 0.6,
      repeat: 6,
      interval: 0.84,
      fire(a, i) {
        a.emit({ x: box.right + 10, y: i % 2 ? 65 : 200, dx: -139, dy: 0, radius: 5, damage: 8 })
      },
    },
  ),
})

/** @brief 余光。紫色音符要提前照亮，若等到接触就会受伤。 */
export const illumination: WaveFactory = () => ({
  ...base,
  mode: 'light',
  pattern: sequence({
    at: 0.07,
    repeat: 12,
    interval: 0.39,
    fire(a, i) {
      const rad = i * 2.4
      const dx = 108 * Math.cos(rad),
        dy = 81 * Math.sin(rad)
      const aim = Math.atan2(a.y - center.y - dy, a.x - center.x - dx)
      const light = i % 4 !== 2
      a.emit({
        x: center.x + dx,
        y: center.y + dy,
        dx: 68 * Math.cos(aim),
        dy: 68 * Math.sin(aim),
        radius: light ? 9 : 5,
        exposure: light ? 0.32 : undefined,
        damage: 8,
      })
    },
  }),
})

/** @brief 三条谱线。亮色短柱在三条轨道间交错。 */
export const rails: WaveFactory = () => ({
  ...base,
  mode: 'rail',
  lanes: 3,
  duration: 7.3,
  pattern: sequence({
    at: 0,
    repeat: 7,
    interval: 0.78,
    fire(a, i) {
      for (let lane = 0; lane < 3; lane++) {
        if (lane === [0, 1, 2, 1, 0, 1, 2][i]) continue
        const { y } = a.soul.rails.point(a.box, lane, a.radius)
        a.emit({
          x: box.right + 5,
          y,
          dx: -124,
          dy: 0,
          damage: 10,
          shape: { type: 'rect', width: 10, height: 24 },
        })
      }
    },
  }),
})

const graph: RailMap = {
  nodes: [
    { x: 0.1, y: 0.5 },
    { x: 0.5, y: 0.12 },
    { x: 0.5, y: 0.5 },
    { x: 0.5, y: 0.88 },
    { x: 0.9, y: 0.5 },
  ],
  edges: [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 2],
    [2, 3],
    [1, 4],
    [2, 4],
    [3, 4],
  ],
  start: 2,
}

/** @brief 切分。穿过分叉点避开依次锁定当前位置的预警激光。 */
export const crossroads: WaveFactory = () => ({
  ...base,
  mode: 'rail',
  rails: graph,
  pattern: sequence({
    at: 0.23,
    repeat: 5,
    interval: 1.06,
    fire(a, i) {
      a.emit({
        x: a.x,
        y: a.y,
        dx: 0,
        dy: 0,
        radius: 6,
        shape: { type: 'capsule', length: 490 },
        angle: i % 2 === 0 ? Math.PI / 2 : 0,
        warning: 0.72,
        lifetime: 0.94,
        persistent: true,
        damage: 9,
      })
    },
  }),
})

/** @brief 翻面。每隔两拍重新指定重力的方向。 */
export const reversal: WaveFactory = () => ({
  ...base,
  mode: 'gravity',
  duration: 7,
  pattern: sequence(
    {
      at: 0.45,
      repeat: 4,
      interval: 1.55,
      fire(a, i) {
        a.soul.redirect((['up', 'right', 'down', 'left'] as const)[i], 460)
      },
    },
    {
      at: 1,
      repeat: 4,
      interval: 1.55,
      fire(a, i) {
        const along = i % 2 === 0
        const x = along ? 384 : [0, 514, 0, 254][i]
        const y = along ? (i === 0 ? 52 : 212) : 132
        beam(a, {
          from: { x: along ? box.left : x, y: along ? y : box.top },
          to: { x: along ? box.right : x, y: along ? y : box.bottom },
          width: 12,
          warning: 0.53,
          active: 0.19,
          shot: { damage: 9 },
        })
      },
    },
  ),
})

/** @brief 休止。青色脉冲时保持静止，橙色脉冲时移动。 */
export const rests: WaveFactory = () => ({
  ...base,
  duration: 6.4,
  pattern: sequence({
    at: 0,
    repeat: 6,
    interval: 1.03,
    fire(a, i) {
      a.emit({
        ...center,
        dx: 0,
        dy: 0,
        rule: i % 2 ? 'still' : 'moving',
        damage: 9,
        kind: 'pulse',
        shape: { type: 'rect', width: 280, height: 180 },
        warning: 0.75,
        lifetime: 0.92,
        persistent: true,
        graze: false,
      })
    },
  }),
})

/** @brief 变奏。变形战场与主动形态切换，前半自由移动，后半持盾。 */
export const bridge: WaveFactory = () => ({
  ...base,
  duration: 7.2,
  pattern: sequence(
    {
      at: 0,
      fire: (a) =>
        a.reshape({ left: 300, right: 468, top: 65, bottom: 199, rotation: Math.PI * 0.25 }, 1.8),
    },
    {
      at: 0,
      repeat: 7,
      interval: 0.42,
      fire(a, i) {
        const b = a.box
        a.emit({
          x: a.x,
          y: b.top + 6,
          dx: i % 2 ? 12 : -12,
          dy: 140,
          radius: 7,
          damage: 9,
          lifetime: 1.2,
        })
      },
    },
    { at: 2.4, fire: (a) => a.reshape({ ...box, rotation: 0 }, 1.3) },
    { at: 3.8, fire: (a) => a.setMode('guard') },
    {
      at: 4.05,
      repeat: 4,
      interval: 0.67,
      fire(a, i) {
        const rad = (i * Math.PI) / 2,
          u = Math.cos(rad),
          v = Math.sin(rad)
        a.emit({ x: 384 + u * 100, y: 132 + v * 100, dx: -u * 145, dy: -v * 145, damage: 10, radius: 7 })
      },
    },
  ),
})

/** @brief 可直接用于独立测试和首领战的练习曲集合。 */
export const studies: WaveFactory[] = [
  downbeat,
  counterpoint,
  targets,
  illumination,
  rails,
  crossroads,
  reversal,
  rests,
  bridge,
  syncopation,
  lift,
  springs,
]
