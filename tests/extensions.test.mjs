import test from 'node:test'
import assert from 'node:assert/strict'
import { Player, layers, pluginKit, readPlugin } from '../src/player/index.ts'
import { project } from '../src/example/project.ts'
const plugin = (id, setup, requires) => ({ api: 1, id, setup, requires })
const host = (fn) => {
  const prior = { window: globalThis.window, document: globalThis.document }
  globalThis.window = new EventTarget()
  globalThis.document = new EventTarget()
  const canvas = Object.assign(new EventTarget(), { getContext: () => ({ save() {}, restore() {} }) })
  const p = new Player(canvas, project, { drawMap() {} })
  try {
    fn(p)
  } finally {
    p.dispose()
    for (const key in prior)
      if (prior[key]) globalThis[key] = prior[key]
      else delete globalThis[key]
  }
}
test('在运行中装入模块，接管已有和今后的战斗，切换练习、重开或进入试跑时不共享实例', () =>
  host((p) => {
    const hosts = [],
      battles = [],
      removed = []
    const ext = plugin('addon', (api) => {
      hosts.push(api.game)
      const current = { calls: 0 }
      api.provide('stats', current)
      api.forBattles((b, scope) => {
        battles.push(b)
        b.commands.patch((rows) => rows.filter((r) => r.key !== 'attack'), scope)
        layers.enemy.wrap(scope, (_, draw) => draw())
        scope.on('battle:step', () => current.calls++)
        return () => removed.push(b)
      })
    })
    const initial = p.game.save()
    assert.equal(p.extensions.size, 3)
    assert.deepEqual(p.extensions.install(ext), ['addon'])
    assert.deepEqual(
      hosts.map((g) => g.role),
      ['story', 'trial', 'practice'],
    )
    assert.equal(battles.length, 2)
    assert.equal(battles[0].options[0].key, 'act')
    assert.ok(layers.enemy.active(battles[0].events))
    assert.notEqual(hosts[0].plugins.service('stats'), hosts[1].plugins.service('stats'))
    p.selectEncounter('warden')
    assert.equal(p.extensions.size, 3)
    assert.equal(removed.length, 2)
    assert.ok(!layers.enemy.active(battles[0].events))
    p.selectWave(0)
    assert.equal(p.extensions.size, 3)
    assert.equal(removed.length, 3)
    p.switchMode('battle')
    p.reset()
    assert.equal(removed.length, 4)
    assert.equal(p.battle.options[0].key, 'act')
    const retained = p.battle
    assert.ok(p.playtest(project.rooms[0].id))
    assert.equal(p.game.role, 'playtest')
    assert.ok(p.game.plugins.has('addon'))
    assert.equal(p.extensions.size, 4)
    assert.ok(p.endPlaytest())
    assert.equal(p.extensions.size, 3)
    assert.ok(p.extensions.uninstall('addon'))
    assert.equal(p.extensions.ids.length, 0)
    assert.equal(retained.options[0].key, 'attack')
    assert.deepEqual(p.game.save(), initial)
    assert.deepEqual(new Set(removed), new Set(battles))
    assert.equal(hosts.filter((g) => g.plugins.has('addon')).length, 0)
    p.dispose()
    assert.equal(p.extensions.size, 0)
    assert.ok(hosts.every((g) => g.battles.length === 0))
    assert.throws(() => p.extensions.install(ext))
  }))
test('任意活跃宿主拒绝插件时回收已注册的渲染、记忆、随机流与资源', () =>
  host((p) => {
    const before = p.game.save(),
      released = []
    const broken = plugin('broken', (api) => {
      layers.map.wrap(api, () => {})
      api.memory.set('visits', 4)
      api.events.dice.roll()
      api.own(() => released.push(api.game.role))
      api.forBattles((b, scope) => {
        b.memory.space('log').set('hidden', true)
        b.commands.patch(() => ['defend'], scope)
      })
      if (api.game.role === 'practice') throw Error('practice failed')
    })
    assert.throws(() => p.extensions.install(broken), /practice failed/)
    assert.deepEqual(released, ['practice', 'trial', 'story'])
    assert.deepEqual(p.extensions.ids, [])
    assert.ok(!layers.map.active(p.game.events))
    assert.deepEqual(p.game.save(), before)
    p.switchMode('battle')
    assert.equal(p.battle.options.length, 6)
    assert.ok(p.battle.memory.empty)
    assert.equal(p.extensions.size, 3)
  }))

test('动态依赖乱序安装，默认保护被依赖项，显式级联卸载后重开也不复现', () =>
  host((p) => {
    const provider = plugin('light', (api) => api.provide('light', true))
    const rain = plugin(
      'rain',
      (api) => {
        assert.equal(api.use('light'), true)
      },
      ['light'],
    )
    assert.deepEqual(p.extensions.install(rain, provider), ['light', 'rain'])
    assert.throws(() => p.extensions.install(rain), /duplicate/)
    assert.equal(p.extensions.uninstall('light'), false)
    assert.ok(p.extensions.uninstall('light', true))
    p.reset()
    assert.deepEqual(p.extensions.ids, [])
    assert.equal(p.game.plugins.has('rain'), false)
  }))
test('SDK 与游戏共享类型实例，不能把字符串网址直接交给本地模块读取器', async () => {
  assert.equal(pluginKit().layers, layers)
  assert.equal(pluginKit().engine.pluginAPI, 1)
  await assert.rejects(readPlugin('https://example.org/example.mjs'), /本地/)
  await assert.rejects(readPlugin(new Blob([])), /非空/)
})
