/** @file 只把可核对的外观数据送入游戏、外观文件、插件工厂和源工程。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { strFromU8, unzipSync } from 'fflate'
import { Game, WaveRun } from '../src/engine/index.ts'
import { pluginKit, styles } from '../src/player/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { demonstration } from '../src/maker/example.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { History } from '../src/maker/editor/history.ts'
import { importLook, lookFile, lookModule } from '../src/maker/look-files.ts'
import { gameArchive, gamePage, importFile } from '../src/maker/files.ts'

const look = {
  gauge: { width: 30 },
  card: { segments: 7, lowAt: 32, numbers: 'percent' },
  strike: { direction: 'reverse' },
  target: { readout: 'hp' },
  bubble: { border: '#445566', size: 20 },
}
const kit = {
  files: { 'src/page.html': '<body><!-- SCRIPT --></body>', 'vendor/NOTICES.txt': 'Copyright' },
  font: 'YQ==',
  tgz: 'ZA==',
  library: 'mock.tgz',
  script: '',
  version: 'test',
}

test('旧剧本沿用主题，外观可以撤销，单页、独立工程与 JSON 可以往返', () => {
  const d = fresh()
  const history = new History(d)
  assert.equal('look' in readDraft({ ...d, look: {} }), false)
  history.edit((next) => {
    next.look = look
  })
  assert.equal(history.move(false), true)
  assert.deepEqual(history.draft, d)
  history.move(true)
  const edited = history.draft
  assert.deepEqual(importFile(gamePage(edited, kit)).look, look)
  assert.deepEqual(importLook(lookFile(look)), look)
  const files = unzipSync(gameArchive(edited, kit))
  assert.deepEqual(JSON.parse(strFromU8(files['src/draft.json'])).look, look)
  assert.throws(() => readDraft({ ...edited, look: { target: { hp: 'chosen' } } }), /look.target.hp/)
  assert.throws(() => importLook(JSON.stringify(edited)))
  assert.throws(() => importLook(' '.repeat(40000) + lookFile(look)), /look.size/)
})

test('装饰性插件可以跨工程挂载，打包不夹带本地剧本，原示范照常通过', async () => {
  const d = fresh()
  const styled = makeGame({ ...d, look })
  const local = new Game(styled)
  const other = new Game(makeGame(fresh('ja')))
  const meter = (game) => styles.gauge.resolve(game.events, { width: 23 }, {}).width
  assert.equal(meter(local), 30)
  assert.equal(meter(other), 23)
  const secret = 'do-not-export-this-material'
  d.lines['zh-CN'].title = secret
  const src = lookModule({ ...d, look })
  assert.ok(!src.includes(secret))
  const factory = (await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(src))).default
  const mod = factory(pluginKit())
  assert.throws(() => factory({}), /applyBattleLook/)
  other.plugins.install(mod)
  assert.equal(meter(other), 30)
  other.plugins.uninstall(mod.id)
  assert.equal(meter(other), 23)
  local.dispose()
  other.dispose()
  assert.equal(meter(local), 23)
  const run = WaveRun.replay(styled, demonstration(styled, 0))
  while (!run.done) run.step()
  assert.equal(run.verified, true)
  assert.equal(run.hits, 0)
})

test('交换文件拒绝脚本、混入字段和畸形标识', () => {
  const id = fresh().id
  for (const invalid of [
    { bubble: { draw: 'fn' } },
    { strike: { perfect: '</script>' } },
    { gauge: { title: 'alert(1)' } },
    { card: { segments: 0 } },
    { card: { numbers: 'damage' } },
  ]) {
    assert.throws(() => lookModule({ id, look: invalid }))
    assert.throws(() => importLook(JSON.stringify({ format: 'ultra.look/1', look: invalid })))
  }
  assert.throws(() => importLook(JSON.stringify({ format: 'ultra.look/1', look, code: 'void 0' })))
  assert.throws(() => lookModule({ id: '" + foo', look }), /id/)
  assert.throws(() => lookModule({ id: [id], look }), /id/)
  assert.throws(() => lookModule({ id, look }, ['enemy-0'], 1), /subject/)
  assert.throws(() => lookModule({ id, look: {} }), /look.empty/)
})

test('队员卡试镜单独模拟受击和护盾，导出的阵容保持原有初始值', async () => {
  const { LookSample } = await import('../src/maker/editor/sample.ts')
  const d = fresh()
  d.look = look
  assert.throws(() => readDraft({ ...d, localLook: { card: look.card } }), /localLook/)
  assert.throws(() => lookModule({ id: d.id, look: { card: look.card } }, 'enemy-0'), /subject/)
  const shot = new LookSample()
  shot.part = 'card'
  for (const hp of [0, 32, 100]) {
    shot.at.card = hp
    shot.inspect(d, (b) => {
      const [lead, friend] = b.combat.party
      assert.equal(lead.hp, Math.round((hp * lead.maxHp) / 100))
      assert.equal(b.combat.actor, hp ? 0 : 1)
      assert.equal(friend.statuses[0].shield, 26)
      assert.deepEqual(styles.card.resolve(b.events, {}, { battle: b }), look.card)
    })
  }
  const game = new Game(makeGame(d))
  const real = game.encounter(Object.keys(makeGame(d).encounters)[0])
  assert.ok(real.combat.party.every((h) => h.hp === h.maxHp && !h.statuses.length))
  game.dispose()
})
test('个人样式按稳定身份生效，私有 HP 可以覆盖全局问号。攻击和 TP 始终全场共享', async () => {
  const { enlist, moveRole } = await import('../src/maker/casting.ts')
  const { LookSample } = await import('../src/maker/editor/sample.ts')
  const draft = fresh()
  const key = enlist(draft)
  draft.look = { bubble: { color: '#abcbee', size: 22 }, target: { readout: 'conceal', size: 19 } }
  draft.look.aim = { shape: 'chevron', others: 100 }
  draft.foes[0].localLook = {
    bubble: { color: '#010203' },
    target: { readout: 'hp' },
    aim: { shape: 'diamond' },
  }
  const d = readDraft(draft)
  assert.throws(() => readDraft({ ...d, localLook: { gauge: { size: 14 } } }), /localLook/)
  const sample = new LookSample()
  sample.who = key
  const portrait = (b) =>
    styles.bubble.resolve(b.events, { color: 'blue' }, { battle: b, line: b.speech })
  for (const i of [1, 0]) {
    sample.part = 'bubble'
    sample.inspect(d, (b) => {
      assert.equal(b.speech.source, i)
      assert.deepEqual(portrait(b), { color: '#010203', size: 22 })
    })
    sample.part = 'target'
    sample.inspect(d, (b) => {
      const base = {
        meters: [{ id: 'hp', text: '70%', fraction: 0.7, title: 'HP', fill: '#fff', empty: '#000' }],
      }
      const read = (id, side = 'enemy') =>
        styles.target.resolve(b.events, base, { battle: b, target: { side, id, hp: 7, maxHp: 10 } })
      assert.equal(read(key).meters[0].text, '7/10')
      assert.equal(read(key).size, 19)
      assert.equal(read(key).meters[0].fraction, 0.7)
      assert.equal(read('enemy-0').meters[0].text, '?')
      assert.equal(read(key, 'party').meters[0].text, '?')
      assert.deepEqual(b.events.diagnostics.issues, [])
    })
    sample.part = 'aim'
    sample.inspect(d, (b) => {
      assert.equal(b.options[b.cursor].id, i)
      const marker = (id) =>
        styles.aim.resolve(b.events, {}, { battle: b, target: { id, side: 'enemy' } })
      assert.deepEqual(marker(key), { shape: 'diamond', others: 100 })
      assert.deepEqual(marker('enemy-0'), { shape: 'chevron', others: 100 })
      assert.deepEqual(b.events.diagnostics.issues, [])
    })
    moveRole(d, key, -1)
  }
  sample.part = 'bubble'
  sample.plain = true
  sample.inspect(d, (b) => assert.equal(portrait(b).color, 'blue'))
  const id = d.id,
    style = d.foes[0].localLook
  assert.throws(() => lookModule({ id, look: style }, 'enemy-"'))
  assert.throws(() => lookModule({ id, look }, key))
  const src = lookModule({ id, look: style }, key)
  const factory = (await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(src))).default
  const mod = factory(pluginKit())
  const g = new Game(
    makeGame({ ...d, look: undefined, foes: d.foes.map((f) => ({ ...f, localLook: undefined })) }),
  )
  const b = g.encounter('dusk')
  const color = (source) =>
    styles.bubble.resolve(b.events, { color: 'blue' }, { battle: b, line: { source } }).color
  g.plugins.install(mod)
  assert.equal(color(0), '#010203')
  assert.equal(color(1), 'blue')
  const arrow = (id) =>
    styles.aim.resolve(b.events, {}, { battle: b, target: { side: 'enemy', id } }).shape
  assert.equal(arrow(key), 'diamond')
  assert.equal(arrow('enemy-0'), undefined)
  g.plugins.uninstall(mod.id)
  assert.equal(arrow(key), undefined)
  assert.equal(color(0), 'blue')
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
test('预演招式时个人和全场样式都能覆盖。导出的独立插件只跟随指定角色获准使用的招式', async () => {
  const { nextRule } = await import('../src/maker/project/tactics.ts')
  const { enlist } = await import('../src/maker/casting.ts')
  const { LookSample } = await import('../src/maker/editor/sample.ts')
  const d = fresh()
  const actor = enlist(d)
  const effect = {
    gauge: { ticks: 6 },
    target: { columns: 'native', readout: 'hp' },
    bubble: { size: 23 },
  }
  const move = { ...nextRule([], 0), limit: 1, look: effect }
  d.look = { target: { columns: 'names' }, gauge: { ticks: 1 } }
  d.foes[0].localLook = { bubble: { color: '#ffee88' } }
  d.foes[0].tactics = { rules: [move], fallback: 'cycle' }
  const draft = readDraft(d)
  const sample = new LookSample()
  sample.who = actor
  sample.lookRule = move.id
  sample.part = 'bubble'
  sample.inspect(draft, (b) => {
    const style = styles.bubble.resolve(b.events, {}, { battle: b, line: b.speech })
    assert.deepEqual(style, { color: '#ffee88', size: 23 })
    assert.deepEqual(b.events.diagnostics.issues, [])
  })
  const gauge = (b) => styles.gauge.resolve(b.events, {}, { battle: b }).ticks
  sample.part = 'gauge'
  sample.inspect(draft, (b) => assert.equal(gauge(b), 6))
  sample.plain = true
  sample.inspect(draft, (b) => assert.equal(gauge(b), undefined))
  delete d.foes[0].tactics.rules[0].look
  const g = new Game(makeGame(readDraft(d)))
  const b = g.encounter('dusk')
  const src = lookModule({ id: d.id, look: effect }, actor, 1)
  assert.throws(() => lookModule({ id: d.id, look: effect }, actor, '1);'), /rule/)
  const factory = (await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(src))).default
  const mod = factory(pluginKit())
  assert.deepEqual(g.plugins.install(mod), [mod.id])
  assert.equal(gauge(b), 1)
  const idle = new Set(),
    ok = new Set(['ok'])
  const round = () => {
    for (let k = 0; k < 2; k++) assert.ok(b.submit({ kind: 'defend', target: 0 }))
    for (let i = 0; i < 720 && b.stage !== 'command'; i++)
      b.step(1 / 60, idle, b.stage === 'log' || b.stage === 'speech' ? ok : idle)
    assert.equal(b.stage, 'command')
  }
  round()
  assert.equal(gauge(b), 6)
  const bars = (id) =>
    styles.target.resolve(
      b.events,
      { meters: [{ id: 'hp', fraction: 1, title: 'HP', text: '100%', empty: '#000', fill: '#3f3' }] },
      { battle: b, target: { side: 'enemy', id, hp: 10, maxHp: 10 } },
    ).meters
  assert.equal(bars(actor)[0].text, '10/10')
  assert.deepEqual(bars('enemy-0'), [])
  assert.equal(g.plugins.uninstall(mod.id), true)
  assert.equal(gauge(b), 1)
  g.plugins.install(mod)
  assert.equal(gauge(b), 6)
  round()
  assert.equal(gauge(b), 1)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('空白工程加载整场和个人外观。无论装入顺序，单人可重新揭开 HP，移除后返回整场掩码', async () => {
  const kit = pluginKit()
  const { BattleLookStack } = kit
  const d = fresh()
  const read = async (look, key) => {
    const src = lookModule({ id: d.id, look }, key)
    return (await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(src))).default(kit)
  }
  const hidden = await read({ target: { columns: 'names' } })
  const personal = await read({ target: { columns: 'native', readout: 'hp' } }, 'enemy-0')
  const game = makeGame(d)
  for (const order of [
    [hidden, personal],
    [personal, hidden],
  ]) {
    const g = new Game(game)
    const battle = g.encounter('dusk')
    const view = (id) =>
      styles.target.resolve(
        battle.events,
        { meters: [{ id: 'hp', title: 'HP', fraction: 0.5, text: '50%', empty: '#000', fill: '#aaa' }] },
        { battle, target: { id, side: 'enemy', hp: 4, maxHp: 8 } },
      ).meters
    assert.deepEqual(
      g.plugins.install(...order),
      order.map((m) => m.id),
    )
    const stack = BattleLookStack.forGame(g)
    assert.equal(stack.size, 2)
    assert.equal(view('enemy-0')[0].text, '4/8')
    assert.deepEqual(view('enemy-1'), [])
    assert.ok(g.plugins.uninstall(personal.id))
    assert.deepEqual(view('enemy-0'), [])
    assert.ok(g.plugins.uninstall(hidden.id))
    assert.equal(view('enemy-0')[0].text, '50%')
    assert.equal(stack.size, 0)
    assert.deepEqual(g.diagnostics.issues, [])
    g.dispose()
    assert.throws(() => BattleLookStack.forGame(g), /disposed/)
  }
})
