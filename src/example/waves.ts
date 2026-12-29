import type { WaveFactory } from '../engine/index.ts'

const box = { left: 246, top: 44, right: 522, bottom: 234 }

/** @brief 示例一，带缺口的交错弹雨。 */
export const rain: WaveFactory = () => {
  let n = 0
  return {
    box,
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
