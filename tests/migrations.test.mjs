import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'

const spec = {
  enemies: [{ name: 'eye', hp: 12, acts: [] }],
  waves: [() => ({ box: { left: 1, top: 2, right: 100, bottom: 101 }, duration: 3 })],
}
const old = {
  id: 'library',
  heroes: [{ name: 'A', hp: 100, skills: [], attack: 19 }],
  items: [],
  rooms: [
    {
      id: 'desk',
      spawn: { x: 100, y: 100 },
      npcs: [{ id: 'book', x: 130, y: 100, name: '?', lines: [{ text: 'Read?', encounter: 'ink' }] }],
    },
  ],
  encounters: { ink: spec },
}
const checkpoint = () => {
  const game = new Game(old)
  for (let i = 0; i < 2; i++) game.step(0, new Set(), new Set(['ok']))
  assert.equal(game.world.encounter, 'ink')
  const save = game.save()
  delete save.revision
  return save
}

test('旧版在副本上逐步迁移。队伍、背包和战前检查点同时升级，下一次读档不会重复发放', () => {
  const input = checkpoint()
  const original = structuredClone(input)
  const ran = []
  const game = new Game({
    ...old,
    gear: [{ name: 'pen', slot: 'weapon', attack: 20 }],
    items: [{ name: 'ink', tp: 6, heal: 0, count: 2 }],
    migrations: [
      (s) => {
        ran.push(s.revision)
        s.campaign.gear.push(0)
        s.campaign.equipped[0].weapon = 0
      },
      (s) => {
        ran.push(s.revision)
        s.hp[0] = 44
        s.items.push(5)
      },
    ],
  })
  assert.ok(game.restore(input))
  assert.equal(game.party[0].attack, 39)
  assert.equal(game.battle.combat.party[0].attack, 39)
  assert.equal(game.battle.combat.party[0].hp, 44)
  assert.equal(game.battle.combat.items[0].count, 5)
  assert.deepEqual(input, original)
  const migrated = game.save()
  assert.equal(migrated.revision, 2)
  assert.ok(game.restore(migrated))
  assert.deepEqual(ran, [0, 1])
  assert.deepEqual(game.save(), migrated)
  assert.ok(!new Game(old).restore(migrated))
})

test('未知项目、内容版本、迁移失败、损坏遭遇或未定义台词不能覆盖当前进度', () => {
  const saved = checkpoint()
  const original = structuredClone(saved)
  let calls = 0
  const game = new Game({
    ...old,
    migrations: [
      (s) => {
        calls++
        s.world.flags.push('done')
        throw Error('missing chapter')
      },
    ],
  })
  const initial = game.save()
  for (const bad of [
    { project: 'unknown' },
    { version: 2 },
    { revision: -1 },
    { revision: 2 },
    { revision: null },
    { revision: 1.7 },
  ]) {
    assert.equal(game.restore({ ...saved, ...bad }), false)
  }
  assert.equal(calls, 0)
  assert.equal(game.restore(saved), false)
  assert.equal(calls, 1)
  assert.deepEqual(saved, original)
  assert.deepEqual(game.save(), initial)
  const broken = new Game({ ...old, encounters: { ink: { ...spec, waves: [] } } })
  const before = broken.save()
  assert.equal(broken.restore(saved), false)
  assert.deepEqual(broken.save(), before)
  const target = new Game(old)
  assert.ok(target.restore(saved))
  const battle = target.battle
  const snapshot = target.save()
  for (const bad of [
    { world: null },
    { items: null },
    { hp: [-1] },
    { campaign: { ...snapshot.campaign, equipped: [new Date()] } },
  ]) {
    assert.ok(!target.restore({ ...snapshot, ...bad }))
    assert.equal(target.battle, battle)
    assert.deepEqual(target.save(), snapshot)
  }
})
