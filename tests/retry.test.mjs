import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { StoryUI } from '../src/player/story.ts'
import { retryAction } from '../src/player/battle/retry.ts'
import { project } from '../src/example/project.ts'
const none = new Set(),
  ok = new Set(['ok'])
const die = (g) => {
  const b = g.battle
  b.choose(3)
  b.choose(0)
  b.choose(0)
  assert.equal(b.stage, 'log')
  assert.equal(b.combat.items[0].count, 2)
  g.step(0.01, none, ok)
  g.step(0.02, none, none)
  assert.equal(b.stage, 'lost')
}
const assistance = {
  minimumTP: 64,
  heal: true,
  after: 2,
  hint: 'Full',
  status: { id: 'safe', name: 'Safe', shield: 12, turns: 2 },
}
function start(retryAid = assistance) {
  const game = new Game({
    ...project,
    heroes: [{ ...project.heroes[0], hp: 1, maxHp: 90 }],
    encounters: {
      ...project.encounters,
      moth: {
        ...project.encounters.moth,
        retryAid,
        rules: { transition: {} },
        waves: [
          () => ({
            box: { left: 0, top: 0, right: 100, bottom: 100 },
            duration: 1,
            pattern(a) {
              if (!a.time) a.emit({ x: 50, y: 50, dx: 0, dy: 0, damage: 300 })
            },
          }),
        ],
      },
    },
  })
  game.step(0.01, none, ok)
  game.step(0.01, none, ok)
  return game
}
test('连续战败才提供明确援助，重试重建物品、TP 和护盾，不篡改剧情数据', () => {
  const game = start(),
    saved = game.save()
  assert.equal(game.retry(), false)
  die(game)
  const first = game.battle
  assert.equal(first.attempt, 1)
  assert.equal(first.aid, undefined)
  assert.equal(game.retry(true), false)
  assert.equal(game.battle, first)
  assert.ok(game.retry())
  assert.equal(game.battle.combat.items[0].count, 3)
  assert.equal(game.battle.combat.party[0].hp, 1)
  die(game)
  assert.equal(game.battle.aid.hint, 'Full')
  assert.ok(game.retry(true))
  const aided = game.battle
  assert.equal(aided.attempt, 3)
  assert.equal(aided.assisted, true)
  assert.equal(aided.combat.party[0].hp, 90)
  assert.equal(aided.combat.party[0].statuses[0].shield, 12)
  assert.equal(aided.combat.items[0].count, 3)
  assert.equal(aided.combat.tp, 64)
  assert.deepEqual(game.save(), saved)
  assert.ok(game.restore(saved))
  assert.equal(game.battle.attempt, 1)
  assert.equal(game.battle.combat.party[0].hp, 1)
  assert.equal(game.battle.combat.party[0].statuses.length, 0)
  assert.equal(game.battle.combat.tp, 0)
  assert.notEqual(game.battle, aided)
})
test('剧情战败选择区与操作同源，X 回地图，Z 重试，C 接受援助', () => {
  const game = start(),
    host = new StoryUI({}, {})
  const choose = (x, y = 400) => {
    const btn = retryAction(game.battle, { x, y })
    host.step(game, 1 / 60, none, new Set(btn ? [btn] : []))
    return btn
  }
  die(game)
  assert.equal(choose(40, 250), undefined)
  assert.equal(game.battle.stage, 'lost')
  assert.equal(choose(100), 'ok')
  assert.equal(game.battle.attempt, 2)
  die(game)
  assert.equal(choose(390), 'menu')
  assert.equal(game.battle.assisted, true)
  game.battle.choose(5)
  game.step(0.01, none, ok)
  game.step(0.02, none, none)
  assert.equal(game.battle.stage, 'lost')
  assert.equal(choose(640), 'back')
  assert.equal(game.battle, undefined)
  assert.equal(game.world.encounter, undefined)
  assert.equal(game.party[0].hp, 1)
  assert.equal(game.bag[0].count, 3)
})
test('拒绝非法失败次数、TP 与援助状态，独立训练不能影响挑战计数', () => {
  for (const bad of [{ after: 0 }, { minimumTP: 101 }, { status: { ...assistance.status, turns: 0 } }])
    assert.throws(() => start({ ...assistance, ...bad }), RangeError)
  const g = start()
  assert.throws(() => g.encounter('moth', { losses: -1 }), RangeError)
  assert.throws(() => g.encounter('moth', { losses: 1, assisted: true }), RangeError)
  assert.equal(g.encounter('moth', { losses: 2, assisted: true }).combat.tp, 64)
  assert.equal(g.battle.attempt, 1)
})
