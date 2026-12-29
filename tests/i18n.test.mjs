import { test } from 'node:test'
import assert from 'node:assert/strict'
import { I18n, Game, typeset, paginate } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { checkCatalogs } from '../src/author/index.ts'

test('词典互相隔离，按区域回退，支持增量覆盖、转义、占位符及复数', () => {
  const first = new I18n('en', {
    en: {
      collect: { one: '{count} key', other: '{count} keys' },
      narrate: '{who} has {what}.{wait:0.1}{reset}',
      who: 'Sky',
    },
    'en-GB': { who: 'Skye' },
    fr: { bonus: 'Bonus' },
  })
  assert.ok(first.use('en_gb'))
  assert.equal(first.resolve('@who'), 'Skye')
  assert.equal(first.t('collect', { count: 1 }), '1 key')
  assert.equal(
    first.t('narrate', { who: '@who', what: { key: 'collect', values: { count: 2 } } }),
    'Skye has 2 keys.{wait:0.1}{reset}',
  )
  assert.equal(first.resolve('@@handle'), '@handle')
  assert.equal(first.resolve('hello @world'), 'hello @world')
  assert.equal(first.t('constructor'), 'constructor')
  assert.equal(first.use('???'), false)
  assert.equal(first.locale, 'en-GB')
  const version = first.version
  first.add({ 'en-GB': { 'cmd.attack': 'HIT' } })
  assert.ok(first.version > version)
  assert.equal(first.t('cmd.attack'), 'HIT')
  first.use('fr-CA')
  assert.equal(first.t('bonus'), 'Bonus')
  assert.equal(first.t('cmd.attack'), 'FIGHT')
  assert.equal(new I18n().t('cmd.attack'), '攻击')
})

test('跨语言保存和加载保持选项、战斗和进度，不序列化任何台词', () => {
  const g = new Game(project)
  const press = (action) => g.step(1 / 60, new Set(), new Set([action]))
  press('ok')
  press('right')
  const before = structuredClone(g.save())
  assert.equal(g.world.dialogue.selected, 1)
  g.i18n.use('en-US')
  assert.equal(g.world.dialogue.choices[1].text, 'Later')
  assert.equal(g.world.dialogue.speaker, 'Guide')
  assert.deepEqual(g.save(), before)
  const other = new Game({ ...project, locale: 'ja' })
  assert.ok(other.restore(before))
  assert.equal(other.world.dialogue.selected, 1)
  assert.equal(other.world.dialogue.choices[1].text, 'また今度')
  press('left')
  press('ok')
  assert.equal(g.battle.options[0].text, 'FIGHT')
  const battle = g.battle
  battle.choose(1)
  battle.choose(0)
  g.i18n.use('ja')
  assert.equal(battle.options[0].text, 'まねる')
  battle.choose(0)
  battle.choose(5)
  battle.choose(5)
  assert.equal(battle.stage, 'log')
  assert.match(battle.log[0], /まねる/)
  assert.equal(battle.combat.enemies[0].mercy, 50)
  g.i18n.use('en')
  assert.match(battle.log[0], /Mimic/)
  assert.equal(battle.combat.enemies[0].mercy, 50)
  press('ok')
  assert.equal(battle.stage, 'wave')
  const wave = battle.arena
  g.i18n.use('zh-CN')
  assert.equal(battle.arena, wave)
  assert.match(battle.log[0], /模仿振翅/)
})

test('分页时英文单词不被随意拆开，中文标点不占行首，字素与颜色保留', () => {
  const box = { width: 6, lineHeight: 10, rows: 2, measure: () => 1 }
  const pages = paginate(typeset('four the\n{color:#abc123}12345678'), box)
  assert.equal(pages[0].find((g) => g.value === 't').x, 0)
  assert.equal(pages[0].find((g) => g.value === 't').y, 10)
  assert.equal(pages[1][0].color, '#abc123')
  assert.equal(pages[1][6].y, 10)
  const cn = paginate(typeset('一二三四五六，七。'), box)
  assert.equal(cn[0][5].x, 0)
  assert.equal(cn[0][6].x, 1)
  assert.equal(paginate(typeset('e\u0301'), box)[0].length, 1)
  assert.throws(() => paginate([], { ...box, rows: 0 }), RangeError)
  assert.throws(() => paginate(typeset('A'), { ...box, measure: () => NaN }), RangeError)
})

test('发行检查指出缺词、占位符错位与未定义的剧情引用', () => {
  const packs = {
    ui: {
      'zh-CN': { a: '{n}回合', b: '胜利' },
      en: { a: '{other} turns' },
      ja: { a: '{n}ターン', b: '勝利' },
    },
  }
  const problems = checkCatalogs(packs, { npc: [{ text: '@bad.reference' }] })
  assert.equal(problems.length, 3)
  assert.match(problems.join(','), /en a/)
  assert.match(problems.join(','), /en b/)
  assert.match(problems.join(','), /bad.reference/)
})
