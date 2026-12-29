import {
  continuousGraze,
  sequence,
  type EnemyStrategy,
  type MenuScript,
  type WaveFactory,
} from '../engine/index.ts'

/** @brief 阶段控制候选攻击。同一阶段会轮换波次，并对上次的防守方式作出回应。 */
export const conduct: EnemyStrategy = ({ round, enemy, previous }) => {
  const { stage, stageTurns } = enemy
  const cycle = [
    [0, 1, 2],
    [4, 5, 3, 10],
    [8, 9, 11, 6, 7],
  ][stage]
  const wave = cycle[stageTurns % cycle.length]
  const responded =
    previous && previous.counts.perfect + previous.counts.parry + previous.counts.purify > 0
  const text =
    wave === 9
      ? '@maestro.feint'
      : enemy.tired
        ? '@maestro.resting'
        : stageTurns === 0
          ? ['@maestro.lead', '@maestro.shift', '@maestro.coda'][stage]
          : responded
            ? '@maestro.bravo'
            : '@maestro.drift'
  return {
    wave,
    target: stage === 2 && round % 2 === 0 ? 'all' : stage === 1 ? 'strongest' : 'rotate',
    lines: [{ text, voice: 7, speed: 24 }],
    inflict:
      wave === 6 ? { id: 'burn', name: '@status.drain', turns: 2, regen: -3, harmful: true } : undefined,
    respond: (_, counts) => ({
      fatigue: counts.perfect * 3 + counts.parry * 6 + counts.purify * 2 + counts.bounce * 2,
      mercy: Math.min(8, counts.break * 2 + counts.perfect),
    }),
  }
}

/** @brief 双方分别从场地两侧发射，退场一方会在下一轮自动停火。 */
export function wing(side: -1 | 1): WaveFactory {
  return () => ({
    box: { left: 246, top: 44, right: 522, bottom: 234 },
    duration: 5.4,
    radius: 5,
    grazeRules: continuousGraze,
    pattern: sequence({
      at: side === 1 ? 0 : 0.53,
      interval: 1.05,
      repeat: 5,
      fire(a, i) {
        const x = side === 1 ? a.box.left : a.box.right
        const y = 56 + ((i * 47 + (side + 1) * 38) % 158)
        const aim = Math.atan2(a.y - y, a.x - x)
        for (let n = -1; n <= 1; n++) {
          const angle = aim + n * 0.39
          a.emit({
            x,
            y,
            dx: Math.cos(angle) * 120,
            dy: Math.sin(angle) * 120,
            radius: 6,
            damage: 7,
            kind: side === 1 ? 'gold' : 'normal',
            turn: side * 0.13 * (i % 2 ? -1 : 1),
          })
        }
      },
    }),
  })
}
/** @brief 终乐章中选令栏本身就是谱面。每个音符在下一小节生成新 ID。 */
export const score: MenuScript = ({ time, combat, stage }) => {
  const phase = combat.enemies[0].stage
  const period = phase === 2 ? 4 : 5.4
  const hazards = Array.from({ length: phase === 2 ? 2 : 1 }, (_, i) => {
    const t = Math.max(0, time - 0.7) + (period * i) / 2
    const progress = (t % period) / period
    const reverse = i === 1
    return {
      id: i + '-' + Math.floor(t / period),
      x: 400 + (reverse ? -1 : 1) * 830 * (progress - 0.5),
      y:
        stage === 'command'
          ? 317 + Math.round(Math.sin(12 * progress) * 4)
          : 349 + (Math.floor(t / period) % 3) * 30,
      radius: 10,
      damage: phase === 2 ? 3 : 2,
      warning: time < 0.7 || progress < 0.05,
    }
  })
  return {
    hazards,
    hint: ['@maestro.menu', '@maestro.flip', '@maestro.lock'][phase],
    order: phase === 1 ? ['spare', 'magic', 'attack', 'item', 'act', 'defend'] : undefined,
    locked: phase === 2 ? [Math.floor(time / 3) % 2 ? 'magic' : 'attack'] : undefined,
    offsets: Array.from({ length: 6 }, (_, i) => ({ x: 0, y: Math.round(Math.sin(time * 3 + i) * 5) })),
  }
}
