/** @file 一幕剧场实玩辅助。按同一套确认键翻页、判断打击时机、推进敌方回合。 */
import assert from 'node:assert/strict'

const defend = { kind: 'defend', target: 0 }
const attack = { kind: 'attack', target: 0 }
const act = (index) => ({ kind: 'act', index, target: 0 })
const spare = { kind: 'spare', target: 0 }
const off = new Set(),
  ok = new Set(['ok'])

function readEnding(g, key) {
  assert.equal(g.world.dialogue?.text, g.i18n.t(key))
  assert.ok(g.i18n.resolve(g.world.dialogue.text).length > 10)
  g.step(1 / 60, off, ok)
  assert.ok(!g.world.dialogue)
}
function turn(g, first, second) {
  const b = g.battle
  assert.equal(b.stage, 'command')
  assert.ok(b.submit(first))
  assert.ok(b.submit(second))
  for (let i = 0; i < 600 && !b.finished && b.stage !== 'command'; i++) {
    const t = b.timing
    if (b.stage === 'timing') g.step(t.next.at - t.time, off, ok)
    else
      g.step(
        1 / 60,
        b.arena?.mode === 'light' ? ok : off,
        b.stage === 'speech' || b.stage === 'log' ? ok : off,
      )
  }
  return b.combat.agents[0].lastMove
}

export { defend, attack, act, spare, off, ok, readEnding, turn }
