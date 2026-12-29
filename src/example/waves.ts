import { continuousGraze, ring, sequence, type WaveFactory } from '../engine/index.ts'

const box = { left: 246, top: 44, right: 522, bottom: 234 }

/** @brief 示例一，带缺口的交错弹雨。 */
export const rain: WaveFactory = () => {
  let n = 0
  return {
    box,
    grazeRules: continuousGraze,
    radius: 7,
    duration: 5,
    pattern(a) {
      if (a.time < n * 0.45 || a.time > 4.3) return
      for (let x = box.left + 12 + ((n * 23) % 47); x < box.right; x += 47)
        a.emit({ x, y: box.top, dx: 0, dy: 112, radius: 5, damage: 9 })
      n++
    },
  }
}

/** @brief 示例二，从两侧交替瞄准并发射扇形弹。 */
export const fan: WaveFactory = () => {
  let n = 0
  return {
    box,
    grazeRules: continuousGraze,
    radius: 7,
    duration: 6,
    pattern(a) {
      if (a.time < n * 0.68 || a.time > 5.3) return
      const x = n % 2 ? box.right : box.left,
        y = box.top + 24 + ((n * 39) % 140)
      const aim = Math.atan2(a.y - y, a.x - x)
      for (let i = -3; i <= 3; i++) {
        const theta = aim + i * 0.24
        a.emit({ x, y, dx: 129 * Math.cos(theta), dy: 129 * Math.sin(theta), damage: 10, kind: 'gold' })
      }
      n++
    },
  }
}

/** @brief 示例三，重力模式下跳过沿地面飞来的弹体。 */
export const hurdles: WaveFactory = () => {
  let n = 0
  return {
    box,
    grazeRules: continuousGraze,
    radius: 7,
    mode: 'gravity',
    duration: 6,
    pattern(a) {
      if (a.time < n * 0.93 || a.time > 5.3) return
      for (let j = 0; j < 2 + (n % 2); j++)
        a.emit({
          x: box.right,
          y: box.bottom - 5 - j * 10,
          dx: -154,
          dy: 0,
          damage: 10,
          kind: 'ice',
        })
      n++
    },
  }
}

/** @brief 两侧的怀表轮流展开，半血时缩短间隔。 */
export const pendulum: WaveFactory = (_round, battle) => {
  const enemy = battle.enemies[0]
  const urgent = enemy.hp < enemy.maxHp * 0.5
  return {
    box,
    grazeRules: continuousGraze,
    radius: 6,
    duration: 6,
    pattern: sequence(
      {
        at: 0,
        interval: urgent ? 0.64 : 0.82,
        repeat: urgent ? 8 : 6,
        fire(a, i) {
          ring(a, i % 2 ? box.left : box.right, box.top + 40 + ((i * 37) % 110), 116, 16, i * 0.37, 2)
        },
      },
      {
        at: 1,
        interval: 1.7,
        repeat: 3,
        fire(a) {
          a.emit({ x: a.x, y: box.top, dx: 0, dy: 44, ay: 132, damage: 9 })
        },
      },
    ),
  }
}

/** @brief 留有移动通道的秒针阵列。 */
export const chimes: WaveFactory = () => ({
  box,
  grazeRules: continuousGraze,
  radius: 6,
  duration: 5.6,
  pattern: sequence({
    at: 0,
    interval: 0.76,
    repeat: 6,
    fire(a, i) {
      const gap = 384 + Math.sin(i * 1.2) * 65
      for (let x = box.left + 5; x < box.right; x += 14) {
        if (Math.abs(x - gap) > 38) a.emit({ x, y: box.top, dx: 0, dy: 126, damage: 12 })
      }
    },
  }),
})
