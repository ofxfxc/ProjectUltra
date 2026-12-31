import assert from 'node:assert/strict'
import test from 'node:test'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { newMember, newCrew, seats } from '../src/maker/project/crew/model.ts'
import { compileCrew } from '../src/maker/project/crew/cast.ts'
const say = (zh, en, ja) => ({ 'zh-CN': zh, en, ja })
const crew = (count = 3) => {
  const d = fresh()
  d.multilingual = true
  const c = (d.crew = newCrew())
  c.count = count
  c.members = seats.map((_, i) => newMember(i))
  c.members[2].name = say('葵', 'Aoi', 'アオイ')
  c.members[2].defense = 7
  c.members[2].reach = 15
  c.members[2].tp = -10
  c.statuses = [{ id: 5, name: say('硬纸', 'Cardboard', '厚紙'), shield: 8, turns: 2 }]
  c.spells = [
    {
      id: 11,
      side: 'party',
      cost: 0,
      all: true,
      name: say('布伞', 'Umbrella', '雨傘'),
      apply: 5,
      hint: say('挡雨', 'Rainproof', '雨よけ'),
    },
    { id: 22, side: 'enemy', cost: 0, name: say('雾凇', 'Rime', '霧氷'), damage: 999, freeze: true },
    { id: 27, side: 'party', cost: 0, name: say('收伞', 'Fold', '閉じる'), dispel: 5, heal: 1 },
  ]
  c.members[0].spells = [11, 22]
  c.members[1].spells = [27]
  c.members[2].spells = [22, 11]
  return d
}
const magic = (b, index, target) => assert.equal(b.submit({ kind: 'magic', index, target }), true)
test('旧稿零改动。首两席保留旧编号、名称和基础魔法，没有强制写入新表', () => {
  const d = fresh()
  assert.equal(readDraft(d).crew, undefined)
  const old = makeGame(d).heroes
  assert.deepEqual(
    old.map((h) => [h.id, h.hp, h.attack, h.skills.length]),
    [
      ['lan', 82, 23, 0],
      ['ember', 70, 21, 1],
    ],
  )
  assert.deepEqual(old, compileCrew({ ...d, crew: newCrew() }))
})
test('一至六席共用行走与战斗队列。存档包含每位跟随者，同一份草稿缩编再扩编不丢数据', () => {
  const d = crew(6)
  for (const count of [6, 1, 4, 2, 3, 5, 6]) {
    d.crew.count = count
    const source = readDraft(JSON.parse(JSON.stringify(d)))
    assert.deepEqual(source.crew, d.crew)
    const p = makeGame(source)
    const g = new Game(p)
    assert.equal(g.world.followers.length, count - 1)
    assert.deepEqual(
      g.party.map((h) => h.id),
      seats.slice(0, count),
    )
    assert.ok(g.restore(JSON.parse(JSON.stringify(g.save()))))
    assert.deepEqual(
      g.encounter('dusk').combat.fielded,
      Array.from({ length: count }, (_, i) => i),
    )
    assert.equal(g.diagnostics.issues.length, 0)
    g.dispose()
  }
})
test('魔法按编号共享，学习顺序相互独立，名称、提示和状态随运行语言变化', () => {
  const d = crew(),
    p = makeGame(readDraft(d)),
    g = new Game(p)
  const {
    heroes: [a, b, c],
  } = p
  assert.equal(c.defense, 7)
  assert.deepEqual(c.grazeBonus, { reach: 0.15, tp: -0.1, time: 0 })
  assert.equal(b.skills.length, 2)
  assert.equal(a.skills[0].name, c.skills[1].name)
  assert.notEqual(a.skills[0].effect.status, c.skills[1].effect.status)
  for (const [tag, name, word, hint, state] of [
    ['zh-CN', '葵', '布伞', '挡雨', '硬纸'],
    ['en', 'Aoi', 'Umbrella', 'Rainproof', 'Cardboard'],
    ['ja', 'アオイ', '雨傘', '雨よけ', '厚紙'],
  ]) {
    g.i18n.use(tag)
    const tr = (s) => g.i18n.resolve(s)
    assert.deepEqual(
      [tr(c.name), tr(c.skills[1].name), tr(a.skills[0].hint), tr(c.skills[1].effect.status.name)],
      [name, word, hint, state],
    )
  }
  g.dispose()
})
test('真结算中群体法术独立上盾、单人驱散、冰封。任何技能都可交给其他队员施放', () => {
  const g = new Game(makeGame(readDraft(crew())))
  const b = g.encounter('dusk')
  b.combat.pressure(0, 3)
  magic(b, 0, 0)
  magic(b, 1, 0)
  magic(b, 0, 0)
  assert.deepEqual(
    b.combat.party.map((h) => h.statuses[0]?.shield),
    [undefined, 8, 8],
  )
  assert.equal(b.combat.party[0].hp, 80)
  assert.equal(b.combat.enemies[0].outcome, 'frozen')
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
test('导入拒绝孤立引用、失效目标与矛盾效果，检查暂离席位，模板同名不能覆盖', () => {
  for (const change of [
    (c) => (c.count = 7),
    (c) => c.members.pop(),
    (c) => (c.members[5].attack = -1),
    (c) => c.members[0].spells.push(11),
    (c) => c.spells.reverse().pop(),
    (c) => (c.spells[0].side = 'pacify'),
    (c) => (c.spells[0].damage = 5),
    (c) => (c.statuses[0].opening = true),
    (c) => (c.spells[1].damage = 0),
    (c) => (c.spells[1].apply = 8),
    (c) => (c.spells[1].all = 'yes'),
    (c) => (c.members[3].reach = NaN),
    (c) => (c.spells[1].id = 11),
    (c) => (c.spells[2].side = 'enemy'),
    (c) => (c.spells[0].name.en = 'long'.repeat(100)),
  ]) {
    const d = crew(6)
    change(d.crew)
    assert.throws(() => readDraft(d), /crew\./, String(change))
  }
})
