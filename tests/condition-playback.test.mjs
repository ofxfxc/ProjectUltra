/** @file 分清立即提交的整轮结果、各次命中的局部状态和重绘。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, playback, impactTime, beat } from '../src/engine/index.ts'
const ward = (shield) => ({ id: 'ward', name: '薄冰', turns: 3, shield })
const hero = {
  name: '旅客',
  hp: 18,
  attack: 5,
  skills: [
    { name: '起雾', cost: 0, effect: { ally: true, status: ward(8) } },
    { name: '结冰', cost: 0, effect: { ally: true, status: ward(23) } },
    { name: '化冻', cost: 0, effect: { heal: 1, dispel: 'ward' } },
    { name: '融雪', cost: 0, effect: { heal: 10, status: ward(7) } },
    { name: '敲门', cost: 0, effect: { damage: 6 } },
  ],
}
const room = { enemies: [{ id: 'm', name: '耳朵', hp: 50, acts: [] }], waves: [() => ({})] }
const cast = (b, index, target = 0) => assert.ok(b.submit({ kind: 'magic', index, target }))
const show = (b, i, offset = 0) => {
  b.elapsed = i * beat + impactTime(b.combat.results[i]) + offset
  return playback(b)
}
test('一轮内给同一人上盾、换盾、解盾。支持正播与逆序取样，整轮状态净变化为零仍保留每一击', () => {
  // 化冻还能回复 1 HP，因此选令时即使队友还没有收到盾也可以锁定他。
  const b = new Encounter(room, [{ ...hero, hp: 17, maxHp: 18 }, hero, hero])
  const hits = [],
    net = []
  b.scope.on('action:cue', (e) => {
    if (e.data.moment === 'impact') hits.push(e.data.result.conditions[0].current[0]?.shield)
  })
  b.scope.on('battle:status', (e) => net.push(e.data.id))
  cast(b, 0)
  cast(b, 1)
  cast(b, 2)
  assert.equal(b.stage, 'log')
  assert.deepEqual(b.combat.party[0].statuses, [])
  const shield = (i, offset) => show(b, i, offset).heroes[0].statuses[0]?.shield
  assert.equal(shield(1, -0.001), 8)
  assert.equal(shield(2), undefined)
  assert.equal(shield(0, -0.001), undefined)
  assert.equal(shield(0), 8)
  assert.equal(shield(1), 23)
  assert.equal(shield(2, -0.001), 23)
  assert.throws(() => {
    b.combat.results[1].conditions[0].previous[0].shield = 19
  }, TypeError)
  assert.deepEqual(hits, [])
  assert.deepEqual(net, [])
  b.elapsed = 0
  for (let i = 0; i < 19; i++) b.step(0.075, new Set(), new Set())
  assert.deepEqual(hits, [8, 23, undefined])
})
test('队员倒地倒数、复活治疗与护盾同帧切换。倒放不改变实际战况', () => {
  const b = new Encounter({ ...room, rules: { downTurns: 3 } }, [hero, { ...hero, hp: 0, maxHp: 18 }])
  cast(b, 3, 1)
  const dead = show(b, 0, -0.01).heroes[1]
  assert.deepEqual([dead.hp, dead.down, dead.statuses.length], [0, 3, 0])
  const awake = show(b, 0).heroes[1]
  assert.deepEqual([awake.hp, awake.down, awake.statuses[0].shield], [10, 0, 7])
  assert.deepEqual(show(b, 0, -0.01).heroes[1], dead)
  assert.equal(b.combat.party[1].hp, 10)
})
test('敌人盾量跟随连续受击，数值与生命扣减分开。读演出层不能修改角色', () => {
  const b = new Encounter({ ...room, enemies: [{ ...room.enemies[0], openingStatuses: [ward(9)] }] }, [
    hero,
    hero,
  ])
  cast(b, 4)
  cast(b, 4)
  const foe = (i, t) => show(b, i, t).foes[0]
  assert.equal(foe(0, -0.01).statuses[0].shield, 9)
  assert.equal(foe(0).statuses[0].shield, 3)
  assert.equal(foe(1, -0.01).hp, 50)
  assert.equal(foe(1).hp, 47)
  assert.deepEqual(foe(1).statuses, [])
  assert.throws(() => {
    foe(0).statuses[0].turns = 1
  }, TypeError)
  assert.deepEqual(b.combat.enemies[0].statuses, [])
})
