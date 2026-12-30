/** @file 用正式对话、选令和弹幕接触检验编队。命中点、发声者、动作来源由当前敌人实例提供。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { assertProject } from '../src/author/index.ts'
import { fresh, preset } from '../src/maker/defaults.ts'
import { enlist, moveRole } from '../src/maker/casting.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { nextRule } from '../src/maker/project/tactics.ts'
import { wire } from '../src/maker/project/signals.ts'
import { languages } from '../src/maker/project/draft.ts'
import { turn, act, spare, attack, defend, ok, off } from './one-act.mjs'

function match(d) {
  const project = makeGame(readDraft(d))
  assertProject(project)
  const game = new Game(project)
  assert.ok(game.world.interact('guide'))
  for (let i = 0; i < 8 && !game.battle; i++) game.step(1 / 60, off, ok)
  const b = game.battle
  assert.ok(b?.story)
  const intents = [],
    accepted = []
  b.scope.on('team:intents', ({ data }) => intents.push(data.intents))
  b.scope.on('team:ready', ({ data }) => accepted.push(data.accepted))
  const shots = [],
    fields = []
  b.scope.on('bullet:spawn', ({ data: { bullet, arena } }) => {
    const { dx, dy, source, trace, damage } = bullet
    shots.push({ source, trace, dx, dy, damage, at: arena.globalTime })
  })
  b.scope.on('wave:start', ({ data }) => fields.push(data.arena.mode))
  function stop() {
    assert.deepEqual(game.diagnostics.issues, [])
    game.dispose()
  }
  return { g: game, b, intents, accepted, shots, fields, stop }
}
function duo() {
  const d = fresh()
  d.multilingual = true
  const id = enlist(d)
  d.waves = ['free', 'dash'].map((mode, i) => ({
    ...preset(mode),
    speed: 145 + 30 * i,
    beat: 320,
    damage: 2 + i,
    columns: ['o.......', ...Array(7).fill('........')],
  }))
  d.enemyVoice = 5
  d.foes[0].enemyVoice = 7
  for (const lang of languages) {
    d.foes[0].lines[lang].moth = 'Rain ' + lang
    d.foes[0].lines[lang].taunt = 'Second ' + lang
  }
  assert.equal(id, 'enemy-1')
  return d
}
function rules(role, ...changes) {
  const list = []
  for (const patch of changes) list.push({ ...nextRule(list, 0), tests: [], ...patch })
  role.tactics = { rules: list, fallback: 'rest' }
}
test('合奏保留每个敌人的弹源、声线、方向、起拍和强度。队友离开后保留自己的站位与谱面', () => {
  const d = duo()
  rules(d, { wave: 0 })
  rules(d.foes[0], { wave: 1 })
  const { g, b, intents, accepted, shots, fields, stop } = match(d)
  assert.deepEqual(
    b.combat.agents.map((a) => a.id),
    ['enemy-0', 'enemy-1'],
  )
  for (const lang of languages) {
    g.i18n.use(lang)
    assert.equal(g.i18n.resolve(b.combat.enemies[1].name), 'Rain ' + lang)
  }
  turn(g, act(0), defend)
  assert.deepEqual(
    intents.at(-1).map((i) => i.lines[0].voice),
    [5, 7],
  )
  assert.equal(g.i18n.resolve(intents.at(-1)[1].lines[0].text), 'Second ja')
  assert.deepEqual(fields, ['free'])
  assert.deepEqual(
    shots.map((s) => [s.source, s.dx, s.damage]),
    [
      [0, -145, 2],
      [1, 175, 3],
    ],
  )
  assert.ok(Math.abs(shots[1].at - shots[0].at - 0.175) < 0.01)
  turn(g, act(1), spare)
  assert.ok(!b.combat.agents[0].active)
  assert.equal(b.combat.enemies[0].outcome, 'spared')
  assert.deepEqual(
    accepted.at(-1).map((i) => i.source),
    [1],
  )
  assert.deepEqual(fields, ['free', 'dash'])
  assert.deepEqual(
    shots.map((s) => s.source),
    [0, 1, 1],
  )
  stop()
})

test('同一规则号各管各的。锁定指令可合并，优先菜单覆盖，临时信号只在胜利后提交一次', () => {
  const d = duo()
  rules(d, {
    send: { channel: 'B', write: 'toggle' },
    lock: 'attack',
    menu: 'reverse',
    priority: 5,
    wave: 'rest',
    limit: 1,
  })
  rules(d.foes[0], {
    send: { channel: 'H', write: 'on' },
    lock: 'item',
    menu: 'drift',
    priority: 3,
    wave: 'rest',
    limit: 1,
  })
  const { g, b, shots, stop } = match(d)
  turn(g, act(0), defend)
  assert.equal(shots.length, 0)
  assert.deepEqual(b.menu.locked, ['attack', 'item'])
  assert.equal(b.menu.reverse, true)
  for (const agent of b.combat.agents) {
    assert.equal(agent.memory.get(wire('B')), true)
    assert.equal(agent.memory.get(wire('H')), true)
  }
  assert.equal(g.world.has(wire('B')), false)
  turn(g, act(1), spare)
  assert.equal(b.menu.locked, undefined)
  turn(g, { ...act(0), target: 1 }, defend)
  turn(g, { ...act(1), target: 1 }, { ...spare, target: 1 })
  if (g.battle) g.step(0.05, off, ok)
  assert.equal(g.world.has(wire('B')), true)
  assert.equal(g.world.has(wire('H')), true)
  assert.ok(g.world.has('safe'))
  stop()
})

test('饶恕同伴或打倒同伴会触发不同招式，按编号读取离场者。交换阵位后结果不变', () => {
  for (const peaceful of [true, false]) {
    const d = duo()
    d.hp = 30
    const respond = (fact, wave) => ({ wave, tests: [{ fact, who: 'enemy-0', op: 'eq', value: 1 }] })
    rules(d.foes[0], respond('spared', 0), respond('defeated', 1))
    moveRole(d, 'enemy-1', -1)
    const { g, b, accepted, stop } = match(d)
    if (peaceful) {
      turn(g, { ...act(0), target: 1 }, defend)
      turn(g, { ...act(1), target: 1 }, { ...spare, target: 1 })
    } else turn(g, { ...attack, target: 1 }, { ...attack, target: 1 })
    assert.deepEqual(
      accepted.at(-1).map((i) => [i.source, i.move]),
      [[0, peaceful ? 'rule-1' : 'rule-2']],
    )
    stop()
  }
})

test('三人独奏按在场顺序轮换，未出手不扣次数。换人后同伴的个人条件仍然成立', () => {
  const d = duo()
  enlist(d)
  d.conduct = 'solo'
  for (const actor of [d, ...d.foes])
    rules(actor, { limit: 1, wave: 'rest', tests: [{ fact: 'present', op: 'eq', value: 3 }] })
  const { g, b, accepted, stop } = match(d)
  for (let i = 0; i < 3; i++) {
    turn(g, defend, defend)
    assert.deepEqual(
      accepted.at(-1).map((t) => t.source),
      [i],
    )
    assert.deepEqual(
      b.combat.agents.map((a) => a.timesUsed('rule-1')),
      [0, 1, 2].map((k) => (k <= i ? 1 : 0)),
    )
  }
  stop()
})
test('轮流领奏每回合只改变共享心形，两个来源都真正发射', () => {
  const d = duo()
  rules(d, { wave: 0 })
  rules(d.foes[0], { wave: 1 })
  d.conduct = 'rotate'
  const { g, fields, shots, stop } = match(d)
  for (let i = 0; i < 4; i++) turn(g, defend, defend)
  assert.deepEqual(fields, ['free', 'dash', 'free', 'dash'])
  assert.deepEqual(
    shots.map((s) => s.source),
    [0, 1, 0, 1, 0, 1, 0, 1],
  )
  stop()
})

test('无选招表的两名对手轮值，两套谱面都能在各自回合播到', () => {
  const d = duo()
  d.conduct = 'solo'
  const { g, shots, fields, stop } = match(d)
  for (let i = 0; i < 4; i++) turn(g, defend, defend)
  assert.deepEqual(fields, ['free', 'dash', 'dash', 'free'])
  assert.deepEqual(
    shots.map((s) => [s.source, s.damage]),
    [
      [0, 2],
      [1, 3],
      [0, 3],
      [1, 2],
    ],
  )
  stop()
})

test('选敌和明细采用各自的列数。下一轮招式逐项覆盖分页，按优先级和实际出手判定，随后复原', () => {
  const d = duo()
  rules(d, { wave: 'rest', targetPage: 'single', listPage: 'single', priority: 4, limit: 1 })
  rules(d.foes[0], { wave: 'rest', targetPage: 'double', priority: 5, limit: 1 })
  const { g, b, stop } = match(d)
  function sample() {
    b.choose(1)
    assert.equal(b.stage, 'target')
    const size = b.pageSize
    b.choose(0)
    assert.equal(b.stage, 'detail')
    const list = b.pageSize
    b.back()
    b.back()
    assert.equal(b.stage, 'command')
    return [size, list]
  }
  assert.deepEqual(sample(), [3, 6])
  turn(g, defend, defend)
  assert.deepEqual(sample(), [6, 3])
  turn(g, defend, defend)
  assert.deepEqual(sample(), [3, 6])
  stop()
})

test('单列设置适用于没有出招表的项目。拒绝无效列数与非布尔默认设置', () => {
  const d = duo()
  d.tuning = { singleTargets: false, singleLists: true }
  const { b, stop } = match(d)
  b.choose(1)
  assert.equal(b.pageSize, 6)
  b.choose(0)
  assert.equal(b.pageSize, 3)
  stop()
  d.tuning.singleTargets = 1
  assert.throws(() => readDraft(d), /singleTargets/)
  delete d.tuning
  rules(d, { targetPage: 'three' })
  assert.throws(() => readDraft(d), /targetPage/)
  rules(d, { listPage: null })
  assert.throws(() => readDraft(d), /listPage/)
})
test('两名对手同轮出手各改自己的气泡与选敌行。公共 TP 与判定按优先级逐字段组合，下一轮自动释放', async () => {
  const { styles } = await import('../src/player/index.ts')
  const d = duo()
  d.look = { target: { readout: 'conceal' }, gauge: { flow: 'up' } }
  d.localLook = { target: { hp: '#121212' } }
  rules(d, {
    priority: 3,
    limit: 1,
    wave: 0,
    look: {
      gauge: { flow: 'right', ticks: 4 },
      bubble: { color: '#ee8899' },
      target: { readout: 'hp' },
      strike: { direction: 'reverse' },
    },
  })
  rules(d.foes[0], {
    priority: 4,
    limit: 1,
    wave: 1,
    look: { gauge: { flow: 'left' }, bubble: { size: 21 }, target: { hp: '#111122' } },
  })
  const { b, g, stop } = match(d)
  const gauge = () => styles.gauge.resolve(b.events, {}, { battle: b })
  const speaker = (source) => styles.bubble.resolve(b.events, {}, { battle: b, line: { source } })
  const hp = (i) =>
    styles.target.resolve(
      b.events,
      { meters: [{ id: 'hp', fraction: 1, text: '100%', title: 'HP', fill: '#aaa', empty: '#000' }] },
      { battle: b, target: { side: 'enemy', id: 'enemy-' + i, hp: 15, maxHp: 15 } },
    ).meters[0]
  const applied = [],
    ended = []
  b.scope.on('user:pier.lookApplied', ({ data }) => applied.push(data.actor))
  b.scope.on('user:pier.lookEnded', ({ data }) => ended.push(data.actor))
  assert.deepEqual(gauge(), { flow: 'up' })
  turn(g, defend, defend)
  assert.deepEqual(applied, ['enemy-0', 'enemy-1'])
  assert.deepEqual(speaker(0), { color: '#ee8899' })
  assert.deepEqual(speaker(1), { size: 21 })
  assert.deepEqual(gauge(), { flow: 'left', ticks: 4 })
  assert.equal(hp(0).text, '15/15')
  assert.equal(hp(0).fill, '#121212')
  assert.equal(hp(1).text, '?')
  assert.equal(hp(1).fill, '#111122')
  assert.equal(ended.length, 0)
  turn(g, defend, defend)
  assert.deepEqual(ended.sort(), ['enemy-0', 'enemy-1'])
  assert.deepEqual(gauge(), { flow: 'up' })
  assert.deepEqual(speaker(0), {})
  assert.equal(hp(0).text, '?')
  stop()
})
test('每次出手仅请求一次，插件可以取消或改写。当回合退场时也能提前撤下，技能数据保持原值', async () => {
  const { styles } = await import('../src/player/index.ts')
  const d = duo()
  d.look = { gauge: { ticks: 3 } }
  rules(d, { wave: 'rest', look: { gauge: { ticks: 1, flow: 'left' } } })
  rules(d.foes[0], { wave: 'rest', look: { gauge: { ticks: 2 } } })
  const { b, g, stop } = match(d)
  const gauge = () => styles.gauge.resolve(b.events, {}, { battle: b })
  const changes = []
  b.scope.on('user:pier.look', (e) => {
    changes.push([e.target, e.data.move])
    if (e.target === 'enemy-1') e.cancel()
    else e.data.look.gauge.ticks = 8
  })
  const erased = []
  b.scope.on('user:pier.lookEnded', ({ target }) => erased.push(target))
  turn(g, act(0), defend)
  assert.deepEqual(gauge(), { ticks: 8, flow: 'left' })
  assert.deepEqual(gauge(), { ticks: 8, flow: 'left' })
  assert.deepEqual(changes, [
    ['enemy-0', 'rule-1'],
    ['enemy-1', 'rule-1'],
  ])
  assert.equal(d.tactics.rules[0].look.gauge.ticks, 1)
  let beforeNext
  b.scope.on('team:intents', () => {
    beforeNext = gauge()
  })
  turn(g, act(1), spare)
  assert.deepEqual(erased, ['enemy-0'])
  assert.deepEqual(beforeNext, { ticks: 3 })
  assert.deepEqual(gauge(), { ticks: 3 })
  assert.equal(changes.length, 3)
  stop()
})
