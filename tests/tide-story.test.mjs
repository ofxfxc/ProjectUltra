/** @file 通过公开控制器从码头乘船，跳台取信，战后从序列化存档回访两个角色。 */
import test from 'node:test'
import { scene } from '../src/example/scenes.ts'
import { Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import assert from 'node:assert/strict'
const empty = new Set(),
  ok = new Set(['ok'])
function visit(source = project) {
  const g = new Game(source),
    w = g.world
  const step = (s, ...keys) => {
    const held = new Set(keys)
    for (let i = 0; i < Math.round(s * 60); i++) g.step(1 / 60, held, i === 0 ? held : empty)
  }
  const tap = () => step(0.017, 'ok')
  assert.ok(w.interact('sailboard'))
  tap()
  assert.equal(w.room.id, 'tidefold')
  step(0.5, 'right')
  step(1.55)
  for (const d of [0.56, 0.64, 0.55]) {
    step(d, 'right', 'up')
    step(1 - d)
  }
  step(1.65)
  step(0.93, 'right')
  assert.equal(w.nearby?.id, 'keeper')
  tap()
  tap()
  tap()
  tap()
  assert.equal(w.dialogue.choices.length, 3)
  return g
}
function turn(g, commands) {
  const b = g.battle
  for (const [kind, target = 0, index = 0] of commands) {
    if (b.stage !== 'command') break
    assert.ok(b.submit({ kind, target, index }), [kind, target, index, b.stage])
  }
  for (let i = 0; i < 1200 && !['won', 'command', 'lost'].includes(b.stage); i++) {
    const z =
      ['log', 'speech'].includes(b.stage) ||
      (b.stage === 'timing' && b.timing.time + 1 / 60 >= b.timing.next.at)
    g.step(1 / 60, empty, z ? ok : empty)
  }
  assert.ok(['command', 'won', 'lost'].includes(b.stage), b.stage)
}

const press = (g) => g.step(1 / 60, empty, ok)
function resume(g) {
  const next = new Game(project)
  assert.equal(next.restore(JSON.parse(JSON.stringify(g.save()))), true)
  assert.deepEqual(next.diagnostics.issues, [])
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
  return next
}
function close(g) {
  for (let n = 0; n < 12 && g.world.dialogue; n++) {
    assert.equal(g.world.dialogue.choices.length, 0)
    press(g)
  }
  assert.equal(g.world.dialogue, undefined)
}
function circle(g) {
  const w = g.world
  assert.ok(w.interact('boat'))
  press(g)
  assert.equal(w.room.id, 'pier')
  assert.ok(w.interact('sailboard'))
  press(g)
  assert.equal(w.room.id, 'tidefold')
  assert.ok(w.has('tide.done'))
  assert.equal(w.tiles.get('locks', 0, 2), 0)
  assert.ok(!w.npcs.some((n) => n.id === 'letter'))
}
function cinematic(g) {
  assert.equal(g.world.dialogue?.scene, 'postflight')
  const film = scene(g.world.dialogue.scene, g)
  const before = g.save()
  film.seek(1)
  film.skip()
  assert.ok(film.done)
  assert.deepEqual(g.save(), before)
}
test('等待不会锁死，直接递信能跳过战斗和演出，回访时信与机关都不会复位', () => {
  const g = visit(),
    w = g.world
  assert.ok(w.selectChoice(2))
  press(g)
  assert.ok(!w.has('tide.done'))
  assert.equal(w.dialogue, undefined)
  assert.ok(w.interact('keeper'))
  press(g)
  press(g)
  press(g)
  assert.ok(w.selectChoice(1))
  press(g)
  assert.equal(g.battle, undefined)
  cinematic(g)
  close(g)
  const h = resume(g)
  circle(h)
  assert.ok(!h.world.entity('postmark'))
  assert.ok(!h.world.has('tide.sent') && !h.world.has('tide.missed'))
  assert.ok(h.world.interact('keeper'))
  assert.equal(h.world.dialogue.text, h.i18n.t('tide.after'))
  close(h)
  h.dispose()
})

const attack = ['attack'],
  defend = ['defend'],
  hitStamp = ['attack', 1]
const send = ['act', 0, 2],
  reply = ['act'],
  polish = ['act', 1, 2],
  spareStamp = ['spare', 1],
  spare = ['spare']
const focus = [attack, attack, attack]
const routes = [
  [
    'spared',
    'spared',
    'after',
    'cleanStamp',
    [
      [send, defend],
      [defend, defend, defend],
      [polish, spareStamp, defend],
      [reply, reply, spare],
    ],
  ],
  [
    'frozen',
    'spared',
    'frost',
    'cleanStamp',
    [focus, focus, focus, focus, [polish, ['magic', 0, 1], spareStamp]],
  ],
  [
    'spared',
    'defeated',
    'after',
    'crackedStamp',
    [
      [send, defend],
      [hitStamp, hitStamp, hitStamp],
      [hitStamp, reply, reply],
      [spare, defend, defend],
    ],
  ],
  [
    'pacified',
    'spared',
    'dream',
    'cleanStamp',
    [focus, focus, focus, focus, [polish, spareStamp, ['magic', 0, 2]]],
  ],
]
for (const [keeper, stamp, final, inscription, commands] of routes)
  test('邮局战后回访 ' + keeper + ' / ' + stamp, () => {
    const g = visit()
    press(g)
    assert.equal(g.battle?.id, 'post')
    for (const plans of commands) turn(g, plans)
    assert.equal(g.battle.stage, 'won')
    assert.deepEqual(
      g.battle.combat.enemies.map((e) => e.outcome),
      [keeper, stamp],
    )
    assert.ok(!g.world.has('tide.done'))
    assert.equal(press(g), 'won')
    assert.ok(g.world.has(stamp === 'defeated' || keeper === 'frozen' ? 'tide.missed' : 'tide.sent'))
    cinematic(g)
    const h = resume(g)
    const w = h.world
    assert.ok(w.has('tide.done'))
    assert.equal(w.dialogue?.scene, 'postflight')
    press(h)
    assert.equal(w.dialogue.text, h.i18n.t('tide.' + final))
    close(h)
    circle(h)
    assert.equal(w.entity('postmark')?.data, stamp)
    assert.ok(w.interact('postmark'))
    assert.equal(w.dialogue.text, h.i18n.t('tide.' + inscription))
    close(h)
    assert.ok(w.interact('keeper'))
    assert.equal(w.dialogue.text, h.i18n.t('tide.' + final))
    close(h)
    assert.deepEqual(h.diagnostics.issues, [])
    h.dispose()
  })
test('战斗中存档只保留出战前的世界，恢复后没有提前投放的物件、结局或随从', () => {
  const g = visit()
  press(g)
  turn(g, [send, defend])
  assert.ok(g.battle.combat.agents[1].active)
  const h = resume(g)
  if (!h.battle) h.step(1 / 60, empty, empty)
  assert.equal(h.battle.id, 'post')
  assert.ok(!h.battle.combat.agents[1].active)
  assert.ok(!h.world.entity('postmark'))
  assert.equal(h.world.has('tide.done'), false)
  h.dispose()
})

test('邮局挑战失败保持现场，二次重试能自主接受支援，放弃后可以直接递信', () => {
  const g = visit({ ...project, heroes: project.heroes.map((h) => ({ ...h, hp: 1 })) })
  const w = g.world
  press(g)
  for (let n = 0; n < 3; n++) {
    const b = g.battle
    for (let r = 0; r < 20 && b.stage === 'command'; r++) turn(g, [defend, defend, defend])
    assert.equal(b.stage, 'lost')
    assert.equal(w.has('tide.done'), false)
    assert.equal(w.entity('postmark'), undefined)
    if (n === 0) {
      assert.equal(g.retry(true), false)
      assert.ok(g.retry())
    } else if (n === 1) {
      assert.ok(g.retry(true))
      assert.ok(g.battle.combat.tp >= 70)
    } else assert.equal(press(g), 'lost')
    assert.ok(b.scope.disposed)
  }
  assert.equal(w.dialogue, undefined)
  assert.equal(w.has('tide.mail'), true)
  assert.ok(w.interact('keeper'))
  press(g)
  press(g)
  press(g)
  assert.ok(w.selectChoice(1))
  press(g)
  assert.equal(w.has('tide.done'), true)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
