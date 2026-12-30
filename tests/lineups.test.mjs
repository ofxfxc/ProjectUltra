/** @file 多场次使用实际游戏和剧情事件，不从测试直接写进度。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { assertProject } from '../src/author/index.ts'
import { styles } from '../src/player/index.ts'
import { enlist, releaseRole } from '../src/maker/casting.ts'
import { fresh } from '../src/maker/defaults.ts'
import {
  fixCast,
  addBattle,
  assignRole,
  removeBattle,
  battleUse,
  swapSeats,
} from '../src/maker/battle-book.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { members, findRole } from '../src/maker/project/members.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { wire } from '../src/maker/project/signals.ts'
import {
  challenge,
  lineups,
  onstage,
  battleTitle,
  maxCast,
  maxOnstage,
} from '../src/maker/project/lineups.ts'
import { act, attack, defend, ok, off, spare, turn } from './one-act.mjs'
const copy = (t) => ({ 'zh-CN': t, en: t, ja: t })
const tap = (g) => g.step(1 / 60, off, ok)
function script() {
  const d = fresh()
  const id = addBattle(d)
  const role = enlist(d, undefined, id)
  assert.ok(assignRole(d, id, 'enemy-0', false))
  const actor = findRole(d, role)
  actor.hp = 30
  actor.mercy = 50
  actor.localLook = { target: { size: 21 } }
  const group = d.lineups[1]
  group.name = copy('雨季')
  group.tp = 72
  group.settlement = {
    won: { reward: { gift: 'gold', amount: 7 } },
    safe: { signal: { write: 'on', channel: 'C' }, reward: { gift: 'tea', amount: 2 }, repeat: true },
    quiet: { signal: { write: 'on', channel: 'H' } },
  }
  const p = newPiece('prop-market', { x: 566, y: 334 }, 'talk')
  p.speech = [
    { text: copy(''), auto: true, challenge: true, battle: id },
    { text: copy('没有人受伤。'), tests: [{ key: 'C' }] },
    { text: copy('石板碎了。'), tests: [{ key: 'H' }] },
  ]
  d.pieces = [p]
  return { d, id, role }
}
function enter(g, id) {
  assert.ok(g.world.interact('prop-market'))
  for (let n = 0; n < 6 && !g.battle; n++) tap(g)
  assert.equal(g.battle?.id, id)
  assert.equal(g.battle.combat.tp, 72)
}
function win(g, safe) {
  if (safe) {
    turn(g, act(0), act(1))
    turn(g, spare, defend)
  } else {
    for (let n = 0; n < 2 && !g.battle.finished; n++) turn(g, attack, attack)
  }
  assert.equal(g.battle.stage, 'won')
  tap(g)
  assert.equal(g.battle, undefined)
}
for (const safe of [true, false])
  test('按场次发放奖励并立刻改变下一行，首次领奖与重复信号分别存档 · ' + safe, () => {
    const { d, id, role } = script()
    assert.deepEqual(readDraft(d), d)
    const project = makeGame(readDraft(d))
    assertProject(project)
    assert.deepEqual(
      project.encounters.dusk.enemies.map((e) => e.id),
      ['enemy-0'],
    )
    const g = new Game(project)
    for (let pass = 1; pass <= 2; pass++) {
      enter(g, id)
      const battle = g.battle
      assert.deepEqual(
        battle.combat.agents.map((a) => a.id),
        [role],
      )
      assert.equal(battle.combat.enemies[0].hp, 30)
      const row = { battle, target: { side: 'enemy', id: role } }
      assert.equal(styles.target.resolve(battle.events, {}, row).size, 21)
      win(g, safe)
      assert.equal(g.world.dialogue?.text, safe ? '没有人受伤。' : '石板碎了。')
      assert.ok(g.world.has(challenge(id).set))
      assert.ok(g.world.has(safe ? challenge(id).onSpare : challenge(id).onDefeat))
      assert.ok(!g.world.has('done'))
      assert.equal(g.gold, 7)
      assert.equal(g.bag[0].count, safe ? 2 + pass * 2 : 2)
      for (let n = 0; n < 6 && g.world.dialogue; n++) tap(g)
      assert.ok(!g.world.dialogue)
      assert.ok(g.restore(JSON.parse(JSON.stringify(g.save()))))
    }
    assert.deepEqual(g.events.diagnostics.issues, [])
    g.dispose()
  })
test('单独试战不授予剧情奖励。脚本拦下剧情提交也不能绕路领奖', () => {
  const { d, id } = script()
  const g = new Game(makeGame(d))
  const b = g.encounter(id)
  assert.ok(!b.story)
  b.dispose()
  assert.equal(g.gold, 0)
  g.events.on('script:before', (e) => {
    if (e.data.verdict) e.cancel()
  })
  enter(g, id)
  win(g, true)
  assert.equal(g.gold, 0)
  assert.equal(g.world.has(wire('C')), false)
  assert.equal(g.world.has(challenge(id).set), false)
  assert.deepEqual(g.events.diagnostics.issues, [])
  g.dispose()
})
test('名单、角色库和地图引用分开检查。一次删除不会让现有条件指向下一位', () => {
  const { d, id, role } = script()
  assert.equal(battleTitle(d, id), '雨季')
  assert.equal(removeBattle(d, id), false)
  assert.equal(battleUse(d, id).piece, 'prop-market')
  assert.equal(releaseRole(d, role), false)
  assert.equal(assignRole(d, id, role, false), false)
  assert.ok(assignRole(d, id, 'enemy-0', true))
  assert.equal(swapSeats(d, id, role, -1), false)
  assert.ok(swapSeats(d, id, role, 1))
  assert.deepEqual(
    onstage(d, id).map((a) => a.key),
    ['enemy-0', role],
  )
  assert.deepEqual(
    onstage(d).map((a) => a.key),
    ['enemy-0'],
  )
  d.map.hunt = id
  d.map.behavior = 'chase'
  d.map.talkBattle = id
  d.pieces[0].speech[0] = {
    text: copy('开场？'),
    answers: [{ text: copy('好'), challenge: true, battle: id }],
  }
  let room = makeGame(readDraft(d)).rooms[0]
  assert.equal(room.npcs.find((n) => n.id === 'guide').lines[0].choices[0].encounter, id)
  assert.equal(room.npcs.find((n) => n.id === 'stray').hiddenBy, challenge(id).set)
  assert.equal(room.npcs.find((n) => n.id === 'stray').lines[0].encounter, id)
  assert.equal(removeBattle(d, id), false)
  delete d.map.hunt
  delete d.map.talkBattle
  assert.equal(battleUse(d, id).answer, 0)
  delete d.pieces
  assert.ok(removeBattle(d, id))
  assert.ok(releaseRole(d, role))
  assert.equal(removeBattle(d, 'dusk'), false)
})
test('可用同一队对手安排单人、轮换和六人同场，多次进场不会共用状态或改写出场顺序', () => {
  const d = fresh()
  const before = structuredClone(d)
  assert.equal(lineups(d).length, 1)
  assert.deepEqual(d, before)
  fixCast(d)
  const id = addBattle(d)
  for (let i = 1; i < maxCast; i++) assert.ok(enlist(d, undefined, id))
  assert.equal(enlist(d, undefined, id), undefined)
  const roster = onstage(d, id)
  assert.equal(roster.length, maxOnstage)
  assert.equal(members(d).length, maxCast)
  assert.ok(!assignRole(d, id, 'enemy-10', true))
  const game = new Game(makeGame(readDraft(d)))
  const a = game.encounter(id)
  const b = game.encounter('dusk')
  a.combat.enemies[0].mercy = 44
  a.combat.agents[0].memory.set('tree', true)
  assert.equal(b.combat.enemies[0].mercy, 0)
  assert.equal(b.combat.agents[0].memory.get('tree'), undefined)
  a.dispose()
  b.dispose()
  game.dispose()
})
test('拒绝空场次、重号、缺失角色、悬空追击或台词，以及伪造的奖励', () => {
  const { d, id } = script()
  for (const mutate of [
    (d) => (d.lineups = []),
    (d) => d.lineups.reverse(),
    (d) => d.lineups.push(d.lineups[1]),
    (d) => (d.lineups[0].actors = []),
    (d) => (d.lineups[0].actors = ['enemy-9']),
    (d) => (d.lineups[0].actors = ['enemy-0', 'enemy-0']),
    (d) => (d.lineups[1].tp = 101),
    (d) => (d.lineups[1].settlement.won.reward.amount = -1),
    (d) => (d.lineups[1].settlement.safe.signal.channel = 'X'),
    (d) => d.lineups.pop(),
    (d) => (d.map.hunt = id + '5'),
    (d) => (d.map.talkBattle = 'battle-45'),
    (d) => (d.pieces[0].speech[0].challenge = false),
  ]) {
    const broken = structuredClone(d)
    mutate(broken)
    assert.throws(() => readDraft(broken), RangeError)
  }
})

test('一行和分支同时指定挑战时，选中的分支覆盖默认场次。只提交实际发生的战斗', () => {
  const { d, id } = script()
  d.lineups[0].settlement = { won: { reward: { gift: 'gold', amount: 30 } } }
  d.pieces[0].speech[0] = {
    text: copy('去哪座桥？'),
    challenge: true,
    answers: [{ text: copy('东桥') }, { text: copy('西桥'), challenge: true, battle: id }],
  }
  const g = new Game(makeGame(readDraft(d)))
  assert.ok(g.world.interact('prop-market'))
  assert.ok(g.world.selectChoice(1))
  for (let i = 0; i < 6 && !g.battle; i++) tap(g)
  assert.equal(g.battle?.id, id)
  win(g, true)
  assert.equal(g.gold, 7)
  assert.equal(g.world.has('done'), false)
  assert.ok(g.world.has(challenge(id).set))
  assert.equal(g.world.dialogue?.text, '没有人受伤。')
  assert.deepEqual(g.events.diagnostics.issues, [])
  g.dispose()
})
test('战场信号在下一句对白之前写回，剧情提交被取消时丢弃；两场之间没有残留', async () => {
  const { stageSignal } = await import('../src/maker/project/circuit.ts')
  for (const cancel of [false, true]) {
    const { d, id } = script()
    delete d.lineups[1].settlement
    const g = new Game(makeGame(readDraft(d)))
    if (cancel)
      g.events.on('script:before', (e) => {
        if (e.data.verdict) e.cancel()
      })
    enter(g, id)
    assert.equal(stageSignal(g.battle, 'C', 'toggle'), true)
    assert.equal(g.world.has(wire('C')), false)
    win(g, true)
    assert.equal(g.world.has(wire('C')), !cancel)
    assert.equal(g.world.dialogue?.text, cancel ? undefined : '没有人受伤。')
    assert.deepEqual(g.events.diagnostics.issues, [])
    g.dispose()
  }
})

test('场次可单独改变暗处规则、选令提示和配乐，切换语言或回到默认场次时没有泄漏', async () => {
  const { gamePage, importFile, issue } = await import('../src/maker/files.ts')
  const { d, id } = script()
  const stage = d.lineups[1]
  d.multilingual = true
  stage.song = 'quiet'
  stage.darkness = true
  stage.flavor = { 'zh-CN': '风擦过空心的琴弦。', en: '', ja: '非公開の文章' }
  const g = new Game(makeGame(readDraft(d)))
  const read = (battle) =>
    styles.score.resolve(g.events, { track: 'battle' }, { game: g, battle, scene: 'battle' }).track
  const a = g.encounter(id)
  const b = g.encounter('dusk')
  assert.equal(read(a), 'quiet')
  assert.equal(read(b), 'battle')
  assert.equal(a.combat.darkness, true)
  assert.equal(b.combat.darkness, false)
  assert.equal(a.i18n.resolve(a.spec.flavor), stage.flavor['zh-CN'])
  assert.equal(b.i18n.resolve(b.spec.flavor), d.lines['zh-CN'].flavor)
  assert.equal(g.i18n.use('en'), true)
  assert.equal(a.i18n.resolve(a.spec.flavor), d.lines.en.flavor)
  a.dispose()
  b.dispose()
  g.dispose()
  stage.flavor.en = '{unfinished}'
  assert.deepEqual(issue(d), { battle: id, locale: 'en', key: 'flavor', reason: 'braces' })
  d.multilingual = false
  const page = gamePage(d, { files: { 'src/page.html': '<!-- SCRIPT -->' } })
  assert.ok(!page.includes('非公開の文章'))
  assert.equal(importFile(page).lineups[1].flavor.ja, '')
})

for (const swap of [false, true])
  test('同场混合结局按实例结算，同名换位后对话与存档不串人 · ' + swap, () => {
    const { d, id, role } = script()
    assert.ok(assignRole(d, id, 'enemy-0', true))
    if (swap) assert.ok(swapSeats(d, id, role, 1))
    const group = d.lineups[1]
    delete group.settlement
    d.hp = 30
    group.payouts = {
      [role]: {
        safe: { signal: { write: 'on', channel: 'C' }, reward: { gift: 'gold', amount: 10 } },
        quiet: { signal: { write: 'on', channel: 'H' } },
      },
      'enemy-0': {
        quiet: { reward: { gift: 'gold', amount: 1 } },
        safe: { reward: { gift: 'gold', amount: 89 } },
      },
    }
    assert.deepEqual(readDraft(d), d)
    const g = new Game(makeGame(readDraft(d)))
    const verdicts = []
    g.events.on('script:after', ({ data: { verdict } }) => {
      if (verdict) verdicts.push(verdict)
    })
    for (let run = 1; run <= 2; run++) {
      enter(g, id)
      const seat = group.actors.indexOf(role)
      const foe = 1 - seat
      g.battle.combat.enemies[seat].mercy = 100
      turn(g, { ...spare, target: seat }, { ...attack, target: foe })
      if (!g.battle.finished) turn(g, { ...attack, target: foe }, { ...attack, target: foe })
      assert.equal(g.battle.stage, 'won')
      tap(g)
      assert.equal(g.world.dialogue?.text, '没有人受伤。')
      assert.ok(g.world.has(challenge(id).onDefeat))
      assert.equal(g.gold, 11)
      assert.equal(verdicts.length, run)
      const result = verdicts.at(-1)
      assert.equal(result.spared, false)
      assert.deepEqual(
        result.members,
        group.actors.map((id, index) => ({ id, index, outcome: id === role ? 'spared' : 'defeated' })),
      )
      assert.ok(Object.isFrozen(result.members) && result.members.every(Object.isFrozen))
      for (let n = 0; n < 6 && g.world.dialogue; n++) tap(g)
      assert.ok(!g.world.dialogue)
      assert.ok(g.restore(JSON.parse(JSON.stringify(g.save()))))
    }
    assert.deepEqual(g.events.diagnostics.issues, [])
    g.dispose()
  })
test('临时撤下保留个人奖励，角色离开库后清理引用，拒收孤立项', () => {
  const { d, id, role } = script()
  const g = d.lineups[1]
  g.payouts = { [role]: structuredClone(g.settlement) }
  assert.ok(assignRole(d, id, 'enemy-0', true) && assignRole(d, id, role, false))
  assert.deepEqual(readDraft(d), d)
  assert.ok(releaseRole(d, role))
  assert.equal(g.payouts, undefined)
  assert.deepEqual(readDraft(d), d)
  g.payouts = { [role]: g.settlement }
  assert.throws(() => readDraft(d), /payouts/)
})

test('战斗暂存可按来源取消或改写，后置记录保留真实来源，胜利才交给地图', async () => {
  const { stageSignal } = await import('../src/maker/project/circuit.ts')
  const { d, id, role } = script()
  delete d.lineups[1].settlement
  const g = new Game(makeGame(readDraft(d)))
  enter(g, id)
  const b = g.battle
  const got = []
  const off = g.events.on(
    'user:pier.stage',
    (e) => {
      if (e.data.channel === 'A') e.cancel()
      if (e.data.channel === 'B') {
        e.data.channel = 'C'
        e.data.source = 'other'
      }
      if (e.data.channel === 'F') e.data.write = 'invalid'
    },
    { target: role },
  )
  g.events.on('user:pier.staged', (e) => got.push([e.target, e.data]))
  assert.equal(stageSignal(b, 'A', 'toggle', role), undefined)
  assert.equal(stageSignal(b, 'B', 'toggle', role, 'move-2'), true)
  assert.equal(stageSignal(b, 'F', 'on', role), undefined)
  assert.deepEqual(got, [
    [
      role,
      {
        channel: 'C',
        write: 'toggle',
        before: false,
        after: true,
        source: role,
        move: 'move-2',
        battle: id,
      },
    ],
  ])
  assert.equal(g.diagnostics.issues.at(-1).code, 'battle-signal')
  assert.equal(g.world.has(wire('C')), false)
  assert.equal(b.combat.agents[0].memory.get(wire('C')), true)
  assert.equal(b.combat.agents[0].memory.get(wire('B')), false)
  off()
  win(g, true)
  assert.equal(g.world.has(wire('C')), true)
  assert.equal(g.world.has(wire('B')), false)
  assert.equal(stageSignal(b, 'B', 'toggle'), undefined)
  g.dispose()
})

test('在真实波次擦弹，标记先传给角色的选招记忆。剧情胜利时才出现在地图', async () => {
  const { newCue } = await import('../src/maker/project/chart/model.ts')
  for (const veto of [false, true]) {
    const { d, id, role } = script()
    const seed = {
      ...newCue('fire', []),
      id: 'seed',
      repeat: 1,
      count: 1,
      x: 56,
      y: 50,
      speed: 0,
      warning: 0,
      size: 10,
    }
    const mark = {
      ...newCue('mark', []),
      id: 'chime',
      send: { channel: 'O', write: 'on' },
      when: { from: 'seed', on: 'graze', limit: 1, age: 0, consume: true },
    }
    for (const w of d.waves) w.chart = { duration: 700, grid: false, cues: [seed, mark] }
    const g = new Game(makeGame(readDraft(d)))
    enter(g, id)
    const b = g.battle
    const attempts = [],
      staged = []
    g.events.on('user:pier.cue', (e) => {
      if (e.target !== 'chime') return
      attempts.push(e.data)
      if (veto) e.cancel()
      else e.data.cue.send.channel = 'P'
    })
    g.events.on('user:pier.staged', ({ data }) => staged.push(data))
    turn(g, defend, defend)
    assert.equal(attempts.length, 1)
    assert.equal(attempts[0].origin, 1)
    assert.equal(attempts[0].source, 0)
    assert.equal(staged.length, veto ? 0 : 1)
    if (!veto) {
      assert.equal(staged[0].source, role)
      assert.equal(staged[0].move, 'chart/0/chime')
    }
    assert.equal(b.combat.agents[0].memory.get(wire('P')), !veto)
    assert.equal(g.world.has(wire('P')), false)
    win(g, true)
    assert.equal(g.world.has(wire('P')), !veto)
    assert.equal(g.world.has(wire('O')), false)
    assert.equal(mark.send.channel, 'O')
    assert.equal(g.diagnostics.issues.length, 0)
    g.dispose()
  }
})

test('新建单人剧本未编写选招逻辑时，标记也能传信', async () => {
  const { newCue } = await import('../src/maker/project/chart/model.ts')
  const d = fresh()
  const p = newPiece('prop-market', { x: 566, y: 334 }, 'talk')
  p.speech = [{ text: copy(''), auto: true, challenge: true }]
  d.pieces = [p]
  const chime = { ...newCue('mark', []), send: { channel: 'K', write: 'on' } }
  d.waves[0].chart = { duration: 600, grid: false, cues: [chime] }
  const g = new Game(makeGame(readDraft(d)))
  assert.ok(g.world.interact('prop-market'))
  for (let n = 0; n < 6 && !g.battle; n++) tap(g)
  assert.equal(g.battle?.id, 'dusk')
  turn(g, defend, defend)
  assert.equal(g.battle.combat.agents[0].memory.get(wire('K')), true)
  assert.equal(g.world.has(wire('K')), false)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
