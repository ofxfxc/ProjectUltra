import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, topActivity } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { tideEdition } from '../src/example/tide/edition.ts'
import { headlandScene } from '../src/example/tide/scene.ts'
import { dial } from '../src/example/tide/fold.ts'
import { views, stand, folding } from '../src/example/tide/layout.ts'

const gameFile = tideEdition(project)
function play(hz = 60) {
  const game = new Game(gameFile)
  const w = game.world
  const step = (seconds = 1 / hz, ...keys) => {
    const held = new Set(keys)
    for (let i = 0; i < Math.round(hz * seconds); i++) game.step(1 / hz, held, i ? new Set() : held)
  }
  const first = () => {
    step(0.5, 'right')
    step(1.55)
  }
  const jump = (time, total = 1) => {
    step(time, 'up', 'right')
    step(total - time)
  }
  return { game, w, step, jump, first, scene: () => headlandScene(w) }
}
test('独立存档与三语标题，主篇不重排。竖起的纸面严格对齐脚底坐标', () => {
  assert.equal(project.rooms[0].id, 'pier')
  assert.equal(gameFile.rooms[0].id, 'tidefold')
  assert.notEqual(gameFile.id, project.id)
  for (const lng of ['zh-CN', 'en', 'ja'])
    assert.equal(gameFile.locales[lng]['title.name'], project.locales[lng]['tide.title'])
  const { game, scene, w } = play()
  assert.ok(scene())
  assert.equal(scene().mode.state, 'pier')
  assert.equal(w.tap({ x: dial.x + dial.unit + 4, y: dial.y + 4 }), true)
  game.step(1, new Set(), new Set())
  const lens = scene().rig.projection()
  assert.deepEqual(lens.pose, views.page)
  for (let x = 58; x < 728; x += 100)
    for (let y = 65; y < 356; y += 33) {
      const p = lens.project(stand({ x, y }, folding(lens.pose.tilt)))
      assert.ok(Math.abs(x - p.x) + Math.abs(y - p.y) < 1e-8)
    }
  game.dispose()
})
for (const hz of [30, 60, 120, 144])
  test('折潮岬在 ' + hz + ' Hz 下踩铃、连续三级跳、拾取一次并打开通往塔下的路', () => {
    const { game, w, first, step, jump, scene } = play(hz)
    const gold = game.gold
    const seen = []
    for (const kind of ['drop:result', 'platform:jump', 'pickup:result', 'tile:change', 'ai:change'])
      game.scope.on(kind, () => {
        seen.push(kind)
      })
    first()
    assert.equal(w.tiles.get('plate', 0, 0), 2)
    assert.equal(w.tiles.get('locks', 0, 2), 9)
    assert.equal(w.has('tide.side'), true)
    assert.ok(w.npcs.some((n) => n.id === 'letter'))
    assert.equal(scene().mode.state, 'page')
    assert.equal(scene().motion.grounded, true)
    jump(0.56)
    assert.equal(scene().motion.support, 'low')
    jump(0.64)
    assert.equal(scene().motion.support, 'middle')
    jump(0.55)
    step(1.7)
    assert.equal(scene().mode.state, 'deep')
    assert.equal(scene().motion, undefined)
    assert.equal(game.gold, gold + 7)
    assert.equal(w.has('tide.side'), false)
    assert.ok(w.has('tide.mail'))
    assert.ok(!w.npcs.some((n) => n.id === 'letter'))
    for (let i = 0; i < 4; i++) assert.equal(w.tiles.get('locks', 0, i), 0)
    assert.equal(game.loot.take('letter', { gold: 7 }), 'missing')
    w.interact('bell')
    step(1.2, 'right')
    assert.ok(w.hero.x > 610)
    assert.equal(game.gold, gold + 7)
    assert.equal(seen.filter((k) => k === 'drop:result').length, 1)
    assert.equal(seen.filter((k) => k === 'platform:jump').length, 3)
    assert.equal(seen.filter((k) => k === 'tile:change').length, 2)
    assert.ok(seen.includes('ai:change'))
    assert.deepEqual(game.events.diagnostics.issues, [])
    game.dispose()
  })
test('镜头转动与腾空中保存，恢复后同样输入得到相同的剧情、相机、重力和纸鸥动画', () => {
  const a = play(),
    b = play()
  a.step(0.62, 'right')
  assert.ok(a.scene().rig.moving)
  const copy = () => {
    const saved = JSON.parse(JSON.stringify(a.game.save()))
    assert.equal(b.game.restore(saved), true)
    assert.deepEqual(b.scene().rig.save(), a.scene().rig.save())
  }
  const compare = () => {
    assert.deepEqual(b.w.hero, a.w.hero)
    assert.deepEqual(b.w.save().components, a.w.save().components)
    assert.equal(a.game.gold, b.game.gold)
    assert.deepEqual(b.game.events.diagnostics.issues, [])
  }
  copy()
  for (const p of [a, b]) {
    p.step(1.43)
    p.step(0.42, 'up', 'right')
  }
  compare()
  assert.ok(!a.scene().motion.grounded)
  copy()
  for (const p of [a, b]) {
    p.step(0.14, 'up', 'right')
    p.step(0.44)
    p.jump(0.64)
    p.jump(0.55)
    p.step(1.7)
  }
  compare()
  assert.ok(b.w.has('tide.mail'))
  a.game.dispose()
  b.game.dispose()
})
test('可中断镜头，收起地图后没有残留的重力或道具行为。灯星调用真实的槽位存档', () => {
  const { game, w, step, scene } = play()
  const disk = new Map()
  game.checkpoints.connect({
    slots: 3,
    read: (i) => disk.get(i) ?? null,
    write: (i, s) => disk.set(i, s),
  })
  w.interact('tide-star')
  assert.ok(topActivity(game.events))
  step(0.05, 'ok')
  assert.equal(disk.size, 1)
  step(0.05, 'back')
  if (topActivity(game.events)) step(0.05, 'back')
  step(0.2, 'next')
  assert.equal(scene().mode.state, 'page')
  step(0.2, 'next')
  assert.equal(scene().mode.state, 'deep')
  step(0.2, 'previous')
  assert.ok(scene().motion)
  const control = scene().motion
  w.travel('pier')
  assert.equal(headlandScene(w), undefined)
  assert.equal(control.scope.disposed, true)
  assert.deepEqual(game.events.diagnostics.issues, [])
  game.dispose()
})

test('取信与起落的粒子可以被插件拦截，重进房间后旧粒子不会再触发事件', () => {
  const { game, w, scene, first, jump } = play()
  const seen = new Set()
  const burst = scene().flecks
  game.scope.on('particle:before', (e) => {
    if (e.data.group !== burst.name) return
    seen.add(e.data.seed.kind)
    if (e.data.seed.kind === 'flurry') e.cancel()
  })
  first()
  jump(0.56)
  jump(0.64)
  jump(0.55, 0.78)
  assert.ok(w.has('tide.mail'))
  assert.ok(seen.has('star') && seen.has('flurry'))
  assert.ok(burst.items.length > 0 && burst.items.every((p) => p.kind === 'star'))
  w.travel('pier')
  assert.ok(burst.scope.disposed)
  assert.equal(burst.items.length, 0)
  assert.deepEqual(game.diagnostics.issues, [])
  game.dispose()
})

test('平台随侧视展开，角色能跳上存档台与塔楼阳台并在切回后恢复碰撞', () => {
  const { game, scene, w, step, first, jump } = play()
  step(0.88, 'left')
  assert.equal(w.nearby.id, 'tide-star')
  step(0.9, 'next')
  step(0.56, 'up')
  step(0.58)
  assert.equal(scene().motion.support, 'star-ledge')
  assert.equal(w.hero.y, w.npcs.find((n) => n.id === 'tide-star').y)
  step(0.9, 'previous')
  w.travel('pier')
  w.travel('tidefold')
  first()
  jump(0.56)
  jump(0.64)
  jump(0.55)
  step(1.7)
  step(1.1, 'right')
  const solid = () => !w.npcs.find((n) => n.id === 'keeper').passable
  assert.equal(solid(), true)
  step(1.06, 'previous')
  assert.equal(solid(), false)
  assert.equal(scene().motion.support, 'balcony')
  assert.equal(w.hero.y, w.npcs.find((n) => n.id === 'keeper').y)
  step(0.96, 'next')
  assert.equal(solid(), true)
  assert.equal(w.bodies.size, 0)
  assert.deepEqual(game.diagnostics.issues, [])
  game.dispose()
})
