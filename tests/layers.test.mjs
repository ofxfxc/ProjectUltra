import test from 'node:test'
import assert from 'node:assert/strict'
import { EventBus, EventScope, Game, Encounter } from '../src/engine/index.ts'
import { layers, PaintLayer, drawBattle } from '../src/player/index.ts'
import { drawCast } from '../src/kit/cast.ts'
import { project } from '../src/example/project.ts'

function canvas() {
  const stack = []
  return new Proxy(
    {
      globalAlpha: 1,
      save() {
        stack.push(this.globalAlpha)
      },
      restore() {
        assert.ok(stack.length)
        this.globalAlpha = stack.pop()
      },
      get nesting() {
        return stack.length
      },
      measureText(s) {
        return { width: Array.from(s).length * 11 }
      },
    },
    { get: (target, k) => target[k] ?? (() => {}) },
  )
}
test('自定义表现层按作用域叠加，可替换或扩展，不同游戏的同名组件互不泄漏', () => {
  const c = canvas(),
    bus = new EventBus(),
    scope = new EventScope(bus, 'filter')
  const layer = new PaintLayer('demo'),
    log = []
  layer.wrap(scope, ({ c }, draw) => {
    log.push(c.globalAlpha)
    c.globalAlpha = 0.25
    draw()
  })
  const off = layer.wrap(
    scope,
    ({ c }, draw) => {
      log.push('first')
      c.globalAlpha = 0.8
      draw()
      log.push(c.globalAlpha)
    },
    10,
  )
  const draw = (events) => layer.draw(events, { c }, () => log.push(c.globalAlpha))
  draw(bus)
  off()
  draw(bus)
  draw(new EventBus())
  assert.deepEqual(log, ['first', 0.8, 0.25, 0.8, 1, 0.25, 1])
  layer.wrap(scope, () => log.push('replaced'), 50)
  draw(bus)
  assert.equal(log.at(-1), 'replaced')
  assert.equal(c.nesting, 0)
  scope.dispose()
  assert.ok(!layer.active(bus))
})
test('失败的装饰器只记录一次，恢复画笔状态，底层出错不会被重复执行或错误归责', () => {
  const c = canvas(),
    bus = new EventBus(),
    scope = new EventScope(bus, 'plugin/errors')
  const layer = new PaintLayer('door')
  let n = 0
  layer.wrap(scope, ({ c }) => {
    c.globalAlpha = 0
    throw Error('bad')
  })
  layer.wrap(scope, (_, draw) => {
    draw()
    throw Error('after')
  })
  for (let i = 0; i < 2; i++)
    layer.draw(bus, { c }, () => {
      n += c.globalAlpha
    })
  assert.equal(n, 2)
  assert.equal(c.nesting, 0)
  assert.deepEqual(
    bus.diagnostics.issues.map((e) => e.owner),
    ['plugin/errors', 'plugin/errors'],
  )
  assert.equal(layer.active(bus), false)
  layer.wrap(scope, (_, draw) => draw())
  assert.throws(
    () =>
      layer.draw(bus, { c }, () => {
        throw Error('core')
      }),
    /core/,
  )
  assert.equal(layer.active(bus), true)
  assert.equal(c.nesting, 0)
})
test('战斗、队员、敌人和按钮的装饰器获得真实实例，重复绘制不推进战局', () => {
  const b = new Encounter({ enemies: [{ name: 'F', hp: 20, acts: [] }], waves: [() => ({})] }, [
    { name: 'A', attack: 7, hp: 10, skills: [] },
  ])
  const log = [],
    c = canvas()
  const skin = {
    drawEnemy() {
      log.push('default')
    },
    background() {},
    drawParty() {},
    colors: ['#fff'],
  }
  for (const key of ['battle', 'party', 'button', 'enemy']) {
    layers[key].wrap(b.scope, (v, next) => {
      log.push(v.button?.opt.key ?? key)
      if (key !== 'enemy') next()
    })
  }
  b.events.diagnostics.trace(10)
  const draw = () => drawBattle(c, b, 0.18, skin)
  draw()
  assert.deepEqual(log, [
    'battle',
    'party',
    'enemy',
    'attack',
    'act',
    'magic',
    'item',
    'spare',
    'defend',
  ])
  draw()
  assert.equal(b.elapsed, 0)
  assert.equal(c.nesting, 0)
  assert.deepEqual(b.events.diagnostics.history(), [])
  assert.deepEqual(b.events.diagnostics.issues, [])
  b.dispose()
  assert.equal(layers.enemy.active(b.events), false)
})
test('真实地图使用混合排序的角色层，NPC 装饰器在房间生命周期结束后销毁', () => {
  const game = new Game(project),
    w = game.world,
    c = canvas(),
    ids = []
  layers.npc.wrap(w.scene, ({ npc }) => ids.push(npc.id))
  layers.walker.wrap(w.scene, ({ index }) => ids.push(index))
  drawCast(c, game, 0)
  assert.ok(ids.includes(0))
  assert.ok(ids.includes(w.npcs.find((n) => !n.zone).id))
  w.scene.dispose()
  assert.equal(layers.npc.active(game.events), false)
  game.dispose()
})
