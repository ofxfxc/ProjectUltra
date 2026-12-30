/** @file 一次状态变更应同时影响回合次序、智能提示、菜单、费用和演出。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat, Encounter, I18n, departureSeal, playback, targetReadout } from '../src/engine/index.ts'

const hero = {
  name: '澜',
  hp: 60,
  attack: 18,
  skills: [
    { name: '晚安', cost: 20, effect: { pacify: true } },
    { name: '熄灯', cost: 30, effect: { pacify: true, all: true } },
    { name: '拆线', cost: 5, effect: { dispel: 'thread' } },
  ],
}
const thread = { id: 'thread', name: '缠线', turns: 3, seal: 'spare' }
const bell = { id: 'bell', name: '铃声', turns: 2, seal: 'pacify' }
const foe = {
  name: '线团',
  hp: 27,
  openingStatuses: [thread],
  acts: [
    { name: '梳理', mercy: 100 },
    { name: '放开', mercy: 0, perform: () => ({ dispel: 'thread' }) },
    { name: '打结', mercy: 0, perform: () => ({ status: thread }) },
    { name: '急救', mercy: 0, perform: () => ({ dispel: 'thread', status: bell }) },
  ],
}
const act = (index = 0) => ({ kind: 'act', target: 0, index })
const offer = { kind: 'spare', target: 0 },
  defend = { kind: 'defend', target: 0 },
  magic = (index = 0) => ({ kind: 'magic', target: 0, index })
function round(b, ...actions) {
  for (const c of actions) assert.ok(b.plan(c), JSON.stringify(c))
  return b.resolve()
}
function scene(members = 1) {
  return new Encounter(
    {
      enemies: [foe, { ...foe, name: '毛球' }],
      waves: [() => ({ duration: 0.6, box: { left: 40, right: 180, top: 12, bottom: 180 } })],
    },
    Array.from({ length: members }, () => hero),
  )
}

test('饶恕仍可预选且保留 100%，先解除再饶恕能在同轮离场', () => {
  const c = new Combat([hero, hero], [foe])
  const first = round(c, act(), offer)
  assert.match(first[1], /缠线/)
  assert.equal(c.phase, 'wave')
  assert.equal(c.enemies[0].mercy, 100)
  assert.equal(c.enemies[0].spared, false)
  c.endWave()
  round(c, act(1), offer)
  assert.equal(c.phase, 'won')
  assert.equal(c.enemies[0].outcome, 'spared')
  assert.ok(c.results[0].changes.find((x) => x.toggledSpare))
  assert.equal(foe.openingStatuses[0].turns, 3)
})
test('提前解开不会重排之前的行动。实际命中帧才出现可饶恕姿势', () => {
  const b = scene(2),
    c = b.combat
  round(c, act(), offer)
  c.endWave()
  assert.equal(b.options.find((o) => o.text === c.i18n.t('cmd.spare'))?.highlight, undefined)
  round(c, offer, act(1))
  assert.equal(c.enemies[0].spared, false)
  b.stage = 'log'
  b.elapsed = 0.6
  assert.ok(playback(b).foes[0].spareSealed)
  assert.notEqual(playback(b).foes[0].state, 'ready')
  b.elapsed = 0.79
  assert.equal(playback(b).foes[0].state, 'ready')
  c.endWave()
  b.stage = 'command'
  assert.equal(b.options[4].highlight, true)
  round(c, act(2), offer)
  assert.equal(c.enemies[0].spared, false)
  b.stage = 'log'
  b.elapsed = 0
  assert.equal(playback(b).foes[0].state, 'ready')
  b.elapsed = 0.4
  assert.equal(playback(b).foes[0].spareSealed, true)
})
test('同时禁止两种离场，未命中任何目标的安眠不扣费；群体安眠逐人判断且只扣一次', () => {
  const locked = { ...foe, openingStatuses: [{ ...thread, seal: 'peace' }] }
  const c = new Combat([hero], [locked, foe], [], 64)
  round(c, defend)
  for (let i = 0; i < 2; i++) c.respond(i, { fatigue: 100, mercy: 100 })
  c.endWave()
  const tp = c.tp
  assert.ok(c.enemies.every((e) => e.tired))
  const fail = round(c, magic())
  assert.match(fail[0], /缠线/)
  assert.equal(c.tp, tp)
  assert.equal(c.results[0].cost, 0)
  assert.ok(c.enemies.every((e) => !e.spared))
  c.endWave()
  round(c, magic(1))
  assert.equal(c.tp, tp - 30)
  assert.equal(c.enemies[0].spared, false)
  assert.equal(c.enemies[1].outcome, 'pacified')
  c.endWave()
  assert.equal(departureSeal(c.enemies[0], 'pacify'), undefined)
  round(c, magic())
  assert.equal(c.phase, 'won')
})
test('同名状态仅更换限制也发布快照。光标停留时收到一次添加、一次变更和一次移除', () => {
  const b = scene()
  const track = [],
    rows = []
  b.scope.on('battle:status', ({ data }) => {
    if (data.index === 0) track.push(data)
  })
  b.scope.on('menu:target', ({ data }) => rows.push(data.current))
  b.choose(0)
  assert.equal(departureSeal(targetReadout(b), 'spare').name, '缠线')
  assert.match(b.options[0].hint, /缠线/)
  const tick = () => b.step(0.016, new Set(), new Set())
  const start = track.length
  assert.ok(b.combat.affect('enemy', 0, { ...thread, seal: 'pacify' }))
  tick()
  assert.equal(track.length, start + 1)
  assert.equal(track.at(-1).kind, 'update')
  assert.equal(track.at(-1).previous.seal, 'spare')
  assert.ok(departureSeal(rows.at(-1), 'pacify'))
  assert.ok(b.combat.dispel('enemy', 0, 'thread'))
  assert.ok(!b.combat.dispel('enemy', 0, 'thread'))
  tick()
  assert.equal(track.at(-1).kind, 'remove')
  assert.equal(rows.at(-1).statuses, undefined)
  assert.equal(rows.length, 3)
  assert.ok(departureSeal(b.combat.enemies[1], 'spare'))
})
test('护盾破碎保留其他限制，弹反、法术和行动可移除指定效果', () => {
  const c = new Combat([hero], [foe], [], 45)
  c.affect('enemy', 0, { ...thread, shield: 1 })
  round(c, defend)
  c.respond(0, { damage: 1 })
  assert.equal(c.enemies[0].hp, 27)
  assert.ok(departureSeal(c.enemies[0], 'spare'))
  c.respond(0, { dispel: 'thread', status: bell })
  assert.deepEqual(c.enemies[0].statuses, [bell])
  c.endWave()
  c.affect('enemy', 0, thread)
  round(c, magic(2))
  assert.deepEqual(
    c.enemies[0].statuses.map((x) => x.id),
    ['bell'],
  )
})
test('错误的限制、重复编号和无效解除返回值被拒绝，行动失败不泄漏到真实战场', () => {
  for (const openingStatuses of [
    [thread, thread],
    [{ ...thread, seal: 'no' }],
    true,
    [{ ...thread, turns: 0 }],
  ])
    assert.throws(() => new Combat([hero], [{ ...foe, openingStatuses }]), RangeError)
  const c = new Combat(
    [hero, hero],
    [{ ...foe, acts: [...foe.acts, { name: '坏', mercy: 1, perform: () => ({ dispel: '' }) }] }],
  )
  assert.throws(() => round(c, act(1), act(4)), /坏/)
  assert.ok(departureSeal(c.enemies[0], 'spare'))
  assert.equal(c.phase, 'plan')
  assert.equal(c.plans.length, 2)
})
test('状态和对象名称在三种语言中延迟解析，封锁提示不泄漏翻译键', () => {
  for (const locale of ['en', 'ja', 'zh-CN']) {
    const i = new I18n(locale)
    const c = new Combat(
      [hero, hero],
      [{ ...foe, openingStatuses: [{ ...thread, name: '@cmd.attack' }] }],
      [],
      0,
      i,
    )
    const text = round(c, act(), offer)[1]
    assert.ok(text.includes(i.t('cmd.attack')) && text.includes('线团'), text)
  }
})

test('单独解除时若目标已经自行解开，不消耗任何 TP', () => {
  const c = new Combat([hero, hero], [foe], [], 26)
  round(c, act(1), magic(2))
  assert.equal(c.tp, 26)
  assert.equal(c.results[1].cost, 0)
})

test('持续状态只暂停倒数，护盾仍吸收、每波仍结算，换为限时后按新期限到期', () => {
  const b = scene()
  const c = b.combat,
    events = []
  b.scope.on('battle:status', ({ data }) => {
    if (data.index === 0 && data.id === 'thread') events.push(data)
  })
  assert.throws(() => c.affect('enemy', 0, { ...thread, sustain: 1 }), RangeError)
  c.affect('enemy', 0, { ...thread, sustain: true })
  b.step(0.016, new Set(), new Set())
  assert.equal(events.at(-1).kind, 'update')
  assert.equal(events.at(-1).current.sustain, true)
  c.affect('enemy', 0, { ...thread, turns: 1, sustain: true, regen: -1, shield: 2 })
  for (let i = 0; i < 5; i++) {
    round(c, defend)
    if (i === 0) c.respond(0, { damage: 2 })
    c.endWave()
  }
  assert.equal(c.enemies[0].hp, foe.hp - 5)
  assert.equal(departureSeal(c.enemies[0], 'spare').turns, 1)
  assert.equal(departureSeal(c.enemies[0], 'spare').shield, 0)
  c.affect('enemy', 0, { ...thread, turns: 1 })
  round(c, defend)
  c.endWave()
  assert.equal(departureSeal(c.enemies[0], 'spare'), undefined)
  b.dispose()
})
