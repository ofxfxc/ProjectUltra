/** @file 队伍编辑不碰使用中的剧本，提交和旧剧本视为一次完整操作。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { CrewBook } from '../src/maker/editor/crew/book.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { readCrew } from '../src/maker/project/crew/read.ts'
import { maxSpells, seats } from '../src/maker/project/crew/model.ts'
import { maxStatuses } from '../src/maker/project/act-set.ts'
import { compileCrew } from '../src/maker/project/crew/cast.ts'
test('成员数量、三语改名、缩编和撤销。预览不污染现用剧本', () => {
  const d = fresh(),
    before = structuredClone(d),
    b = new CrewBook(d)
  b.save(d)
  assert.deepEqual(d, before)
  b.rename('en', 'Lan')
  b.rename('en', 'Lan II')
  b.undo()
  assert.equal(b.name(0, 'en'), before.lines.en.hero)
  assert.equal(b.canUndo, false)
  b.undo(true)
  b.pick('member', 1)
  b.rename('ja', 'あめ')
  assert.ok(b.resize(6))
  b.pick('member', 5)
  b.rename('zh-CN', '山茶')
  b.change((m) => {
    m.tp = 26
    m.defense = 57
  })
  b.addSpell()
  const id = b.spell.id
  b.resize(1)
  assert.equal(b.seat, 0)
  assert.equal(b.crew.members.length, seats.length)
  assert.equal(compileCrew(b.preview(d)).length, 1)
  b.undo()
  assert.equal(b.seat, 5)
  assert.equal(b.name(5, 'zh-CN'), '山茶')
  assert.deepEqual(b.member.spells, [id])
  assert.ok(!b.resize(0) && !b.resize(7) && !b.pick('member', -1))
  b.resize(3)
  b.resize(6)
  assert.deepEqual(d, before)
  b.save(d)
  assert.equal(d.lines.en.hero, 'Lan II')
  assert.equal(d.lines.ja.friend, 'あめ')
  assert.equal(d.crew.members[5].defense, 57)
  assert.deepEqual(readDraft(d), d)
  b.pick('member', 5)
  b.rename('zh-CN', '池')
  assert.equal(d.crew.members[5].name['zh-CN'], '山茶')
})
test('共享魔法的编号与每人指令顺序互不干扰，休息席删除和撤销也能恢复', () => {
  const b = new CrewBook(fresh())
  assert.ok(!b.dropSpell() && !b.addSpell(true) && !b.dropStatus() && !b.addStatus(true))
  b.resize(3)
  b.addSpell()
  b.addSpell(true)
  b.editSpell((s) => (s.name.ja = '紙吹雪'))
  for (const i of [1, 2]) {
    assert.ok(b.learn(i, 2, true))
    assert.ok(!b.learn(i, 2, true))
    assert.ok(b.learn(i, 1, true))
  }
  b.pick('member', 2)
  assert.ok(!b.move(1, 1))
  assert.ok(b.move(1, -1))
  assert.deepEqual(
    b.crew.members.map((m) => m.spells),
    [
      [1, 2],
      [2, 1],
      [1, 2],
    ],
  )
  b.resize(2)
  assert.ok(!b.learn(2, 2, false))
  b.pick('spell', 1)
  b.dropSpell()
  assert.deepEqual(
    b.crew.members.map((m) => m.spells),
    [[2], [2], [2]],
  )
  assert.equal(b.spell.name.ja, '紙吹雪')
  b.undo()
  assert.equal(b.spell.id, 1)
  assert.notEqual(b.spell.name.ja, '紙吹雪')
  assert.deepEqual(
    b.crew.members.map((m) => m.spells),
    [
      [1, 2],
      [2, 1],
      [1, 2],
    ],
  )
  b.undo(true)
  assert.equal(b.seat, 1)
  b.addSpell()
  assert.equal(b.spell.id, 1)
  assert.deepEqual(
    b.crew.members.map((m) => m.spells),
    [[2], [2, 1], [2]],
  )
  assert.equal(b.canRedo, false)
  readCrew(b.crew)
})
test('引用中的状态不能删除。安抚和攻防切换时清除不适用字段，错误技能不会部分写入', () => {
  const d = fresh(),
    b = new CrewBook(d)
  b.addStatus()
  b.addStatus(true)
  b.addSpell()
  b.editSpell((s) => {
    s.freeze = true
    delete s.damage
  })
  assert.equal(b.issue.reason, 'ice')
  const original = structuredClone(d)
  assert.throws(() => b.save(d), /ice/)
  assert.deepEqual(d, original)
  b.side('party')
  assert.equal(b.spell.heal, 30)
  assert.equal(b.spell.freeze, undefined)
  b.editSpell((s) => {
    delete s.heal
  })
  assert.equal(b.issue.reason, 'empty')
  b.editSpell((s) => {
    s.apply = 1
    s.dispel = 2
    s.cleanse = true
  })
  assert.equal(b.issue, undefined)
  assert.equal(b.dropStatus(), false)
  assert.equal(b.references[0].id, 1)
  b.pick('status', 1)
  assert.equal(b.dropStatus(), false)
  b.pick('spell')
  b.side('pacify')
  assert.deepEqual(Object.keys(b.spell).sort(), ['cost', 'id', 'name', 'side'])
  assert.ok(b.dropStatus())
  assert.equal(b.status.id, 2)
  b.side('enemy')
  assert.equal(b.spell.damage, 24)
  for (let i = 1; i < maxStatuses; i++) assert.ok(b.addStatus())
  for (let i = 1; i < maxSpells; i++) assert.ok(b.addSpell())
  assert.ok(!b.addStatus() && !b.addSpell())
  b.save(d)
  assert.deepEqual(readDraft(d), d)
})
