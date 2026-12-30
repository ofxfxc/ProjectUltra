/** @file 范例只走公开的选招、对话和行动接口。实战结束后同时核对地图、进度和奖励。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Game, WaveRun } from '../src/engine/index.ts'
import { eighthBell } from '../src/maker/examples/bell.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { languages } from '../src/maker/project/draft.ts'
import { wire } from '../src/maker/project/fixtures.ts'
import { demonstration, original } from '../src/maker/example.ts'

const defend = { kind: 'defend', target: 0 }
const attack = { kind: 'attack', target: 0 }
const act = (index) => ({ kind: 'act', index, target: 0 })
const spare = { kind: 'spare', target: 0 }
const off = new Set(),
  ok = new Set(['ok'])

function launch(lang, signal, draft = eighthBell(lang)) {
  const g = new Game(makeGame(draft))
  if (signal) assert.ok(g.world.interact('prop-hail'))
  assert.equal(
    g.world.npcs.some((p) => p.id === 'prop-rope'),
    !signal,
  )
  assert.equal(g.world.nearby.id, 'guide')
  for (let i = 0; i < 8 && !g.battle; i++) g.step(1 / 60, off, ok)
  assert.ok(g.battle?.story)
  return g
}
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

test('三语和平路线。开灯才有船票，战前举动改变次轮菜单。战后开箱再拾取奖励', () => {
  for (const lang of languages)
    for (const ask of [true, false]) {
      const g = launch(lang, ask)
      assert.equal(turn(g, act(0), defend), ask ? 'rule-1' : 'rule-4')
      assert.equal(!!g.battle.menu.locked, ask)
      if (ask) assert.equal(turn(g, act(1), defend), 'rule-4')
      else turn(g, act(1), defend)
      turn(g, spare, defend)
      assert.equal(g.battle.stage, 'won')
      g.step(1 / 60, off, ok)
      assert.ok(g.world.has('safe'))
      assert.equal(g.world.has(wire('B')), ask)
      assert.equal(
        g.world.npcs.some((n) => n.id === 'prop-ticket'),
        ask,
      )
      readEnding(g, 'safe')
      assert.equal(g.world.interact('prop-glove'), false)
      assert.equal(g.world.interact('prop-case'), true)
      assert.ok(g.world.has(wire('C')))
      const before = g.bag[0].count
      assert.ok(g.world.interact('prop-case-prize'))
      assert.equal(g.bag[0].count, before + 2)
      assert.ok(g.world.interact('prop-pollen'))
      assert.ok(g.party.every((h) => h.hp === h.maxHp))
      assert.deepEqual(g.diagnostics.issues, [])
      g.dispose()
    }
})

test('攻击路线实判两条时机条，战后出现手套而且没有宝箱', () => {
  const g = launch('zh-CN', false)
  assert.equal(turn(g, attack, attack), 'rule-2')
  assert.ok(g.battle.menu.offsets)
  for (let i = 0; i < 4 && !g.battle.finished; i++) turn(g, attack, attack)
  assert.equal(g.battle.stage, 'won')
  g.step(0.01, off, ok)
  assert.ok(g.world.has('quiet'))
  readEnding(g, 'quiet')
  assert.equal(g.world.interact('prop-case'), false)
  assert.ok(g.world.interact('prop-glove'))
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
test('同轮双防触发举盾支线，战后有一枚可拾取的八金币', () => {
  const g = launch('en', false)
  assert.equal(turn(g, defend, defend), 'rule-3')
  turn(g, act(0), defend)
  turn(g, act(1), defend)
  turn(g, spare, defend)
  assert.equal(g.battle.stage, 'won')
  g.step(0.01, off, ok)
  assert.ok(g.world.has(wire('D')))
  readEnding(g, 'safe')
  const before = g.gold
  assert.ok(g.world.interact('prop-glint'))
  assert.equal(g.gold, before + 8)
  assert.equal(g.world.interact('prop-glint'), false)
  g.dispose()
})
test('范例四波的无伤路径可复演，金钟开合后拾取两次且擦弹', () => {
  const d = eighthBell(),
    p = makeGame(d)
  for (const [i, w] of d.waves.entries()) {
    assert.ok(original(w))
    const tape = demonstration(p, i, w)
    const replay = WaveRun.replay(p, tape)
    const hits = []
    while (!replay.done) {
      replay.step()
      hits.push(...replay.arena.contacts.map((c) => c.kind))
    }
    assert.equal(replay.verified, true)
    assert.equal(replay.hits, 0)
    if (!i) for (const kind of ['pickup', 'heal', 'graze']) assert.ok(hits.includes(kind))
  }
})

test('创作课将第三条规则的 D 改接 B。双防后不拉拉杆也能看到船票且金币不再出现', () => {
  const d = eighthBell()
  const send = d.tactics.rules.find((r) => r.id === 3).send
  assert.equal(send.channel, 'D')
  send.channel = 'B'
  const g = launch('zh-CN', false, d)
  assert.equal(turn(g, defend, defend), 'rule-3')
  assert.equal(g.world.has(wire('B')), false)
  turn(g, act(0), defend)
  turn(g, act(1), spare)
  assert.equal(g.battle.stage, 'won')
  g.step(1 / 60, off, ok)
  readEnding(g, 'safe')
  assert.ok(!g.world.has(wire('A')))
  assert.ok(g.world.has(wire('B')))
  assert.ok(!g.world.has(wire('D')))
  assert.ok(!g.world.interact('prop-glint'))
  assert.ok(g.world.interact('prop-ticket'))
  assert.match(g.world.dialogue.text, /船长/)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
