import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, topActivity } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const none = new Set(),
  ok = new Set(['ok'])
const battle = () => new Game(project).encounter('relay')
function choose(b, key) {
  const i = b.options.findIndex((o) => o.key === key)
  assert.ok(i >= 0, key)
  b.choose(i)
}
function signal(b, target, notes = 3) {
  choose(b, 'act')
  b.choose(target)
  b.choose(1)
  assert.equal(topActivity(b.events).id, 'nightline/sync')
  for (let frame = 1; frame <= 185; frame++) {
    const press = [60, 102, 144].slice(0, notes).includes(frame)
    b.step(1 / 60, none, press ? ok : none)
  }
  assert.ok(!topActivity(b.events))
}
function nextRound(b) {
  assert.equal(b.stage, 'log')
  for (let i = 0; i < 900 && b.stage !== 'command'; i++)
    b.step(1 / 60, none, ['speech', 'log'].includes(b.stage) ? ok : none)
  assert.equal(b.stage, 'command')
}
function unplug(b) {
  choose(b, 'mercy')
  assert.equal(topActivity(b.events).id, 'nightline/unplug')
  b.step(2, none, none)
  assert.deepEqual(
    b.options.map((o) => o.key),
    ['spare'],
  )
  assert.ok(b.options[0].hint.includes('逃跑'))
  b.back()
}

test('打开仁慈才触发抢线，撤销成绩不解锁。两次对准后在结算时拿回同一条指令', () => {
  const b = battle()
  unplug(b)
  signal(b, 0)
  assert.equal(b.combat.plans[0].command.data, 3)
  b.back()
  assert.equal(b.combat.plans.length, 0)
  choose(b, 'mercy')
  assert.equal(b.options.length, 1)
  assert.ok(!topActivity(b.events))
  b.back()
  signal(b, 1, 2)
  choose(b, 'defend')
  choose(b, 'defend')
  assert.equal(b.combat.enemies[1].mercy, 74)
  assert.equal(b.combat.agents[1].memory.get('freed'), true)
  nextRound(b)
  choose(b, 'mercy')
  choose(b, 'flee')
  assert.equal(b.stage, 'escaped')
  assert.equal(b.departure.id, 'hang-up')
  assert.deepEqual(b.events.diagnostics.issues, [])
})

test('中止接线留在当前行动，提前接通也能绕过拦截。回合中途撤离不结算待发行动', () => {
  const b = battle()
  choose(b, 'act')
  b.choose(0)
  b.choose(1)
  b.step(0.25, none, new Set(['back']))
  assert.equal(b.combat.plans.length, 0)
  assert.equal(b.stage, 'detail')
  b.back()
  b.back()
  signal(b, 0)
  choose(b, 'defend')
  choose(b, 'defend')
  assert.equal(b.combat.enemies[0].mercy, 100)
  nextRound(b)
  choose(b, 'defend')
  choose(b, 'mercy')
  assert.equal(topActivity(b.events), undefined)
  choose(b, 'flee')
  assert.equal(b.stage, 'escaped')
  assert.equal(b.combat.round, 1)
  assert.deepEqual(b.events.diagnostics.issues, [])
})

test('同伴和平离场或冰封后，留下的接线员各自决定独白、异常状态与攻击线路', () => {
  for (const frozen of [true, false]) {
    const b = battle()
    unplug(b)
    if (frozen) {
      b.combat.enemies[0].hp = 58
      choose(b, 'defend')
      assert.ok(b.submit({ kind: 'magic', target: 0, index: 1 }))
      choose(b, 'defend')
    } else {
      signal(b, 0)
      choose(b, 'mercy')
      choose(b, 'spare')
      b.choose(0)
      choose(b, 'defend')
    }
    const partner = b.combat.agents[1]
    assert.equal(partner.memory.get('missing'), frozen ? 'frozen' : 'spared')
    b.step(1 / 60, none, ok)
    assert.equal(b.intents.length, 1)
    assert.equal(b.intents[0].source, 1)
    assert.equal(b.intents[0].wave, 1)
    assert.equal(b.intents[0].lines[0].text, frozen ? '@relay.lossB' : '@relay.soloB')
    assert.equal(b.intents[0].inflict?.id, frozen ? 'noise' : undefined)
    assert.deepEqual(b.events.diagnostics.issues, [])
  }
})
