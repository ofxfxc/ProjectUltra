import { beam, continuousGraze, sequence, type WaveFactory } from '../../engine/index.ts'

/** @brief 升降台练习。落脚边和悬空横梁交替扫过，最后从高台取回遗失的车票。 */
export const lift: WaveFactory = () => ({
  box: { left: 238, right: 530, top: 38, bottom: 226 },
  duration: 8,
  mode: 'gravity',
  jumpWindow: 0.085,
  shortHop: true,
  grazeRules: continuousGraze,
  invincibility: 0.8,
  radius: 5,
  platforms: [
    {
      id: 'car',
      x: 384,
      y: 173,
      length: 114,
      offset: (t) => ({ x: Math.sin(t * 1.8) * 48, y: 10 * Math.sin(t * 2.2) }),
    },
    { id: 'left', x: 288, y: 111, length: 80 },
    { id: 'right', x: 480, y: 111, length: 80 },
  ],
  pattern: sequence({
    at: 0.23,
    interval: 1.25,
    repeat: 6,
    fire(a, i) {
      const y = [216, 158, 215, 102, 210, 156][i]
      beam(a, {
        from: { x: 238, y },
        to: { x: 530, y },
        width: 18,
        warning: 0.78,
        active: 0.34,
        shot: { damage: 10 },
      })
      if (i === 1 || i === 3)
        a.emit({
          x: i === 1 ? 288 : 480,
          y: 93,
          dx: 0,
          dy: 0,
          rule: 'tp',
          radius: 10,
          reward: 6,
          lifetime: 3.65,
        })
    },
  }),
})
