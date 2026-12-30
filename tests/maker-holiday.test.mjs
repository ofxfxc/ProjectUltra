/** @file 《影子放假那天》逐步操作。只提交移动、确认和实际命令，不修改剧情进度。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, worldCamera, topActivity } from '../src/engine/index.ts'
import { dayOff } from '../src/maker/examples/holiday.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { wire } from '../src/maker/project/signals.ts'
import { languages, readDraft } from '../src/maker/project/draft.ts'
import { issue } from '../src/maker/files.ts'
import { assertProject } from '../src/author/index.ts'
import { Journal } from '../src/maker/editor/monitor/journal.ts'
import { ok, off } from './one-act.mjs'
const tap = (g) => g.step(1 / 60, off, ok)
const has = (g, k) => g.world.has(wire(k))
const reload = (g) => assert.ok(g.restore(JSON.parse(JSON.stringify(g.save()))))
const eye = (g) => worldCamera(g.world).director.current
function tick(g, n = 1, key) {
  for (let i = 0; i < n; i++) g.step(1 / 60, off, !i && key ? new Set([key]) : off)
}
function move(g, to, axis = 'x') {
  const w = g.world,
    r = Math.sign(to - w.hero[axis])
  const held = new Set([axis === 'x' ? (r > 0 ? 'right' : 'left') : r > 0 ? 'down' : 'up'])
  for (let j = 0; j < 380 && !w.dialogue && r * (to - w.hero[axis]) > 1; j++) g.step(1 / 60, held, off)
  tick(g)
}
function say(g, ...picks) {
  const w = g.world,
    heard = []
  for (let i = 0; i < 48 && w.dialogue && !g.battle; i++) {
    const d = w.dialogue
    heard.push(g.i18n.resolve(d.text))
    if (d.choices?.length) assert.ok(w.selectChoice(picks.shift() ?? 0))
    tap(g)
  }
  assert.ok(!w.dialogue || g.battle)
  assert.deepEqual(picks, [])
  return heard
}
function use(g, id, ...picks) {
  assert.equal(
    g.world.nearby?.id,
    'prop-' + id,
    JSON.stringify(g.world.hero) + ' near ' + g.world.nearby?.id,
  )
  tap(g)
  return say(g, ...picks)
}
function start(locale = 'zh-CN') {
  const d = dayOff(locale)
  assert.equal(issue(d), undefined)
  const project = makeGame(readDraft(JSON.parse(JSON.stringify(d))))
  assertProject(project)
  return new Game(project)
}
function lift(g, save = false) {
  move(g, 184)
  move(g, 260, 'y')
  assert.equal(say(g).length, 5)
  tick(g, 42)
  assert.equal(g.world.followerStatus(0), 'moving')
  assert.equal(eye(g), 'shadow')
  if (save) reload(g)
  assert.equal(eye(g), 'shadow')
  tick(g, 122)
  assert.equal(g.world.followerStatus(0), 'arrived')
  assert.equal(g.world.followers[0].x, 564)
  assert.equal(g.world.followers[0].dir, 'left')
  assert.equal(has(g, 'B'), true)
  if (save) reload(g)
  tick(g, 183)
  assert.equal(has(g, 'D'), true)
  assert.equal(eye(g), 'sky')
  assert.equal(g.world.followerStatus(0), 'trail')
  use(g, 'up')
  assert.equal(g.world.room.id, 'room-span')
  tick(g, 60)
}
function cross(g) {
  assert.equal(eye(g), 'diagonal')
  tick(g, 22, 'view')
  assert.equal(has(g, 'E'), false)
  tick(g, 62)
  assert.equal(eye(g), 'sky')
  assert.equal(has(g, 'E'), true)
  move(g, 550)
  assert.ok(g.world.hero.x > 546)
}
for (const lang of languages)
  test('天台分队，半途读档，转到正上方架桥 · ' + lang, () => {
    const g = start(lang)
    lift(g, true)
    const before = use(g, 'manual')
    assert.equal(before.length, 1)
    assert.match(before[0], /V/)
    assert.equal(has(g, 'E'), false)
    cross(g)
    reload(g)
    assert.equal(has(g, 'E'), true)
    tick(g, 78, 'view')
    assert.equal(eye(g), 'near')
    tick(g, 64, 'previous')
    assert.equal(eye(g), 'sky')
    move(g, 205)
    assert.doesNotMatch(use(g, 'manual')[0], /V/)
    assert.deepEqual(g.diagnostics.issues, [])
    g.dispose()
  })
test('先试电梯再离开踏板，独立等待、归队与落物不重复', () => {
  const g = start()
  move(g, 184)
  use(g, 'call')
  tick(g, 330)
  assert.ok(has(g, 'B') && !has(g, 'C') && !has(g, 'D'))
  reload(g)
  assert.equal(g.world.followerStatus(0), 'arrived')
  move(g, 128)
  use(g, 'mail')
  assert.ok(has(g, 'M'))
  reload(g)
  const get = () => g.world.npcs.find((n) => n.id === 'prop-mail-prize')
  const before = g.bag[0].count
  const prize = get()
  assert.ok(prize)
  tick(g, 60)
  assert.ok(!has(g, 'P'))
  move(g, prize.x)
  if (get()) use(g, 'mail-prize')
  assert.equal(g.bag[0].count, before + 1)
  tick(g, 20)
  assert.ok(has(g, 'P'))
  reload(g)
  move(g, 128)
  use(g, 'mail')
  assert.equal(get(), undefined)
  move(g, 184)
  move(g, 268, 'y')
  tick(g, 260)
  assert.ok(has(g, 'D'))
  move(g, 314, 'y')
  move(g, 640)
  use(g, 'mill0')
  assert.equal(topActivity(g.events)?.id, 'save/prop-mill0')
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('小棠和小墨在时间线命中点跨过准备帧，收招第一帧对应伸展最远的动作', async () => {
  const { impactTime } = await import('../src/engine/encounter/playback.ts')
  const { actionPose, spriteCostume, sampleSprite } = await import('../src/player/index.ts')
  const { art } = dayOff()
  const row = { plan: { command: { kind: 'attack' } } }
  const battle = {
    stage: 'log',
    elapsed: 0,
    combat: { party: [{ id: 'lan' }, { id: 'ember' }], results: [row] },
  }
  for (const index of [0, 1]) {
    const frame = (dt) => {
      battle.elapsed = impactTime(row) + dt
      const action = actionPose(battle)
      const { poses, slots } = spriteCostume({
        place: 'party',
        x: 77,
        y: 62,
        pose: 'attack',
        index,
        time: 3,
        action,
        battle,
      })
      const asset = art.sources.find((v) => v.id === art.bindings[slots[0]].source).asset
      const { frame, name } = sampleSprite(asset, poses, 3)
      return [name, (frame.y / 46) * 7 + frame.x / 60]
    }
    assert.deepEqual(frame(-1 / 60), ['attack.prepare', 8])
    assert.deepEqual(frame(0), ['attack.recover', 9])
    assert.deepEqual(frame(1 / 60), ['attack.recover', 9])
  }
})

const act = (index, target = 0) => ({ kind: 'act', index, target })
const spare = (target) => ({ kind: 'spare', target })
const strike = (target) => ({ kind: 'attack', target })
const guard = { kind: 'defend' }
function round(g, ...actions) {
  const b = g.battle
  for (const a of actions) {
    assert.equal(b.stage, 'command')
    assert.ok(b.submit(a), 'invalid ' + JSON.stringify(a) + ' by ' + b.combat.actor)
  }
  resolveOrders(g)
}
function resolveOrders(g) {
  const b = g.battle
  assert.notEqual(b.stage, 'command')
  for (let i = 0; i < 870 && !b.finished && b.stage !== 'command'; i++) {
    if (b.stage === 'timing') g.step(b.timing.next.at - b.timing.time, off, ok)
    else g.step(1 / 60, off, ['log', 'speech'].includes(b.stage) ? ok : off)
  }
  assert.ok(b.finished || b.stage === 'command', b.stage)
}
function reach(g) {
  lift(g)
  cross(g)
  use(g, 'wind')
  const b = g.battle
  assert.deepEqual(
    b.combat.agents.map((a) => a.id),
    ['enemy-0', 'enemy-1'],
  )
  return b
}
function outcome(g, fin, clock) {
  assert.equal(g.battle.stage, 'won')
  tap(g)
  say(g)
  assert.ok(!g.battle)
  assert.equal(has(g, 'J'), fin)
  assert.equal(has(g, 'K'), clock)
  assert.ok(g.world.has('done'))
  assert.equal(g.world.has('safe'), fin && clock)
  reload(g)
  assert.equal(has(g, 'J'), fin)
  assert.equal(has(g, 'K'), clock)
  assert.deepEqual(g.diagnostics.issues, [])
}
for (const [fin, clock] of [
  [true, true],
  [false, true],
  [true, false],
  [false, false],
]) {
  for (const together of [true, false])
    test('签字与车票分别结算 · ' + [fin, clock, together ? '同行' : '等车'].join('/'), () => {
      const g = start(),
        b = reach(g)
      const launches = []
      b.scope.on('arena:volley', (e) => launches.push(e.data.volley.source))
      round(g, fin ? act(0) : strike(0), clock ? act(0, 1) : strike(1))
      assert.deepEqual([...new Set(launches)].sort(), [0, 1])
      round(g, fin ? act(1) : strike(0), clock ? act(1, 1) : strike(1))
      launches.length = 0
      if (!b.finished) {
        const fresh = (i, safe) => (!b.combat.agents[i].active ? guard : safe ? spare(i) : strike(i))
        round(g, fresh(0, fin), fresh(1, clock))
      }
      assert.ok(!launches.some((n) => (n === 0 && fin) || (n === 1 && clock)))
      for (let n = 0; n < 3 && !b.finished; n++) {
        const id = b.combat.agents.findIndex((a) => a.active)
        round(g, strike(id), strike(id))
      }
      outcome(g, fin, clock)
      const present = (id) => g.world.npcs.some((n) => n.id === 'prop-' + id)
      assert.ok(!present('wind') && !present('clock'))
      assert.equal(present('windoff'), fin)
      assert.equal(present('clockoff'), clock)
      if (fin) assert.match(use(g, 'windoff')[0], clock ? /转过身/ : /几点/)
      if (clock) {
        move(g, 649)
        assert.match(use(g, 'clockoff')[0], fin ? /一秒/ : /尾巴/)
      }
      move(g, 686)
      assert.equal(g.world.nearby?.id, 'prop-east1')
      roof(g, together, fin ? (clock ? /印章/ : /鱼鳞/) : clock ? /问号/ : /签过字/, clock)
      g.dispose()
    })
}
test('合力松网后风向鱼先走，搭档主动歇一回合，随后只剩印章', () => {
  const g = start(),
    b = reach(g)
  round(g, act(2))
  assert.equal(b.combat.agents[0].state.mercy, 100)
  const launches = []
  b.scope.on('arena:volley', (e) => launches.push(e.data.volley.source))
  round(g, spare(0), guard)
  assert.equal(b.combat.agents[0].active, false)
  assert.deepEqual(launches, [])
  round(g, act(0, 1), guard)
  assert.deepEqual([...new Set(launches)], [1])
  round(g, act(1, 1), guard)
  round(g, spare(1), guard)
  outcome(g, true, true)
  g.dispose()
})

function roof(g, together, mark, save) {
  use(g, 'east1')
  tick(g, 63)
  assert.equal(g.world.room.id, 'room-free')
  move(g, 384)
  const rows = use(g, 'book', together ? 0 : 1)
  assert.match(rows[0], mark)
  assert.equal(rows.length, 5)
  assert.equal(has(g, 'H'), together)
  assert.ok(has(g, 'G'))
  tick(g, 52)
  assert.equal(g.world.followerStatus(0), 'moving')
  assert.equal(eye(g), 'carriage')
  if (save) reload(g)
  tick(g, 256)
  assert.equal(g.world.followerStatus(0), 'arrived')
  assert.equal(has(g, 'I'), true)
  assert.equal(eye(g), 'sky')
  if (together) {
    assert.equal(g.world.dialogue, undefined)
    if (save) reload(g)
    move(g, 588)
    tick(g, 24)
  }
  const ending = say(g)
  assert.equal(ending.length, 4)
  assert.match(ending[1], together ? /半步/ : /十一分钟/)
  assert.equal(has(g, 'L'), true)
  tick(g, 188)
  assert.equal(g.world.followerStatus(0), 'trail')
  assert.ok(!has(g, 'I') && !has(g, 'N'))
  reload(g)
  move(g, 384)
  assert.match(use(g, 'book')[0], together ? /眼睛/ : /厨房/)
  move(g, 85)
  use(g, 'west2')
  tick(g, 60)
  assert.equal(g.world.room.id, 'room-span')
  move(g, 685)
  use(g, 'east1')
  tick(g, 90)
  move(g, 384)
  assert.match(use(g, 'book')[0], together ? /眼睛/ : /厨房/)
  assert.equal(g.world.followerStatus(0), 'trail')
  assert.deepEqual(g.diagnostics.issues, [])
}

test('在检票门边折返，回到月台可继续同一趟行程', () => {
  const g = start('ja')
  lift(g)
  cross(g)
  move(g, 641)
  const first = use(g, 'clock')
  assert.match(first[0], /次の方/)
  round(g, act(0), act(0, 1))
  round(g, act(1), act(1, 1))
  round(g, spare(0), spare(1))
  outcome(g, true, true)
  move(g, 685)
  use(g, 'east1')
  tick(g, 70)
  move(g, 388)
  use(g, 'book', 0)
  tick(g, 265)
  assert.ok(has(g, 'I') && has(g, 'G') && has(g, 'H') && !has(g, 'L'))
  move(g, 78)
  use(g, 'west2')
  tick(g, 70)
  assert.equal(g.world.room.id, 'room-span')
  reload(g)
  move(g, 682)
  use(g, 'east1')
  tick(g, 48)
  assert.ok(!has(g, 'I'))
  assert.equal(eye(g), 'carriage')
  tick(g, 280)
  assert.equal(g.world.followerStatus(0), 'arrived')
  move(g, 595)
  tick(g, 40)
  assert.match(say(g)[0], /足もと/)
  tick(g, 220)
  reload(g)
  assert.ok(has(g, 'L') && has(g, 'H'))
  assert.equal(g.world.followerStatus(0), 'trail')
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

for (const locale of languages)
  test('实际光标走到个人结算。第一项隐藏后，第二回合仍选当前首行 · ' + locale, () => {
    const g = start(locale),
      b = reach(g)
    const journal = new Journal()
    const stops = []
    let frame = 0
    g.events.on('simulation:step', () => frame++)
    journal.watch = 'J'
    journal.attach(
      g,
      g.scope.fork(),
      () => frame,
      () => stops.push(frame),
    )
    const press = (...keys) => keys.forEach((k) => tick(g, 3, k))
    for (let n = 0; n < 3; n++) {
      for (let actor = 0; actor < 2; actor++) {
        assert.equal(b.stage, 'command')
        assert.equal(b.cursor, 0)
        assert.equal(b.combat.actor, actor)
        if (n === 2) press('left', 'left')
        else press('right')
        press('ok')
        assert.equal(b.stage, 'target')
        assert.equal(b.cursor, 0)
        if (actor) press('down')
        assert.equal(b.options[b.cursor].id, actor)
        press('ok')
        if (n < 2) {
          assert.equal(b.stage, 'detail')
          assert.equal(b.options[b.cursor].id, n)
          assert.equal(b.cursor, 0)
          press('ok')
        }
      }
      resolveOrders(g)
    }
    outcome(g, true, true)
    const exits = journal.recent.filter((x) => x.kind === 'enemy')
    assert.deepEqual(
      exits.map((x) => [x.foe, x.result]),
      [
        ['enemy-0', 'spared'],
        ['enemy-1', 'spared'],
      ],
    )
    const changes = journal.recent.filter((r) => r.kind === 'map')
    assert.deepEqual(changes.map((r) => r.channel).sort(), ['J', 'K'])
    assert.equal(stops.length, 1)
    assert.ok(exits.every((r) => r.frame <= stops[0]))
    g.dispose()
  })
