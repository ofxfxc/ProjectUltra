/** @file 预演从真实菜单进入，用独立阵容结算目标、费用与状态。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/maker/defaults.ts'
import { CrewBook } from '../src/maker/editor/crew/book.ts'
import { CrewTrial } from '../src/maker/editor/crew/trial.ts'
const defaults = {
  locale: 'en',
  battle: 'dusk',
  hp: 100,
  target: 0,
  tired: false,
  aim: true,
  enemy: false,
}
test('多名队员的防御提供 TP，施法使用实际菜单次序与目标。演示结束不写入草稿', () => {
  const d = fresh(),
    before = structuredClone(d)
  const b = new CrewBook(d)
  b.resize(4)
  b.pick('member', 2)
  b.change((m) => (m.support = true))
  b.addSpell()
  b.addStatus()
  b.pick('spell')
  b.side('party')
  b.editSpell((s) => {
    s.apply = 1
    s.cost = 30
  })
  const saved = structuredClone(b.crew)
  const t = new CrewTrial(d, b, { ...defaults, hp: 50, target: 3 })
  assert.equal(t.battle.stage, 'target')
  assert.equal(t.index, 1)
  assert.equal(t.battle.combat.actor, 2)
  assert.equal(t.battle.options[t.battle.cursor].text, 'Guest 4')
  assert.equal(t.battle.combat.party[3].hp, 38)
  const forecast = t.forecast()
  assert.equal(forecast.party[3].hp, 68)
  assert.equal(forecast.party[3].statuses[0].shield, 16)
  assert.equal(forecast.tp, 2)
  assert.ok(t.play())
  assert.ok(!t.play())
  assert.equal(t.battle.combat.party[3].hp, 68)
  assert.equal(t.battle.combat.party[3].statuses[0].shield, 16)
  let n = 0
  while (t.step() && n < 600) n++
  assert.ok(n > 100 && n < 600)
  t.dispose()
  assert.ok(t.battle.scope.disposed)
  assert.deepEqual(b.crew, saved)
  assert.deepEqual(d, before)
})
test('临时学习不会改变技能列表，TP 不够时仍保留当前技能并指出缺口', () => {
  const d = fresh(),
    b = new CrewBook(d)
  b.addSpell()
  b.learn(0, 1, false)
  const t = new CrewTrial(d, b, defaults)
  assert.equal(t.borrowed, true)
  assert.equal(t.available, 0)
  assert.equal(t.battle.stage, 'detail')
  assert.equal(t.cost, 16)
  assert.equal(t.forecast(), undefined)
  assert.ok(!t.play())
  t.dispose()
  const next = new CrewTrial(d, b, { ...defaults, tp: 21, aim: false })
  assert.equal(next.battle.stage, 'detail')
  assert.equal(next.battle.options[next.battle.cursor].text, 'Refraction')
  assert.equal(next.forecast().tp, 5)
  assert.ok(next.play())
  next.dispose()
  assert.deepEqual(b.member.spells, [])
})
test('预演可分别查看状态、疲惫、安眠与冰封，不借用另一场的临时效果', () => {
  const d = fresh(),
    b = new CrewBook(d)
  b.addStatus()
  const state = new CrewTrial(d, b, { ...defaults, enemy: true })
  assert.equal(state.battle.combat.enemies[0].statuses[0].shield, 16)
  assert.equal(state.battle.combat.party[0].statuses.length, 0)
  state.dispose()
  b.addSpell()
  b.side('pacify')
  const soothed = new CrewTrial(d, b, { ...defaults, tp: 100, tired: true })
  assert.equal(soothed.forecast().enemies[0].outcome, 'pacified')
  soothed.dispose()
  b.side('enemy')
  b.editSpell((s) => {
    s.freeze = true
    s.damage = 999
  })
  const ice = new CrewTrial(d, b, { ...defaults, tp: 16 })
  assert.equal(ice.forecast().enemies[0].outcome, 'frozen')
  ice.dispose()
})
test('只写一份说明时，其他语言仍能列出群体净化与解除的状态名', () => {
  const d = fresh(),
    b = new CrewBook(d)
  b.addStatus()
  b.addSpell()
  b.side('party')
  b.editSpell((s) => {
    s.cleanse = true
    s.dispel = 1
    s.all = true
    s.hint = { 'zh-CN': '收起纸甲', en: '', ja: ' ' }
  })
  for (const [locale, phrase] of [
    ['zh-CN', '收起纸甲'],
    ['en', 'Remove Paper armor'],
    ['ja', '紙の鎧を解除'],
  ]) {
    const t = new CrewTrial(d, b, { ...defaults, locale, aim: false })
    const hint = t.battle.options[t.battle.cursor].hint
    assert.ok(hint.includes(phrase), hint)
    if (locale === 'en') assert.match(hint, /Cleanse/)
    assert.doesNotMatch(hint, /crew-state/)
    t.dispose()
  }
})
