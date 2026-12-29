/** @file 检票员的三种波次。多人时先把两个攻击意图合并，再共用同一场地。 */
import {
  continuousGraze,
  sequence,
  type EncounterSpec,
  type Enemy,
  type WaveFactory,
} from '../../engine/index.ts'

const field = {
  box: { left: 246, right: 522, top: 36, bottom: 236 },
  duration: 5.6,
  radius: 5,
  grazeRules: continuousGraze,
}
const ticket = { type: 'rect', width: 26, height: 12 } as const

/** @brief 每一列票根都缺两张。沿缺口闪过，绿色车票可治疗当前目标。 */
const stubs: WaveFactory = (round) => ({
  ...field,
  pattern: sequence({
    at: 0.07,
    interval: 1.03,
    repeat: 5,
    fire(a, i) {
      const sign = (i + round) % 2 === 0 ? 1 : -1
      const hole = [3, 5, 2, 3, 1][i]
      for (let j = 0; j < 8; j++) {
        if (j === hole || j === hole + 1) continue
        const treat = (i === 1 && j === 1) || (i === 3 && j === 6)
        a.emit({
          x: sign > 0 ? a.box.left - 10 : a.box.right + 10,
          y: 49 + j * 25,
          dx: sign * 162,
          dy: 0,
          kind: 'ticket',
          shape: ticket,
          rule: treat ? 'heal' : 'always',
          damage: treat ? 9 : 8,
          warning: 0.16,
        })
      }
    },
  }),
})

/** @brief 红章预告落点，落印后沿四个对角飞出纸屑。子弹继承检票员和受击者。 */
const stamp: WaveFactory = () => ({
  ...field,
  pattern: sequence({
    at: 0.24,
    interval: 1.25,
    repeat: 4,
    fire(a, i) {
      a.emit({
        kind: 'seal',
        x: a.x,
        y: a.y,
        dx: 0,
        dy: 0,
        radius: 19,
        warning: 0.65,
        lifetime: 0.88,
        damage: 10,
        persistent: true,
        tick(b, field, dt) {
          if (b.age < 0.77 || b.age - dt >= 0.77) return
          for (let j = 0; j < 4; j++) {
            const theta = (j + (i % 2) * 0.5) * Math.PI * 0.5
            field.emit({
              x: b.x,
              y: b.y,
              dx: Math.cos(theta) * 99,
              dy: Math.sin(theta) * 99,
              damage: 6,
              kind: 'confetti',
              spin: 4,
              shape: { type: 'rect', width: 10, height: 5 },
            })
          }
        },
      })
    },
  }),
})

/** @brief 黄色形态下撕开一排排硬票，给自己打出一条路。 */
const punches: WaveFactory = () => ({
  ...field,
  mode: 'shot',
  start: { x: 384, y: 194 },
  pattern: sequence({
    at: 0,
    interval: 0.95,
    repeat: 5,
    fire(a, i) {
      for (let j = 0; j < 9; j++)
        if (j !== [2, 4, 7, 3, 5][i]) {
          a.emit({
            x: a.box.left + 15 + j * 31,
            y: a.box.top - 2,
            dx: 0,
            dy: 96,
            damage: 7,
            kind: 'ticket',
            shape: ticket,
            durability: 1,
          })
        }
    },
  }),
})

function inspector(id: string): Enemy {
  return {
    id,
    recruit: 'sniplet',
    name: '@snip.' + id,
    hp: 78,
    defense: 2,
    acts: [
      { name: '@snip.show', mercy: 55, hint: '@snip.showHint' },
      { name: '@snip.fold', mercy: 12, perform: () => ({ fatigue: 100, message: '@snip.sleep' }) },
      { name: '@snip.stamp', mercy: 100, cost: 6, by: 'loy', helpers: ['fei'], hint: '@snip.stampHint' },
    ],
    react: ({ element, power }) =>
      element === 'ice' ? { power: power + 10, message: '@snip.brittle' } : undefined,
  }
}

/** @brief 区分一人值班和两人换班；失去一名同伴会切换到单人策略。 */
export function inspection(pair = false): EncounterSpec {
  return {
    art: 'snip',
    flavor: '@snip.flavor',
    enemies: pair ? [inspector('a'), inspector('b')] : [inspector('solo')],
    waves: [stubs, stamp, punches],
    waveNames: ['@wave.stubs', '@wave.stamp', '@wave.punch'],
    scenarios: pair
      ? [{ name: '@scenario.shift' }, { name: '@scenario.swap', turns: [{}, {}] }]
      : undefined,
    tp: 30,
    strategy: ({ enemy, index, round, combat, previous }) => {
      const alone = combat.enemies.filter((e) => e.hp && !e.spared).length === 1
      const wave = alone ? (round + index) % 3 : (round + index) % 2
      const broke = (previous?.counts.break ?? 0) > 0
      return {
        wave,
        target: 'rotate',
        lines: [
          {
            text: enemy.tired
              ? '@snip.rest'
              : broke
                ? '@snip.torn'
                : ['@snip.check', '@snip.bang', '@snip.punch'][wave],
            voice: 5 + index,
            speed: 24,
            hold: 0.9,
          },
        ],
        respond: (_, bySource) => ({ mercy: Math.min(25, bySource.break * 3 + bySource.graze * 2) }),
      }
    },
  }
}
