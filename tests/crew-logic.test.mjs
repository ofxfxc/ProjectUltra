/** @file 离队、跟拍、施放反应和判定使用同一个同伴。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { styles } from '../src/player/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { newCrew, newMember, seats, actorForSeat } from '../src/maker/project/crew/model.ts'
import { markerOwner } from '../src/maker/project/stride.ts'
import { subject } from '../src/maker/project/lens/aim.ts'
import { newRule } from '../src/maker/project/logic/model.ts'
import { actors, missing } from '../src/maker/project/logic/references.ts'
import { newGesture } from '../src/maker/project/logic/gesture.ts'
import { gestureAt } from '../src/maker/project/logic/acting.ts'
import { condition, observation } from '../src/maker/project/logic/facts.ts'
import { Sample } from '../src/maker/editor/logic/sample.ts'
import { makeOrder } from '../src/maker/editor/logic/choices.ts'
import { wire } from '../src/maker/project/signals.ts'
const off = new Set()
function step(g, n = 1, key) {
  for (let i = 0; i < n; i++) g.step(1 / 60, off, key && !i ? new Set([key]) : off)
}
function party(count = 4) {
  const d = fresh()
  d.map.behavior = 'absent'
  d.map.guide = false
  const crew = (d.crew = newCrew())
  crew.count = count
  crew.members = seats.map((_, i) => newMember(i))
  crew.members[3].hp = 171
  const dest = { ...d.map.spawn, x: d.map.spawn.x + 50 }
  const one = {
    ...newRule([]),
    tests: [{ type: 'always' }],
    actions: [{ type: 'depart', ally: 3, phase: 'enter', ...dest, dir: 'left', speed: 120 }],
  }
  const two = {
    ...newRule([one], 'B'),
    tests: [
      { type: 'escort', ally: 3, state: 'arrived' },
      { type: 'stock', stock: 'ally', ally: 3, min: 170 },
      { type: 'present', actor: '$ally3' },
    ],
  }
  two.actions.push({ ...newGesture('$ally3'), phase: 'enter', sign: 'heart', duration: 2400 })
  const three = {
    ...newRule([one, two]),
    tests: [{ type: 'key', key: 'back', held: false }],
    actions: [{ type: 'recall', ally: 3, phase: 'enter', speed: 220 }],
  }
  d.logic = [one, two, three]
  return d
}
test('第四位队员按自己的路线行动，可跟拍、读档、摆姿势和召回', () => {
  const d = readDraft(party())
  const g = new Game(makeGame(d)),
    w = g.world
  assert.deepEqual(actors(d, false, 4), ['$hero', '$ally1', '$ally2', '$ally3'])
  step(g, 8)
  assert.equal(w.followerStatus(2), 'moving')
  const save = g.save()
  step(g, 70)
  const check = () => {
    assert.equal(w.followerStatus(0), 'trail')
    assert.equal(w.followerStatus(1), 'trail')
    assert.equal(w.followerStatus(2), 'arrived')
    assert.equal(subject(w, '$ally3').x, d.map.spawn.x + 50)
    assert.equal(subject(w, '$ally3').dir, 'left')
    assert.equal(w.has(wire('B')), true)
    assert.equal(gestureAt(w, '$ally3').sign, 'heart')
    assert.ok(!gestureAt(w, '$ally1'))
    const view = (i) =>
      styles.depth.resolve(
        g.events,
        { plane: 0, alpha: 1, y: 120 },
        { game: g, time: 0, kind: 'walker', index: i, actor: w.followers[i - 1] },
      )
    assert.equal(view(3).marks[0].id, 'heart')
    assert.ok(!view(1).marks)
  }
  check()
  g.restore(save)
  step(g, 70)
  check()
  step(g, 80, 'back')
  assert.equal(w.followerStatus(2), 'trail')
  g.dispose()
})
test('缩编停用缺席同伴的规则，保留引用。预演调整不会修改其他人或实机', () => {
  const d = readDraft(party(2))
  for (const r of d.logic) assert.deepEqual(missing(d, r, 2), ['$ally3'])
  const old = new Game(makeGame(d))
  step(old, 100)
  assert.equal(old.world.followerStatus(0), 'trail')
  assert.ok(!old.world.has(wire('B')))
  old.dispose()
  d.crew.count = 4
  const g = new Game(makeGame(readDraft(d)))
  const p = new Sample(g)
  const [a, b] = d.logic[1].tests
  assert.ok(!condition(a, p.read()))
  assert.ok(condition(b, p.read()))
  p.companions[2].escort = 'arrived'
  p.companions[2].hp = 0
  assert.ok(condition(a, p.read()))
  assert.ok(!condition({ ...a, ally: 1 }, p.read()))
  assert.ok(!condition(b, p.read()))
  assert.ok(condition(b, observation(g)))
  p.reset()
  assert.ok(condition(b, p.read()))
  assert.ok(!condition(a, p.read()))
  const order = makeOrder(d, 'hold', d.logic[0].actions[0])
  assert.equal(order.ally, 3)
  g.dispose()
})
test('六个角色的画面、事件与轨道标识一致。非法席位不会被当成第一位', () => {
  for (const [i, id] of seats.entries()) {
    for (const track of [
      'pier/room/walker/' + id,
      'pier/battle/card/' + id,
      'pier/battle/party/' + id,
      'pier/room/portrait/' + i,
    ])
      assert.equal(markerOwner(track), actorForSeat(i))
  }
  for (const invalid of [-1, 0, 1.5, 6, '3']) {
    const d = party()
    d.logic[0].actions[0].ally = invalid
    assert.throws(() => readDraft(d), /ally/)
  }
})
