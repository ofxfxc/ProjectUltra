import { test } from 'node:test'
import assert from 'node:assert/strict'
import { populateLanguages } from '../src/player/index.ts'
import { I18n, Game, typeset, paginate, matchLocale } from '../src/engine/index.ts'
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

test('语言优先区分书写系统、地区和主语言，处理不支持的用户偏好', () => {
  const locales = ['zh-CN', 'en', 'zh-Hant', 'ja', 'en-GB', 'sr-Latn', 'sr-Cyrl']
  assert.equal(matchLocale(locales, 'zh_TW'), 'zh-Hant')
  assert.equal(matchLocale(locales, 'zh-HK'), 'zh-Hant')
  assert.equal(matchLocale(locales, 'zh-SG'), 'zh-CN')
  assert.equal(matchLocale(locales, 'ja-JP-u-ca-japanese'), 'ja')
  assert.equal(matchLocale(locales, 'en_GB'), 'en-GB')
  assert.equal(matchLocale(locales, 'en-IE'), 'en')
  assert.equal(matchLocale(locales, 'sr-Latn-BA'), 'sr-Latn')
  assert.equal(matchLocale(locales, 'sr-RS'), 'sr-Cyrl')
  assert.equal(matchLocale(locales, '???', null, 'fr', 'ja'), 'ja')
  assert.equal(matchLocale(['???']), undefined)
  assert.equal(matchLocale(['pt-BR', 'pt-PT'], 'pt_pt'), 'pt-PT')
  const tr = new I18n('en', {
    'zh-Hant': { light: '燈' },
    'zh-CN': { light: '灯' },
    'zh-HK': { wind: '風' },
  })
  tr.use('zh_HK')
  assert.equal(tr.t('wind'), '風')
  assert.equal(tr.t('light'), '燈')
  tr.use('zh-Hans')
  assert.equal(tr.t('light'), '灯')
})

test('选择器根据作者的词典显示新增语言，支持自定义标签并去掉重复值', () => {
  const field = {
    options: [
      { value: 'en', text: 'EN' },
      { value: 'ja', text: '日本語' },
    ],
    ownerDocument: {
      createElement(name) {
        assert.equal(name, 'option')
        return {}
      },
    },
    replaceChildren(...options) {
      this.options = options
    },
  }
  const tr = new I18n('fr', { fr: {}, 'pt-BR': {} })
  const available = ['en', 'pt-br', 'fr', 'pt_BR', '???']
  assert.equal(populateLanguages(field, tr, 'pt', available), 'pt-BR')
  assert.deepEqual(
    field.options.map((o) => o.lang),
    ['en', 'pt-BR', 'fr'],
  )
  assert.equal(field.options[0].text, 'EN')
  assert.ok(field.options[1].text.length > 0)
  assert.equal(field.value, 'pt-BR')
  assert.equal(tr.locale, 'fr')
  assert.equal(populateLanguages(field, tr, 'es', available), 'fr')
  assert.throws(() => populateLanguages(field, tr, null, []), RangeError)
})

test('插件词典可叠加和任意顺序撤回，不把覆盖层写进基础导出。卸载不抹掉作者期间的修改', () => {
  const game = new Game(project)
  const { i18n: tr, scope } = game
  const layer = scope.fork()
  const changes = []
  scope.on('locale:change', (e) =>
    changes.push([e.target, e.data.previous, tr.t('greet'), tr.use('de')]),
  )
  const words = { en: { greet: 'Hello' }, fr: { greet: 'Salut' } }
  const higher = tr.overlay(words, layer, 5)
  words.fr.greet = 'invalid'
  const lower = tr.overlay({ en: { greet: 'Welcome' }, de: { greet: 'Hallo' } }, layer, -2)
  tr.add({ en: { greet: 'Morning' } })
  tr.use('en')
  assert.equal(tr.dictionary('en').greet, 'Morning')
  assert.equal(tr.dictionary('en', true).greet, 'Hello')
  assert.equal(tr.dictionary('fr'), undefined)
  assert.equal(tr.t('greet'), 'Hello')
  tr.use('fr-CA')
  tr.use('fr-ca')
  assert.equal(tr.t('greet'), 'Salut')
  assert.deepEqual(changes, [
    ['en', 'zh-CN', 'Hello', false],
    ['fr-CA', 'en', 'Salut', false],
  ])
  lower()
  assert.ok(!tr.locales.includes('de'))
  tr.use('en')
  higher()
  higher()
  assert.equal(tr.t('greet'), 'Morning')
  assert.deepEqual(tr.overlayLocales, [])
  assert.throws(() => tr.replace('en', { broken: { one: 'Invalid' } }), TypeError)
  assert.equal(tr.t('greet'), 'Morning')
  tr.overlay({ en: { greet: 'Night' } }, layer)
  layer.dispose()
  assert.equal(tr.t('greet'), 'Morning')
  const before = changes.length
  game.dispose()
  tr.use('ja')
  assert.equal(changes.length, before)
})
test('插件 setup 中断时自动撤回临时语言，外部失败的语言观察者不阻止其他游戏接收事件', () => {
  const game = new Game(project)
  const tr = game.i18n
  assert.deepEqual(
    game.plugins.install({
      id: 'faulty',
      api: 1,
      setup(api) {
        api.translations({ fr: { foo: 'a' } })
        throw Error('fail')
      },
    }),
    [],
  )
  assert.deepEqual(tr.overlayLocales, [])
  const sibling = new Game(project, undefined, tr)
  tr.onLanguage(game.scope, () => {
    throw Error('broken listener')
  })
  let seen = 0
  sibling.scope.on('locale:change', () => seen++)
  tr.use('ja')
  assert.equal(seen, 1)
  assert.equal(game.diagnostics.issues.at(-1).code, 'i18n')
  assert.deepEqual(sibling.diagnostics.issues, [])
})

test('短句均衡只移动合法断点，保留标点、字素、声线、显式换行和既有页界', () => {
  const area = { width: 8, lineHeight: 12, rows: 3, balance: true, measure: () => 1 }
  const split = (line, extra = {}) => {
    const [page] = paginate(typeset(line), { ...area, ...extra })
    return [...new Set(page.map((g) => g.y))].map((y) =>
      page
        .filter((g) => g.y === y)
        .map((g) => g.value)
        .join(''),
    )
  }
  assert.deepEqual(split('别挂。就再听七秒。'), ['别挂。', '就再听七秒。'])
  assert.deepEqual(split('别挂。就再听七秒。', { balance: false }), ['别挂。就再听七', '秒。'])
  assert.deepEqual(split('别挂。就再听七\n秒。'), ['别挂。就再听七', '秒。'])
  assert.deepEqual(split('可这只灯蛾，每到第七声，就抱住钟舌不松爪。', { width: 19 }), [
    '可这只灯蛾，每到第七声，',
    '就抱住钟舌不松爪。',
  ])
  assert.deepEqual(split('Hold on for me.', { width: 12 }), ['Hold on', 'for me.'])
  assert.deepEqual(split('つないで。あと七秒。'), ['つないで。', 'あと七秒。'])
  for (const value of [
    '超長い一行👩‍🚀。まだ続く。',
    'éA     BC XYZ',
    'ABCDEFGHILKLMNO',
    '一二三四五六七八九十一二三四五六七八九十一二三四五六七八九十',
  ]) {
    const glyphs = typeset(value)
    const pages = paginate(glyphs, area)
    const original = paginate(glyphs, { ...area, balance: false })
    assert.equal(pages.length, original.length)
    if (pages.length > 1) assert.deepEqual(pages, original)
    for (const g of pages.flat()) {
      assert.equal(g.value, glyphs[g.index].value)
      assert.ok(g.x < area.width)
    }
  }
})

test('硬换行之间分别均衡，不吞掉空行、样式和页界，不给跨页段落重新分页', () => {
  const area = { width: 8, lineHeight: 12, rows: 4, balance: true, measure: () => 1 }
  const glyphs = typeset('喂。\n{color:#ac37eb}别挂。就再听七秒。\n\nHold on for me.\n好。')
  const pages = paginate(glyphs, area)
  const row = (p, y) =>
    p
      .filter((g) => g.y === y * 12)
      .map((g) => g.value)
      .join('')
  assert.equal(pages.length, 2)
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => row(pages[0], i)),
    ['喂。', '别挂。', '就再听七秒。', ''],
  )
  assert.deepEqual(
    [0, 1, 2].map((i) => row(pages[1], i)),
    ['Hold on', 'for me.', '好。'],
  )
  for (const { index, x, y, ...g } of pages.flat()) {
    assert.deepEqual(g, glyphs[index])
    assert.ok(x >= 0 && x < 8 && y >= 0 && y < 48)
  }
  const long = typeset('上\n界\n之\n别挂。就再听七秒。\n下')
  assert.deepEqual(paginate(long, area), paginate(long, { ...area, balance: false }))
})

test('整段翻页不拆短段，超长段仍自动跨页，原稿索引和每字语音可追溯', () => {
  const area = {
    width: 5,
    rows: 4,
    lineHeight: 10,
    measure: () => 1,
    balance: true,
    keepParagraphs: true,
  }
  const source = '开头\n续行\n\n{voice:7}等一下。\n还有一句。\n\n' + '弦'.repeat(21) + '\n\n\n尾声\n\n'
  const glyphs = typeset(source)
  const pages = paginate(glyphs, area)
  assert.deepEqual(
    pages.map((p) => p.map((g) => g.value).join('')),
    ['开头续行', '等一下。还有一句。', '弦'.repeat(20), '弦尾声'],
  )
  assert.deepEqual(
    pages.at(-1).map((g) => g.y),
    [0, 20, 20],
  )
  for (const { x, y, index, ...g } of pages.flat()) {
    assert.deepEqual(g, glyphs[index])
    assert.ok(y >= 0 && y < 40 && x >= 0 && x < 5)
  }
  assert.deepEqual(paginate(typeset('\n\n\n'), area), [[]])
  const legacy = paginate(glyphs, { ...area, keepParagraphs: false })
  assert.equal(legacy[0].at(-1).value, '。')
  assert.equal(legacy[0].at(-1).voice, 7)
  assert.deepEqual(
    paginate(typeset('a\nb'), area),
    paginate(typeset('a\nb'), { ...area, keepParagraphs: false }),
  )
})

test('有整段翻页时仍然只测量一次，按字素保留英文、日文和合字', () => {
  let calls = 0
  const glyphs = typeset('I see.\n\nきょうは。\n\n{face:x}e\u0301👩‍🚀')
  const pages = paginate(glyphs, {
    width: 8,
    rows: 3,
    lineHeight: 1,
    keepParagraphs: true,
    measure: () => {
      calls++
      return 1
    },
  })
  assert.equal(calls, glyphs.filter((g) => g.value !== '\n').length)
  assert.deepEqual(
    pages.map((p) => p.map((g) => g.value).join('')),
    ['I see.きょうは。', 'e\u0301👩‍🚀'],
  )
  assert.equal(pages[1][1].face, 'x')
})
