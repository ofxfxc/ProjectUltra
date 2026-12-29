/** @file 接线台的两条独立线路。每场只共享一个战场，离场一方会留下完整的通道。 */
import { continuousGraze, sequence, type WaveFactory } from '../../engine/index.ts'

const box = { left: 244, right: 524, top: 40, bottom: 224 }
const base = { box, grazeRules: continuousGraze, radius: 5, invincibility: 0.82 }
const vertical = [3, 6, 8, 4, 2, 6]
const horizontal = [4, 2, 4, 5, 2, 3]

/** @brief 钟尾从上方投下铜铃，绕开亮带中的空隙。碰撞形状与金属外缘吻合。 */
export const bells: WaveFactory = () => ({
  ...base,
  duration: 7.45,
  pattern: sequence({
    at: 0.05,
    repeat: vertical.length,
    interval: 1.12,
    fire(a, i) {
      for (let lane = 0; lane <= 10; lane++) {
        if (Math.abs(lane - vertical[i]) <= 1) continue
        a.emit({
          x: 254 + 26 * lane,
          y: 49,
          dx: 0,
          dy: 0,
          kind: 'clapper',
          angle: 0,
          radius: 9,
          warning: 0.38,
          damage: 9,
          tick(b) {
            if (b.age < b.warning) return
            b.dy = 161
            b.tick = undefined
          },
        })
      }
    },
  }),
})

/** @brief 索影从左右交替投出插头。仅沿横向移动，组合时与来电铃交织。 */
export const plugs: WaveFactory = () => ({
  ...base,
  duration: 7.45,
  pattern: sequence({
    at: 0.14,
    repeat: horizontal.length,
    interval: 1.12,
    fire(a, i) {
      const left = i % 2 === 1
      for (let lane = 0; lane <= 6; lane++) {
        if (Math.abs(lane - horizontal[i]) <= 1) continue
        a.emit({
          x: left ? 254 : 514,
          y: 54 + 26 * lane,
          dx: 0,
          dy: 0,
          kind: 'jack',
          angle: left ? 0 : Math.PI,
          radius: 8,
          warning: 0.32,
          damage: 8,
          tick(b) {
            if (b.age < b.warning) return
            b.dx = left ? 197 : -197
            b.tick = undefined
          },
        })
      }
    },
  }),
})

/** @brief 防守回合互相填补对方的休止。由铜铃所在的线路带动整个接线盘旋转。 */
function answer(clockwise: boolean, sequenceOfSides: readonly number[]): WaveFactory {
  return () => ({
    ...base,
    mode: 'guard',
    guardSides: 4,
    duration: 7.85,
    pattern: sequence(
      ...(clockwise
        ? ([
            {
              at: 2.45,
              fire(a) {
                a.reshape({ left: 300, right: 468, top: 48, bottom: 216, rotation: Math.PI / 2 }, 0.94)
              },
            },
            {
              at: 5.35,
              fire(a) {
                a.reshape({ ...box, rotation: 0 }, 0.94)
              },
            },
          ] satisfies Parameters<typeof sequence>)
        : []),
      {
        at: clockwise ? 0.15 : 0.72,
        repeat: sequenceOfSides.length,
        interval: 1.14,
        fire(a, i) {
          const angle = (sequenceOfSides[i] * Math.PI) / 2
          const x = Math.cos(angle),
            y = Math.sin(angle)
          a.emit({
            x: 384 + x * 77,
            y: 132 + y * 77,
            dx: -x * 86,
            dy: -y * 86,
            angle: angle + Math.PI,
            radius: 8,
            damage: 10,
            kind: clockwise ? 'clapper' : 'jack',
            blocks: i === 5 && !clockwise ? 2 : 1,
          })
        },
      },
    ),
  })
}

export const dial = answer(true, [3, 1, 2, 1, 0, 2])
export const response = answer(false, [0, 2, 0, 3, 1, 0])
