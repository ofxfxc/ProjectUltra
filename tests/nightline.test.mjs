/** @file 通过关卡公开接口从码头打到收信。不直接设置剧情标志、角色状态或录入战果。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game, topActivity } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const none = new Set(),
  ok = new Set(['ok'])
const press = (g) => g.step(1 / 60, none, ok)
function talk(g, id) {
  assert.ok(g.world.interact(id), id)
  assert.ok(g.world.dialogue, id)
}
function pick(g, key) {
  const i = g.world.dialogue.choices.findIndex((c) => c.text === g.i18n.t('relay.' + key))
  assert.ok(i >= 0, key + ' ' + g.world.dialogue.choices.map((c) => c.text))
  g.world.selectChoice(i)
  press(g)
}
function finish(g) {
  for (let n = 0; g.world.dialogue && n < 12; n++) {
    assert.equal(g.world.dialogue.choices.length, 0, g.world.dialogue.text)
    press(g)
  }
  assert.equal(g.world.dialogue, undefined)
}
function arrive(read) {
  const g = new Game(project)
  talk(g, 'hotline')
  press(g)
  pick(g, 'pick')
  assert.equal(g.world.room.id, 'relay')
  assert.equal(g.world.dialogue.scene, 'incoming')
  finish(g)
  if (read) {
    talk(g, 'ledger')
    finish(g)
  }
  talk(g, 'exchange')
  pick(g, 'connect')
  assert.equal(g.battle.id, 'relay')
  return g
}
function select(b, key) {
  const i = b.options.findIndex((c) => c.key === key && !c.disabled)
  assert.ok(i >= 0, key)
  b.choose(i)
  if (topActivity(b.events)) b.step(2, none, none)
}
function submit(b, kind, target = 0, index = 0) {
  assert.ok(b.submit({ kind, target, index }), [kind, target, index, b.stage])
}
function progress(g) {
  const b = g.battle
  for (let i = 0; i < 1000 && !['won', 'command', 'lost'].includes(b.stage); i++) {
    const confirm =
      ['log', 'speech'].includes(b.stage) ||
      (b.stage === 'timing' && b.timing.time + 1 / 60 >= b.timing.next.at)
    g.step(1 / 60, none, confirm ? ok : none)
  }
  assert.ok(['command', 'won'].includes(b.stage), b.stage)
}
function restore(g) {
  const h = new Game(project)
  assert.equal(h.restore(JSON.parse(JSON.stringify(g.save()))), true)
  assert.deepEqual(h.diagnostics.issues, [])
  return h
}

function deliver(g, route, reply) {
  const b = g.battle
  assert.equal(b.stage, 'won')
  assert.equal(g.world.entity('evidence'), undefined)
  assert.equal(press(g), 'won')
  assert.equal(g.memory.space('nightline').get('route'), route)
  assert.equal(g.world.entity('evidence').data, route)
  assert.equal(g.world.has('relay.seen'), false)
  g = restore(g)
  finish(g)
  talk(g, 'evidence')
  finish(g)
  if (!g.world.has('relay.read')) {
    talk(g, 'ledger')
    finish(g)
  }
  g = restore(g)
  let visits = 0
  g.events.on('sense:enter', () => visits++, { target: 'lost-mail' })
  for (let j = 0; j < 13 && !g.world.has('relay.seen'); j++) g.step(0.5, none, none)
  assert.equal(visits, 1)
  assert.equal(g.world.has('relay.seen'), true)
  talk(g, 'courier')
  pick(g, 'askName')
  pick(g, 'later')
  assert.equal(g.world.has('relay.final'), false)
  talk(g, 'courier')
  pick(g, 'askName')
  const option = reply === 'Heard' ? 'play' : reply === 'Fixed' ? 'recover' : 'hand'
  g = restore(g)
  pick(g, option)
  while (g.world.dialogue?.scene !== 'daybreak' && g.world.dialogue) press(g)
  assert.equal(g.world.dialogue?.scene, 'daybreak')
  assert.ok(g.world.has('relay.final'))
  finish(g)
  assert.equal(g.world.entity('letter', 'pier')?.prefab, 'delivery')
  assert.ok(g.world.travel('pier'))
  g = restore(g)
  talk(g, 'letter')
  assert.equal(g.world.dialogue.text, g.i18n.t('relay.reply' + reply))
  finish(g)
  assert.ok(g.world.travel('relay'))
  assert.equal(g.world.entity('evidence').data, route)
  assert.equal(g.world.has('relay.seen'), true)
  assert.deepEqual(g.diagnostics.issues, [])
}

test('读簿后可拨分机，重复预定被拒绝，撤回可重拨。两人退班后带着录音完成投递', () => {
  const g = arrive(true),
    b = g.battle
  select(b, 'mercy')
  select(b, 'extension')
  select(b, 'mercy')
  assert.ok(b.options.find((o) => o.key === 'extension').disabled)
  b.back()
  b.back()
  select(b, 'mercy')
  select(b, 'extension')
  submit(b, 'spare', 1)
  submit(b, 'act')
  progress(g)
  assert.equal(b.combat.agents[1].state.outcome, 'spared')
  submit(b, 'act')
  submit(b, 'spare')
  submit(b, 'defend')
  progress(g)
  deliver(g, 'tape', 'Heard')
})

for (const ice of [true, false])
  test((ice ? '冰封' : '击败') + '后再查值班簿，现场勘察和异地邮件可跨读档恢复', () => {
    const g = arrive(false),
      b = g.battle
    select(b, 'mercy')
    assert.deepEqual(
      b.options.map((o) => o.key),
      ['spare'],
    )
    b.back()
    submit(b, 'attack')
    submit(b, 'attack')
    submit(b, 'attack')
    progress(g)
    assert.ok(b.combat.agents[0].active)
    if (ice) {
      submit(b, 'defend')
      submit(b, 'magic', 0, 1)
      submit(b, 'defend')
    } else {
      submit(b, 'attack')
      submit(b, 'attack')
      submit(b, 'attack')
    }
    progress(g)
    assert.equal(b.combat.agents[0].state.outcome, ice ? 'frozen' : 'defeated')
    submit(b, 'act', 1, 2)
    submit(b, 'spare', 1)
    submit(b, 'defend')
    progress(g)
    deliver(g, ice ? 'ice' : 'spring', ice ? 'Fixed' : 'Kept')
  })

test('战斗撤离不留下胜利物证，再来时接线员保留通话记忆', () => {
  const g = arrive(false),
    b = g.battle
  submit(b, 'act', 1)
  submit(b, 'act', 1)
  submit(b, 'spare', 1)
  progress(g)
  select(b, 'mercy')
  select(b, 'flee')
  assert.equal(press(g), 'escaped')
  assert.equal(g.world.has('relay.done'), false)
  assert.equal(g.world.entity('evidence'), undefined)
  const h = restore(g)
  talk(h, 'exchange')
  assert.equal(h.world.dialogue.text, h.i18n.t('relay.returned'))
  press(h)
  pick(h, 'connect')
  assert.equal(h.battle.combat.agents.filter((a) => a.active).length, 2)
})
