import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter } from '../src/engine/index.ts'
const hero = {
  name: '霁',
  hp: 60,
  attack: 8,
  skills: [{ name: '回声', cost: 90, effect: { heal: 50 } }],
}
function battle() {
  return new Encounter(
    {
      enemies: ['a', 'b', 'c'].map((id) => ({ id, name: id, acts: [], hp: 95 })),
      waves: [() => ({})],
      tp: 18,
    },
    [hero],
  )
}
const key = (b, ...pressed) => b.step(1 / 60, new Set(), new Set(pressed))
test('菜单查看同时收到确认键时也不会提交、换焦或预留资源', () => {
  const b = battle(),
    log = []
  b.scope.on('menu:inspect', ({ data: d }) =>
    log.push([d.stage, d.index, d.key, d.actor, d.option.text]),
  )
  key(b, 'menu', 'ok')
  assert.equal(b.stage, 'command')
  b.choose(0)
  b.focus(1)
  key(b, 'menu', 'ok', 'down')
  assert.equal(b.stage, 'target')
  assert.equal(b.cursor, 1)
  assert.equal(b.combat.plans.length, 0)
  assert.equal(b.combat.availableTP, 18)
  assert.equal(log[0][0], 'command')
  assert.deepEqual(log[1], ['target', 1, b.optionKey(b.options[1]), 0, b.options[1].text])
  const end = b.menuEffects.patch(() => ({ suspend: true }), b.scope)
  assert.equal(b.inspect(), false)
  key(b, 'menu')
  end()
  assert.equal(log.length, 2)
  b.scope.on('menu:inspect', (e) => e.cancel())
  assert.equal(b.inspect(), false)
  assert.equal(log.length, 3)
  b.scope.dispose()
  assert.equal(b.inspect(), false)
})
