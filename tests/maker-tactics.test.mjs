/** @file 创作页数据经过编辑、导入、组装、实战、再发行。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { strFromU8, unzipSync } from 'fflate'
import { assertProject } from '../src/author/index.ts'
import { Game } from '../src/engine/index.ts'
import { playerMessages } from '../src/player/index.ts'
import { fresh, preset } from '../src/maker/defaults.ts'
import { issue, gameArchive, gamePage, importFile } from '../src/maker/files.ts'
import { History } from '../src/maker/editor/history.ts'
import { languages, readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { changeWave, linked, nextRule } from '../src/maker/project/tactics.ts'
import { matches, moveKey, readFact } from '../src/maker/project/reactions.ts'

const off = new Set(),
  ok = new Set(['ok'])
const defend = { kind: 'defend', target: 0 }
const testAt = (fact, op, value) => ({ fact, op, value })

function story() {
  const d = fresh()
  d.waves.push(preset('rail'))
  for (const w of d.waves) w.columns.fill('........')
  const r = nextRule([], 1)
  r.tests = [testAt('defends', 'eq', 2), testAt('tp', 'gte', 16)]
  r.cooldown = 1
  r.limit = 2
  r.target = 'rotate'
  r.say = { 'zh-CN': '把剑收起来。', en: 'Private draft!', ja: '' }
  r.lock = 'attack'
  r.menu = 'reverse'
  d.tactics = { fallback: 'rest', rules: [r] }
  return d
}
function advance(b) {
  assert.equal(b.stage, 'command')
  b.submit(defend)
  b.submit(defend)
  b.step(0.01, off, ok)
  assert.equal(b.stage, 'speech')
}
function finish(b) {
  for (let i = 0; i < 480 && b.stage !== 'command'; i++) {
    const input = b.stage === 'speech' || b.stage === 'log' ? ok : off
    b.step(0.05, off, input)
  }
  assert.equal(b.stage, 'command')
}

test('回应随结算进入实际意图，菜单变化只持续下一回合，兜底不偷用冷却中的波次', () => {
  const d = story()
  d.multilingual = true
  const p = makeGame(readDraft(d))
  assertProject(p, { player: true, catalogs: { player: playerMessages }, languages, simulate: 16 })
  for (const tag of languages) {
    const game = new Game({ ...p, locale: tag })
    const b = game.encounter('dusk')
    assert.equal(b.menu.locked, undefined)
    const rule = d.tactics.rules[0]
    const text = rule.say[tag] || d.lines[tag].taunt
    const a = b.combat.agents[0]
    for (const chosen of [true, false, true, false, false]) {
      advance(b)
      assert.equal(b.intents[0].wave, chosen ? 1 : undefined)
      assert.equal(b.speech.full, chosen ? text : d.lines[tag].taunt)
      const snapshot = a.lastDecision
      assert.equal(snapshot.move, chosen ? moveKey(rule.id) : 'fallback')
      finish(b)
      assert.equal(!!b.options[0].disabled, chosen)
      assert.equal(!!b.menu.reverse, chosen)
      assert.ok(!b.options[5].disabled)
      assert.equal(snapshot, a.lastDecision)
    }
    assert.equal(a.timesUsed(moveKey(rule.id)), 2)
    assert.equal(b.events.diagnostics.issues.length, 0)
    game.dispose()
  }
})

test('同一回合看已结算的行动，上波次数缺失与零次有别。可按全中或任一命中分支', () => {
  const d = story()
  const rule = d.tactics.rules[0]
  rule.tests = [testAt('grazes', 'eq', 0), testAt('spares', 'gte', 1)]
  rule.mode = 'any'
  d.tactics.fallback = 'cycle'
  const game = new Game(makeGame(readDraft(d)))
  const b = game.encounter('dusk')
  advance(b)
  const a = b.combat.agents[0]
  assert.equal(a.lastMove, 'fallback')
  assert.equal(b.intents[0].wave, 0)
  finish(b)
  advance(b)
  assert.equal(a.lastMove, moveKey(rule.id))
  assert.equal(b.intents[0].target, 1)
  assert.equal(b.intents[0].wave, 1)
  const ctx = {
    index: 0,
    combat: b.combat,
    enemy: a.state,
    agent: a,
    round: b.combat.round,
    previous: b.lastWave,
  }
  assert.equal(matches(rule, ctx), true)
  assert.equal(matches({ ...rule, mode: 'all' }, ctx), false)
  for (const [key, value] of Object.entries({
    standing: 2,
    round: 2,
    hp: 100,
    hurt: 0,
    mercy: 0,
    defends: 2,
    grazes: 0,
    hits: 0,
    parries: 0,
    purifies: 0,
  }))
    assert.equal(readFact(ctx, key), value, key)
  game.dispose()
})

test('按增删的真实位置迁移规则与兜底，受保护的引用和撤销记录不漂移', () => {
  const d = story()
  d.tactics.fallback = 0
  const h = new History(d)
  const insert = preset('shot')
  h.edit((p) => assert.equal(changeWave(p, 1, insert), true))
  const first = h.draft
  assert.ok(linked(first.tactics, 2))
  assert.equal(first.tactics.rules[0].wave, 2)
  assert.equal(first.waves[2].mode, 'rail')
  for (const i of [0, 2, -1, 3]) {
    assert.equal(
      h.edit((p) => assert.equal(changeWave(p, i), false)),
      false,
    )
    assert.equal(h.draft, first)
  }
  h.edit((p) => assert.equal(changeWave(p, 0, preset('guard')), true))
  assert.equal(h.draft.tactics.fallback, 1)
  assert.equal(h.draft.tactics.rules[0].wave, 3)
  h.edit((p) => assert.equal(changeWave(p, 2), true))
  assert.equal(h.draft.tactics.fallback, 1)
  assert.equal(h.draft.tactics.rules[0].wave, 2)
  h.move(false)
  h.move(false)
  assert.equal(h.draft, first)
  h.move(false)
  assert.deepEqual(h.draft, d)
})

test('验证规则、所有条件、波次引用、菜单、权重和译文。错误指出路径', () => {
  const d = story(),
    r = d.tactics.rules[0]
  assert.deepEqual(readDraft(d), d)
  const check = (item, pattern) =>
    assert.throws(
      () => readDraft({ ...d, tactics: { ...d.tactics, rules: [{ ...r, ...item }] } }),
      pattern,
    )
  for (const [k, val] of Object.entries({
    id: 0,
    wave: 2,
    mode: 'nor',
    weight: 0,
    priority: Infinity,
    limit: -1,
    cooldown: 0.5,
    lock: 'defend',
    menu: '__proto__',
    target: 'boss',
    say: { ...r.say, en: 'a'.repeat(113) },
  }))
    check({ [k]: val }, new RegExp('tactics.rules.0.' + k))
  for (const row of [
    testAt('toString', 'eq', 5),
    testAt('round', 'xyz', 3),
    testAt('hp', 'lte', 101),
    testAt('round', 'gte', 0),
  ])
    check({ tests: [row] }, /tests.0/)
  for (const change of [{ rules: [] }, { rules: [r, r] }, { fallback: 2 }, { rules: Array(17).fill(r) }])
    assert.throws(() => readDraft({ ...d, tactics: { ...d.tactics, ...change } }), /tactics/)
  const t = readDraft(d)
  r.tests[0].value = 1
  r.say.ja = '非公開'
  assert.equal(t.tactics.rules[0].tests[0].value, 2)
  assert.equal(t.tactics.rules[0].say.ja, '')
})

test('规则发言沿用发行语种选择。单页和工程不带出未发布内容', () => {
  const d = story(),
    line = d.tactics.rules[0].say
  const kit = {
    files: { 'src/page.html': '<body><!-- SCRIPT --></body>', 'vendor/NOTICES.txt': '' },
    font: 'YQ==',
    library: 'test.tgz',
    tgz: 'ZA==',
    script: '',
  }
  line['zh-CN'] = '一行 <script> 不会执行。'
  line.ja = '{bad}'
  assert.equal(issue(d), undefined)
  const page = gamePage(d, kit)
  assert.ok(!page.includes('Private draft!') && !page.includes('一行 <script>'))
  const clean = importFile(page)
  const quiet = clean.tactics.rules[0].say
  assert.equal(quiet.en, '')
  assert.equal(quiet['zh-CN'], line['zh-CN'])
  const zip = unzipSync(gameArchive(d, kit))
  assert.deepEqual(JSON.parse(strFromU8(zip['src/draft.json'])), clean)
  assert.equal(line.en, 'Private draft!')
  d.multilingual = true
  assert.deepEqual(issue(d), { locale: 'ja', key: 'taunt', reason: 'braces' })
  line.ja = '公開'
  assert.deepEqual(importFile(gamePage(d, kit)), d)
})
