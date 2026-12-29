import { Arena, continuousGraze } from '../src/engine/index.ts'

const box = { left: 12, top: 12, right: 756, bottom: 420 }

/** @brief 固定种子和初始分布。每 16 个弹体中有一个旋转矩形。 */
export function scenario(count) {
  const a = new Arena({
    box,
    duration: 20,
    seed: 4721,
    grazeRules: { ...continuousGraze, bonus: 0 },
    capacity: count,
  })
  for (let i = 0; i < count; i++) {
    const angle = a.random() * Math.PI * 2
    a.emit({
      x: 384 + 304 * Math.cos(angle),
      y: 216 + 142 * Math.sin(angle),
      dx: -42 * Math.sin(angle),
      dy: 42 * Math.cos(angle),
      turn: 1,
      kind: 'orb',
      radius: 3,
      damage: 1,
      persistent: true,
      shape: i % 16 === 0 ? { type: 'rect', width: 24, height: 6 } : undefined,
      spin: i % 16 === 0 ? 1.2 : 0,
    })
  }

  return a
}

const empty = new Set()
/** @brief 每一帧包含 120 Hz 的两个物理步，输入沿椭圆运动。 */
export function simulate(a, frame) {
  a.update(1 / 60, empty, { x: 384 + 238 * Math.cos(frame / 60), y: 216 + 97 * Math.sin(frame / 60) })
}

export function summarize(values) {
  const samples = values.toSorted((a, b) => a - b)
  const ms = (n) => +n.toFixed(3)
  return {
    meanMs: ms(samples.reduce((a, b) => a + b, 0) / samples.length),
    p50Ms: ms(samples[Math.floor(samples.length * 0.5)]),
    p95Ms: ms(samples[Math.floor(samples.length * 0.95)]),
    p99Ms: ms(samples[Math.floor(samples.length * 0.99)]),
  }
}
