/** @file 《散场以后》逐帧走图、提交真实命令、跨房间读档。全程不写剧情开关和对手状态。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { oneMoreFrame } from '../src/maker/examples/film.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { wire } from '../src/maker/project/signals.ts'
import { languages, readDraft } from '../src/maker/project/draft.ts'
import { issue } from '../src/maker/files.ts'
import { assertProject } from '../src/author/index.ts'
import { ok, off, defend, attack, spare } from './one-act.mjs'
const tap = (g) => g.step(1 / 60, off, ok)
const has = (g, letter) => g.world.has(wire(letter))
const reload = (g) => assert.ok(g.restore(JSON.parse(JSON.stringify(g.save()))))
const act = (index, target = 0) => ({ kind: 'act', index, target })
function move(g, x) {
  const w = g.world,
    direction = Math.sign(x - w.hero.x),
    held = new Set([direction > 0 ? 'right' : 'left'])
  for (let i = 0; i < 350 && direction * (x - w.hero.x) > 1; i++) g.step(1 / 60, held, off)
  assert.ok(Math.abs(x - w.hero.x) < 3, 'wanted ' + x + ' got ' + JSON.stringify(w.hero))
}
function next(g, ...picks) {
  const { world: w } = g,
    seen = []
  for (let n = 0; n < 40 && w.dialogue && !g.battle; n++) {
    const d = w.dialogue
    seen.push(g.i18n.resolve(d.text))
    if (d.choices?.length) assert.ok(w.selectChoice(picks.shift() ?? 0))
    tap(g)
  }
  assert.ok(!w.dialogue || g.battle)
  assert.deepEqual(picks, [])
  return seen
}
function talk(g, key, ...picks) {
  assert.equal(
    g.world.nearby?.id,
    'prop-' + key,
    JSON.stringify(g.world.hero) + ' near ' + g.world.nearby?.id,
  )
  tap(g)
  return next(g, ...picks)
}
function through(g, n, room, east = true) {
  move(g, east ? 651 : 117)
  talk(g, (east ? 'east' : 'west') + n)
  assert.equal(g.world.room.id, room)
  assert.ok(!g.world.obstacle(g.world.hero))
}
function round(g, ...actions) {
  const b = g.battle
  for (const a of actions) {
    assert.equal(b.stage, 'command')
    assert.ok(b.submit(a), 'player ' + b.combat.actor + ' cannot submit ' + JSON.stringify(a))
  }
  assert.notEqual(b.stage, 'command')
  for (let n = 0; n < 850 && !b.finished && b.stage !== 'command'; n++) {
    if (b.stage === 'timing') g.step(b.timing.next.at - b.timing.time, off, ok)
    else
      g.step(
        1 / 60,
        b.arena?.mode === 'light' ? ok : off,
        ['log', 'speech'].includes(b.stage) ? ok : off,
      )
  }
}
function finish(g, ...picks) {
  assert.equal(g.battle.stage, 'won')
  tap(g)
  assert.ok(!g.battle)
  return next(g, ...picks)
}
function start(lang) {
  const d = oneMoreFrame(lang)
  assert.equal(issue(d), undefined)
  const project = makeGame(readDraft(JSON.parse(JSON.stringify(d))))
  assertProject(project)
  return new Game(project)
}
function boxOffice(g, window, saveSeat = true, saveHeron = true) {
  talk(g, 'heron', window ? 0 : 1)
  assert.equal(has(g, 'A'), window)
  assert.equal(g.battle.id, 'dusk')
  if (saveHeron) {
    round(g, act(0), saveSeat ? act(0, 1) : defend)
    round(g, act(1), defend)
    round(g, spare, defend)
  } else {
    for (let i = 0; i < 8 && g.battle.combat.agents[0].active; i++) round(g, attack, attack)
  }
  if (saveSeat) {
    if (!saveHeron) round(g, act(0, 1), defend)
    round(g, act(1, 1))
    round(g, { ...spare, target: 1 }, defend)
  } else {
    const strike = { ...attack, target: 1 }
    for (let i = 0; i < 8 && !g.battle.finished; i++) round(g, strike, strike)
  }
  finish(g)
  assert.equal(has(g, 'I'), saveSeat)
  assert.equal(has(g, 'J'), saveHeron)
  assert.equal(g.world.has('safe'), saveHeron && saveSeat)
  reload(g)
  through(g, 0, 'room-hall')
  assert.equal(has(g, 'B'), false)
  move(g, 384)
  assert.ok(has(g, 'B'))
  talk(g, saveSeat ? 'seat' : 'bolts')
  assert.ok(has(g, 'C'))
  reload(g)
  through(g, 1, 'room-cut')
}
function sound(g, recover) {
  move(g, 384)
  talk(g, 'echo', recover === null ? 1 : 0)
  if (recover !== null) {
    assert.equal(g.battle.id, 'battle-1')
    if (recover) {
      round(g, act(0), defend)
      round(g, act(1))
      round(g, spare, defend)
    } else for (let i = 0; i < 8 && !g.battle.finished; i++) round(g, attack, attack)
    finish(g)
  }
  assert.equal(has(g, 'D'), recover !== null)
  assert.equal(has(g, 'E'), recover === true)
  assert.equal(has(g, 'K'), recover === false)
  through(g, 2, 'room-final')
}
function show(g, save, priv) {
  move(g, 384)
  talk(g, 'operator')
  assert.equal(g.battle.id, 'battle-2')
  if (save) {
    round(g, act(0), defend)
    round(g, act(1))
    round(g, act(2), spare)
  } else for (let i = 0; i < 10 && !g.battle.finished; i++) round(g, attack, attack)
  const end = finish(g, ...(save ? [priv ? 0 : 1] : []))
  assert.ok(has(g, 'F'))
  assert.equal(has(g, 'G'), save)
  assert.equal(has(g, 'L'), !save)
  assert.equal(has(g, 'H'), priv)
  reload(g)
  assert.equal(has(g, 'N'), save && !priv)
  const again = talk(g, save ? 'operator' : 'last')
  assert.deepEqual(again, save ? end.filter((_, i) => i !== end.length - 3) : end)
  assert.equal(has(g, 'H'), priv)
  assert.equal(has(g, 'N'), save && !priv)
  assert.ok(end.length >= 3)
  assert.deepEqual(g.events.diagnostics.issues, [])
  return end
}
for (const lang of languages)
  test('收齐图像与声音，放映到街上 · ' + lang, () => {
    const g = start(lang)
    boxOffice(g, true)
    sound(g, true)
    const end = show(g, true, false)
    assert.match(end.at(-1), /完|END|終/)
    g.dispose()
  })

for (const [seat, heron, recover, finale, priv, hint] of [
  [true, false, null, true, true, '扶手'],
  [false, true, false, true, true, '外套'],
  [false, false, true, false, false, '铅笔'],
  [true, true, null, true, false, '过来'],
  [true, true, false, false, false, '铅笔'],
])
  test('同场分歧与音轨，重放时不改变结局 · ' + [seat, heron, recover, finale, priv].join('/'), () => {
    const g = start('zh-CN')
    boxOffice(g, false, seat, heron)
    sound(g, recover)
    const end = show(g, finale, priv)
    assert.ok(
      end.some((t) => t.includes(hint)),
      JSON.stringify(end),
    )
    if (recover === true && !finale) assert.ok(end.some((t) => t.includes('唱片还在')))
    if (recover === false || recover === null) assert.ok(!end.some((t) => t.includes('唱片还在')))
    through(g, 3, 'room-cut', false)
    through(g, 2, 'room-hall', false)
    move(g, 384)
    assert.equal(g.world.nearby?.id, seat ? 'prop-seat' : 'prop-bolts')
    through(g, 1, 'pier', false)
    move(g, 384)
    assert.equal(
      g.world.npcs.some((n) => n.id === 'prop-return'),
      heron,
    )
    assert.equal(g.gold, 7)
    assert.deepEqual(g.events.diagnostics.issues, [])
    g.dispose()
  })
