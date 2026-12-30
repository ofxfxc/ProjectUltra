/** @file 工作台生成的每一个计数器都能直接作为 ESM 使用。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { signals, signalGuide } from '../tools/signals.mjs'
import { counterPlugin } from '../src/workshop/probe.ts'
import { EventBus, EventScope } from '../src/engine/index.ts'
import { pluginKit } from '../src/player/index.ts'

test('事件手册与声明、译文和源码坐标一致，示例只能来自受限的标识符', async () => {
  const entries = signals()
  assert.equal(signalGuide(entries), await readFile('docs/SIGNALS.md', 'utf8'))
  const files = new Map()
  for (const { file, line, key } of entries) {
    if (!files.has(file)) files.set(file, (await readFile(file, 'utf8')).split('\n'))
    assert.ok(files.get(file)[line - 1].includes("'" + key + "':"), key)
  }
  assert.ok(entries.find((x) => x.key === 'menu:open').cancel)
  assert.ok(!entries.find((x) => x.key === 'menu:after').cancel)
  assert.ok(entries.find((x) => x.key === 'bullet:tick').direct)
  for (const key of ['x:y\n', 'a:1', "x:a'", 'x:a);alert()//', 'x:y:z'])
    assert.throws(() => counterPlugin(key))
})
test('逐项动态导入生成的事件插件，计数与重绘隔离，作用域释放后撤销监听与绘图', async () => {
  const kit = pluginKit()
  for (const { key } of signals()) {
    const source = counterPlugin(key)
    const loaded = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))
    const mod = loaded.default(kit)
    const bus = new EventBus(),
      scope = new EventScope(bus, mod.id)
    scope.game = { role: 'practice' }
    mod.setup(scope)
    const painted = []
    const c = {
      save() {},
      restore() {},
      translate(x, y) {
        assert.equal(y, -kit.engine.practiceTop)
      },
      measureText(label) {
        return { width: label.length * 7 }
      },
      fillRect() {},
      fillText(text) {
        painted.push(text)
      },
    }
    const render = () => kit.layers.arena.draw(bus, { c }, () => {})
    render()
    bus.emit(key, {})
    render()
    render()
    bus.emit(key, {})
    render()
    assert.deepEqual(painted, [key + '  1', key + '  1', key + '  2'])
    bus.clock.advance(2)
    render()
    assert.equal(painted.length, 3)
    scope.dispose()
    assert.ok(
      !bus.listening(key) &&
        !kit.layers.arena.active(bus) &&
        !kit.layers.world.active(bus) &&
        !kit.layers.battle.active(bus),
    )
    assert.deepEqual(bus.diagnostics.issues, [])
  }
})
