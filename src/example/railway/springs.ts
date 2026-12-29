import { sequence, type WaveFactory } from '../../engine/index.ts'

/** @brief 跳音。冲上第一面鼓，空中调整纵向位置，落在下一面鼓上连续越过车闸。 */
export const springs: WaveFactory = () => {
  const rows = [132, 92, 144, 178, 119, 78, 139, 180, 121]
  return {
    mode: 'dash',
    duration: 8.28,
    box: { left: 222, right: 546, top: 36, bottom: 230 },
    bounce: { duration: 0.76, height: 34, acceleration: 0.045 },
    radius: 5,
    invincibility: 0.6,
    pattern: sequence(
      {
        at: 0,
        repeat: rows.length,
        interval: 0.76,
        fire(a, i) {
          a.emit({ x: 546, y: rows[i], dx: -174, dy: 0, radius: 14, dash: 'bounce', graze: false })
        },
      },
      {
        at: 0.36,
        repeat: rows.length,
        interval: 0.76,
        fire(a, i) {
          const top = i % 2 === 0
          a.emit({
            x: 546,
            y: top ? 151 : 115,
            dx: -174,
            dy: 0,
            kind: 'turnstile',
            shape: { type: 'rect', width: 16, height: 158 },
            altitude: [0, 14],
            damage: 9,
          })
        },
      },
    ),
  }
}
