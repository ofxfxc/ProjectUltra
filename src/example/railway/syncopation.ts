import { continuousGraze, sequence, type WaveFactory } from '../../engine/index.ts'

/** @brief 切分音。蓝门每次开在不同高度，音锤有真击和佯攻。成功弹反时送出两枚 TP 音符。 */
export const syncopation: WaveFactory = () => ({
  box: { left: 222, right: 546, top: 40, bottom: 224 },
  mode: 'dash',
  dashControl: 'release',
  duration: 9.4,
  grazeRules: continuousGraze,
  invincibility: 0.78,
  pattern: sequence(
    {
      at: 0,
      repeat: 3,
      interval: 3,
      fire(a, index) {
        const gap = [1, 0, 2][index]
        for (let row = 0; row < 3; row++) {
          a.emit({
            x: 550,
            y: 72 + row * 60,
            dx: -146,
            dy: 0,
            shape: { type: 'rect', width: 12, height: 60 },
            damage: 11,
            dash: row === gap ? 'break' : undefined,
          })
        }
      },
    },
    {
      at: 1.53,
      repeat: 3,
      interval: 3,
      fire(a, i) {
        const fake = i === 1
        const delay = i === 2 ? 0.78 : 0.49
        const y = a.y
        a.emit({
          x: 519,
          y,
          dx: 0,
          dy: 0,
          radius: 14,
          warning: delay,
          dash: 'parry',
          damage: 12,
          tick(b, arena) {
            if (b.age < delay || b.dx !== 0) return
            if (!fake) {
              b.dx = -360
              return
            }
            b.alive = false
            for (const dy of [-41, 0, 41]) arena.emit({ x: b.x, y, dx: -242, dy, radius: 7, damage: 8 })
          },
          onEvent(e, _, arena) {
            if (e.kind !== 'parry') return
            for (const h of [-1, 1])
              arena.emit({
                x: e.x + 46,
                y: Math.max(50, Math.min(214, e.y + h * 27)),
                dx: -145,
                dy: 0,
                radius: 8,
                rule: 'tp',
                reward: 3,
              })
          },
        })
      },
    },
  ),
})
