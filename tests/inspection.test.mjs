import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Arena, Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { composeWaves, decide } from '../src/engine/encounter/strategy.ts'

const none = new Set()
test('检票员协同波次保留两种弹体的来源，落印只飞散一次，失去同伴后可以独立射击', () => {
  const battle = new Game(project).encounter('shift')
  const { combat, spec } = battle
  const intents = decide(spec, combat)
  assert.deepEqual(
    intents.map((i) => i.wave),
    [0, 1],
  )
  const a = composeWaves(spec, combat, intents)
  a.update(0.54, none)
  assert.ok(a.bullets.filter((b) => b.kind === 'ticket').every((b) => b.source === 0))
  assert.ok(a.bullets.some((b) => b.kind === 'seal' && b.source === 1 && b.warning > b.age))
  a.update(0.6, new Set(['left']))
  assert.equal(a.bullets.filter((b) => b.kind === 'confetti' && b.source === 1).length, 4)
  for (const c of [
    { kind: 'act', index: 0, target: 0 },
    { kind: 'act', index: 0, target: 0 },
    { kind: 'spare', target: 0 },
  ])
    assert.ok(combat.plan(c))
  combat.resolve()
  combat.endWave()
  const one = decide(spec, combat)
  assert.equal(one.length, 1)
  assert.equal(one[0].source, 1)
  assert.equal(composeWaves(spec, combat, one).mode, 'shot')
})
test('检票员三套攻击可独立训练，重复预览不会污染波次时钟', () => {
  const b = new Game(project).encounter('snip')
  for (const wave of b.spec.waves) {
    const options = wave(0, b.combat)
    const run = (hz) => {
      const a = new Arena(options)
      const events = []
      for (let f = 0; f < hz * 6; f++) {
        if (a.remaining <= 0) break
        a.update(1 / hz, none)
        events.push(...a.contacts.map((e) => [e.kind, e.id, e.amount]))
      }
      assert.ok(events.length)
      return events
    }
    assert.deepEqual(run(30), run(120))
  }
})
