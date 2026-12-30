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
