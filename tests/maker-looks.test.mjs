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
  ]) {
    assert.throws(() => lookModule({ id, look: invalid }))
    assert.throws(() => importLook(JSON.stringify({ format: 'ultra.look/1', look: invalid })))
  }
  assert.throws(() => importLook(JSON.stringify({ format: 'ultra.look/1', look, code: 'void 0' })))
  assert.throws(() => lookModule({ id: '" + foo', look }), /id/)
  assert.throws(() => lookModule({ id, look: {} }), /look.empty/)
})

test('个人样式按稳定身份生效，私有 HP 可以覆盖全局问号。攻击和 TP 始终全场共享', async () => {
  const { enlist, moveRole } = await import('../src/maker/casting.ts')
  const { LookSample } = await import('../src/maker/editor/sample.ts')
  const draft = fresh()
  const key = enlist(draft)
  draft.look = { bubble: { color: '#abcbee', size: 22 }, target: { readout: 'conceal', size: 19 } }
  draft.foes[0].localLook = { bubble: { color: '#010203' }, target: { readout: 'hp' } }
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
  g.plugins.uninstall(mod.id)
  assert.equal(color(0), 'blue')
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
