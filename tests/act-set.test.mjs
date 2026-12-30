/** @file 从可交换的草稿生成真实遭遇，覆盖译文、状态引用、预算、不同预览视图及旧工程。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, departureSeal, targetReadout, tensionReadout } from '../src/engine/index.ts'
import { assertProject } from '../src/author/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { enlist } from '../src/maker/casting.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { expandActs, usedStatus } from '../src/maker/project/act-set.ts'
import { gamePage, importFile, issue } from '../src/maker/files.ts'
import { LookSample } from '../src/maker/editor/sample.ts'

const text = (zh, en = '', ja = '') => ({ 'zh-CN': zh, en, ja })
function make() {
  const d = fresh()
  d.locale = 'zh-CN'
  d.multilingual = true
  d.tuning = { tp: 40 }
  d.actSet = {
    statuses: [
      {
        id: 4,
        name: text('断帧', 'Blank frame', 'コマ落ち'),
        opening: true,
        turns: 0,
        seal: 'peace',
        shield: 6,
      },
      { id: 6, name: text('余光', 'Glimmer', '残光'), turns: 2, regen: 1, defense: 2 },
    ],
    actions: [
      {
        id: 5,
        name: text('翻片', 'Turn', 'めくる'),
        requires: { status: 4, absent: true },
        lockedHint: text('先把画面补上。'),
        mercy: 40,
        cost: 0,
        apply: 4,
      },
      {
        id: 2,
        name: text('补全', 'Mend', 'つなぐ'),
        requires: { status: 4 },
        mercy: 60,
        cost: 7,
        fatigue: 100,
        dispel: 4,
        support: 6,
        heal: 2,
        hint: text('接住那一秒。', 'Catch it.', '受け取る。'),
        message: text('指缝里亮了。', 'Your hands glow.', '手が光った。'),
      },
      { id: 8, name: text('谢幕', 'Bow', 'お辞儀'), mercy: 40, cost: 8, actor: 'team' },
    ],
  }
  return d
}
const act = (index, target = 0) => ({ kind: 'act', index, target })
const defend = { kind: 'defend', target: 0 }
function battle(d) {
  const project = makeGame(readDraft(d))
  assertProject(project)
  const game = new Game(project)
  const b = game.encounter('dusk')
  return { b, c: b.combat, game }
}
test('基础行动可直接展开，旧稿不被改变；同一份稿的对手和克隆各有状态与行动身份', () => {
  const d = fresh()
  const before = structuredClone(d)
  const set = expandActs(d)
  assert.equal(set.actions[0].name.en, d.lines.en.dance)
  assert.equal(set.actions[1].cost, 16)
  assert.equal(set.actions[0].mercy + set.actions[1].mercy, 100)
  assert.deepEqual(d, before)
  const p = make()
  const id = enlist(p, 'enemy-0')
  const second = p.foes[0]
  second.actSet.actions[1].name.en = 'Repair'
  second.actSet.statuses[0].name.ja = '切れ目'
  assert.equal(p.actSet.actions[1].name.en, 'Mend')
  assert.equal(usedStatus(p.actSet, 4), 0)
  assert.equal(usedStatus(p.actSet, 6), 1)
  assert.equal(usedStatus(p.actSet, 3), -1)
  const { b, c, game } = battle(p)
  assert.equal(c.agents[1].id, id)
  assert.notEqual(c.enemies[1].statuses[0].id, c.enemies[0].statuses[0].id)
  assert.ok(game.i18n.use('ja'))
  assert.equal(b.i18n.resolve(c.enemies[1].statuses[0].name), '切れ目')
  assert.equal(b.i18n.resolve(c.enemies[0].statuses[0].name), 'コマ落ち')
  game.i18n.use('en')
  assert.equal(b.i18n.resolve(c.enemies[1].acts[1].name), 'Repair')
  assert.equal(b.i18n.resolve(c.enemies[0].acts[1].name), 'Mend')
  b.dispose()
  game.dispose()
})
test('开场限制、解除、疲劳、全队状态、实际执行键和同轮费用走同一条结算路径', () => {
  const { game, b, c } = battle(make())
  assert.ok(departureSeal(c.enemies[0], 'spare'))
  assert.equal(c.actOption(0, 0).locked, true)
  assert.equal(c.plan(act(0)), false)
  assert.equal(c.plan(act(1)), true)
  assert.equal(c.plan(act(1)), true)
  assert.equal(c.availableTP, 26)
  assert.match(c.resolve()[0], /指缝/)
  assert.equal(c.enemies[0].mercy, 60)
  assert.equal(c.enemies[0].tired, true)
  assert.equal(c.tp, 33)
  assert.deepEqual(
    c.results.map((r) => r.act),
    ['act-2', undefined],
  )
  assert.equal(c.enemies[0].statuses.length, 0)
  assert.notEqual(c.party[0].statuses[0], c.party[1].statuses[0])
  for (const h of c.party) assert.equal(h.statuses[0].turns, 2)
  c.endWave()
  assert.equal(c.actOption(0, 1), undefined)
  assert.ok(c.plan(act(2)))
  assert.deepEqual(c.plans[0].helpers, [1])
  c.resolve()
  assert.equal(c.enemies[0].mercy, 100)
  assert.equal(c.tp, 25)
  c.endWave()
  assert.deepEqual(c.party[0].statuses, [])
  assert.ok(c.plan({ kind: 'spare', target: 0 }))
  assert.ok(c.plan(defend))
  c.resolve()
  assert.equal(c.phase, 'won')
  b.dispose()
  game.dispose()
})
test('条件提示与行动结果运行中可换语言，缺少提示时回退到当地的状态名', () => {
  const { b, game } = battle(make())
  b.choose(1)
  b.choose(0)
  assert.equal(b.options[0].hint, '先把画面补上。')
  assert.equal(b.options[1].key, 'act:id:act-2')
  assert.equal(b.options[1].cost, 7)
  game.i18n.use('ja')
  assert.match(b.options[0].hint, /コマ落ち/)
  game.i18n.use('en')
  assert.match(b.options[0].hint, /Blank frame/)
  assert.match(b.options[1].hint, /Catch it/)
  b.choose(1)
  b.submit(defend)
  assert.equal(b.i18n.resolve(b.combat.results[0].message), 'Your hands glow.')
  game.i18n.use('zh-CN')
  assert.equal(b.i18n.resolve(b.combat.results[0].message), '指缝里亮了。')
  b.dispose()
  game.dispose()
})
test('无效状态编号、重复标识、越界、原型属性和不存在的条件在开始游玩之前报错', () => {
  for (const [f, field] of [
    [(s) => s.actions.push(s.actions[0]), 'id'],
    [(s) => (s.statuses[1].id = 4), 'id'],
    [(s) => (s.actions[1].support = 5), 'support'],
    [(s) => (s.actions[0].requires.status = 3), 'requires.status'],
    [(s) => (s.actions[0].requires.absent = 0), 'absent'],
    [(s) => (s.actions[0].cost = 101), 'cost'],
    [(s) => (s.actions[0].actor = '__proto__'), 'actor'],
    [(s) => (s.statuses[0].turns = -1), 'turns'],
    [(s) => (s.statuses[0].opening = 'yes'), 'opening'],
    [(s) => (s.statuses[0].seal = 'all'), 'seal'],
    [(s) => (s.statuses[0].defense = 1.5), 'defense'],
    [(s) => (s.actions = []), 'actions'],
    [(s) => (s.actions[1].name.en = 'x'.repeat(23)), 'name.en'],
  ]) {
    const d = make()
    f(d.actSet)
    assert.throws(
      () => readDraft(d),
      (e) => e instanceof RangeError && e.message.endsWith(field),
    )
  }
})
test('发布指出缺少的译文、清除未选语种和收起的行动草稿，JSON 仍可继续创作', () => {
  const d = make()
  const kit = { files: { 'src/page.html': '<!-- SCRIPT -->' } }
  assert.equal(issue(d), undefined)
  d.actSet.actions[1].name.en = ''
  assert.deepEqual(issue(d), {
    key: 'actBook.action',
    foe: 'enemy-0',
    actIndex: 1,
    locale: 'en',
    reason: 'empty',
  })
  d.actSet.actions[1].name.en = 'Ready'
  d.actSet.actions[0].message = text('', '{secret}', 'PRIVATE_NOTE')
  assert.equal(issue(d).key, 'actBook.message')
  d.lines['zh-CN'].sing = 'PRIVATE_NOTE'
  d.multilingual = false
  d.actSet.statuses[1].name.en = 'PRIVATE_NOTE'
  const html = gamePage(d, kit)
  assert.doesNotMatch(html, /PRIVATE_NOTE|secret/)
  const copy = importFile(html)
  assert.equal(copy.actSet.actions[1].name.en, '')
  assert.equal(copy.actSet.actions[1].name['zh-CN'], '补全')
  assert.equal(d.actSet.actions[0].message.ja, 'PRIVATE_NOTE')
  assert.equal(issue(copy), undefined)
})
test('模拟血量不触发开场效果倒数，护盾和持续扣血不会吞掉取景角色；单项合同行动仍可试算 TP', () => {
  const d = make(),
    sample = new LookSample()
  Object.assign(d.actSet.statuses[0], { turns: 1, regen: -99, shield: 99 })
  d.actSet.actions = [d.actSet.actions[2]]
  sample.part = 'target'
  sample.remaining = 1
  sample.inspect(d, (b) => {
    const row = targetReadout(b)
    assert.equal(row.hp, 1)
    assert.equal(row.statuses[0].turns, 1)
    assert.equal(row.statuses[0].shield, 99)
  })
  sample.part = 'gauge'
  sample.at.gauge = 45
  sample.gauge.cost = 20
  sample.gauge.order = 'reserve'
  sample.inspect(d, (b) => {
    assert.equal(tensionReadout(b).available, 25)
    assert.equal(tensionReadout(b).cost, 20)
  })
})

test('空的说明从声明效果生成，先写明解除和赋予，零饶恕不占行，自写译文优先', () => {
  const d = make()
  Object.assign(d.actSet.actions[1], { mercy: 0, hint: text('接住那一秒。') })
  const { b, game } = battle(d)
  b.choose(1)
  b.choose(0)
  assert.equal(b.options[1].hint, '7 TP · 接住那一秒。')
  game.i18n.use('en')
  const en = b.options[1].hint
  for (const part of ['7 TP', 'Remove Blank frame', 'Party gains Glimmer', 'Party HP +2', '100'])
    assert.ok(en.includes(part), part)
  assert.ok(!en.includes('+0%'))
  game.i18n.use('ja')
  assert.match(b.options[1].hint, /コマ落ちを解除/u)
  assert.match(b.options[1].hint, /味方全員に残光/u)
  game.dispose()
})
