/** @file 直接载入随发行版分发的 ESM，覆盖浏览器以外的插件合约。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import notes from '../addons/field-notes.mjs'
import intercom from '../addons/intercom.mjs'
import stars from '../addons/afterglow.mjs'
import { Game } from '../src/engine/index.ts'
import { balloon, pluginKit, layers, playerMessages } from '../src/player/index.ts'
import { project } from '../src/example/project.ts'
import { SpeechTrack } from '../src/engine/encounter/speech.ts'

test('行旅手记独立运行。访问次数跨读档、切语言和卸载重装都不重复', () => {
  const g = new Game(project)
  g.i18n.add(playerMessages)
  const history = g.memory.space(notes.id)
  assert.deepEqual(g.plugins.install(notes), [notes.id])
  assert.equal(history.get('log/pier').visits, 1)
  g.world.travel('cape')
  g.world.travel('pier')
  const data = g.save()
  assert.ok(g.restore(structuredClone(data)))
  assert.deepEqual(g.save(), data)
  assert.equal(history.get('log/pier').visits, 2)
  assert.equal(history.get('log/cape').visits, 1)
  const panel = (page) =>
    g.panels.sample({ title: 'Test', items: [] }, { game: g, page, item: 0, hero: 0 })
  const home = panel('bag').items[0]
  assert.equal(g.i18n.resolve(home.label), '行旅手记')
  g.i18n.use('ja')
  assert.equal(g.i18n.resolve(home.label), '旅の手帳')
  assert.equal(panel('user:field-notes/index').items.length, 2)
  g.plugins.uninstall(notes.id)
  assert.equal(panel('bag').items.length, 0)
  assert.equal(g.i18n.resolve(home.label), 'notes.title')
  g.plugins.install(notes)
  assert.equal(history.get('log/pier').visits, 2)
  assert.deepEqual(g.diagnostics.issues, [])
})
test('两份独立插件作用于已有的战斗，绘制整句、撤销插件并释放粒子层', () => {
  const g = new Game(project)
  const b = g.encounter('relay')
  const kit = pluginKit()
  assert.equal(g.plugins.install(stars(kit), intercom(kit)).length, 2)
  assert.ok(layers.battle.active(g.events))
  const voice = new SpeechTrack(b.combat, [{ source: 1, lines: [{ text: 'One more ring.' }] }])
  voice.advance(0, new Set(['ok']), new Set(), () => {})
  const lines = [],
    colors = []
  const fake = {
    save() {},
    restore() {},
    measureText() {
      return { width: 8 }
    },
    fillText(v) {
      lines.push(v)
    },
    fillRect() {
      colors.push(this.fillStyle)
    },
  }
  const draw = () =>
    balloon(fake, { events: b.events, speech: voice.frame, combat: b.combat }, [
      { x: 468, y: 60 },
      { x: 468, y: 195 },
    ])
  draw()
  assert.equal(lines.join(''), 'One more ring.')
  assert.ok(colors.includes('#9ef6ee'))
  assert.ok(g.plugins.uninstall('ultra/intercom'))
  assert.ok(g.plugins.uninstall('ultra/afterglow'))
  assert.ok(!layers.battle.active(g.events))
  lines.length = colors.length = 0
  draw()
  assert.equal(lines.join(''), 'One more ring.')
  assert.ok(!colors.includes('#9ef6ee'))
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
