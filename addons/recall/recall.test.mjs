/** @file 模拟普通使用者，导入打包后的单文件，通过正式插件管理器安装。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Arena, Game } from 'project-ultra'
import { pluginKit } from 'project-ultra/player'
import recall from './dist/recall.mjs'

function fixture(t) {
  const game = new Game({
    id: 'test/recall',
    heroes: [{ id: 'a', name: 'Lan', hp: 25, attack: 10, skills: [] }],
    items: [],
    rooms: [{ id: 'pier', spawn: { x: 120, y: 90 } }],
    encounters: {},
  })
  t.after(() => {
    game.dispose()
    assert.deepEqual(game.diagnostics.issues, [])
  })
  const kit = pluginKit()
  const load = () => game.plugins.install(recall(kit))
  const field = () =>
    new Arena(
      {
        box: { left: 0, top: 0, right: 200, bottom: 100 },
        duration: 8,
        speed: 120,
        grazeRadius: 14,
      },
      game.scope,
    )
  return { game, field, load, kit }
}

function buoy(a, ...input) {
  a.emit({ x: 100, y: 62, dx: 0, dy: 0, radius: 2, damage: 5 })
  a.update(1 / 60, new Set(input))
  assert.equal(a.contacts[0]?.kind, 'graze')
  a.update(0.5, new Set(['right', ...input]))
  assert.equal(a.x, 160)
}

test('热装覆盖当前场地和后续场地，位置独立，卸载清理画笔与移动规则', (t) => {
  const { game, field, load, kit } = fixture(t)
  const old = field()
  load()
  const other = field()
  buoy(old)
  other.update(0.5, new Set(['right']))
  other.update(0.3, new Set(['ok']))
  assert.equal(other.x, 160)
  old.update(0.3, new Set(['ok']))
  assert.equal(old.x, 100)
  assert.ok(kit.layers.graze.active(game.events))
  assert.ok(game.plugins.uninstall('example/recall'))
  assert.equal(old.motion.size, 0)
  assert.equal(other.motion.size, 0)
  assert.equal(kit.layers.graze.active(game.events), false)
  assert.equal(field().motion.size, 0)
})

test('返程中间发生碰撞，不能从弹体一端瞬移至另一端', (t) => {
  const { load, field } = fixture(t)
  load()
  const a = field()
  buoy(a)
  a.emit({ x: 130, y: 50, dx: 0, dy: 0, radius: 1, damage: 7 })
  const result = a.update(0.3, new Set(['ok']))
  assert.equal(result.damage, 7)
  assert.equal(a.contacts.filter((c) => c.kind === 'hit').length, 1)
  assert.equal(a.x, 100)
})

test('持续按住、标记过期、离开自由模式都不会误触发', (t) => {
  const { load, field } = fixture(t)
  load()
  const a = field()
  buoy(a, 'ok')
  a.update(0.3, new Set(['ok']))
  assert.equal(a.x, 160)
  a.update(3, new Set())
  a.update(0.3, new Set(['ok']))
  assert.equal(a.x, 160)
  const b = field()
  buoy(b)
  b.setMode('light')
  b.update(1 / 60, new Set())
  b.setMode('free')
  b.update(0.3, new Set(['ok']))
  assert.equal(b.x, 160)
})

test('在同一输入边沿下按 30、60、120 Hz 调用得到相同位置', (t) => {
  const { load, field } = fixture(t)
  load()
  const xs = [30, 60, 120].map((rate) => {
    const a = field()
    buoy(a)
    for (let i = 0; i < rate / 15; i++) a.update(1 / rate, new Set(['ok']))
    return a.x
  })
  assert.ok(xs[0] > 100 && xs[0] < 160)
  assert.deepEqual(xs, [xs[0], xs[0], xs[0]])
})
