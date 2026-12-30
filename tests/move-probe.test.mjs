/** @file 条件只运行一次。记录读数不应改变随机序列，也不可从脚本或界面追写。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat } from '../src/engine/index.ts'
function audition(when) {
  const combat = new Combat(
    [{ name: 'H', attack: 15, hp: 40, skills: [] }],
    [
      {
        name: 'E',
        hp: 90,
        seed: 37,
        acts: [],
        moves: [
          { id: 'lead', when, intent: { wave: 1 }, weight: 3 },
          { id: 'rest', when: () => true, intent: { wave: 0 } },
        ],
      },
    ],
  )
  const agent = combat.agents[0]
  const pick = () =>
    agent.choose({ combat, agent, index: 0, enemy: agent.state, round: combat.round, live: [agent] })
  return { agent, pick }
}
test('选招条件可解释自己的判定。快照冻结，异步追加无效，重读不重新掷骰', () => {
  let pushes,
    calls = 0
  const { agent, pick } = audition((ctx, observe) => {
    calls++
    pushes = observe
    observe('round', ctx.round, true)
    observe('contact', undefined, false)
    return false
  })
  assert.equal(pick().wave, 0)
  pushes('late', 1, true)
  const first = agent.lastDecision.choices[0]
  assert.equal(first.blocked, 'condition')
  assert.deepEqual(first.observations, [
    { id: 'round', value: 0, matched: true },
    { id: 'contact', value: undefined, matched: false },
  ])
  assert.ok(Object.isFrozen(first.observations))
  assert.ok(Object.isFrozen(first.observations[0]))
  assert.equal(agent.lastDecision.choices[1].observations, undefined)
  assert.equal(calls, 1)
})
test('超长和错误读数有界，是否附加调试值不改变抽选', () => {
  const a = audition(() => true),
    b = audition((ctx, observe) => {
      observe('bad', NaN, false)
      observe('bad', ctx, false)
      for (let i = 0; i < 50; i++) observe('a'.repeat(200), 'b'.repeat(260), true)
      return true
    })
  assert.equal(a.pick().wave, b.pick().wave)
  const log = b.agent.lastDecision.choices[0].observations
  assert.equal(log.length, 32)
  assert.equal(log[0].id.length, 120)
  assert.equal(log[0].value.length, 192)
  assert.equal(a.agent.dice.roll(), b.agent.dice.roll())
})
