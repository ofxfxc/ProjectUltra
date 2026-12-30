import test from 'node:test'
import assert from 'node:assert/strict'
import { EventBus, EventScope, Game, Encounter } from '../src/engine/index.ts'
import {
  layers,
  styles,
  paintTension,
  PaintLayer,
  wrapProjectile,
  drawBattle,
  paintInventoryCard,
  DialogueBox,
} from '../src/player/index.ts'
import { brushes } from '../src/player/arena/brushes.ts'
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

test('TP 样式与画笔独立撤下，支出前沿快于尾迹，消费提示不修改实际预算', () => {
  const hero = {
    name: 'A',
    attack: 5,
    hp: 10,
    skills: [{ name: 'cool', cost: 20, effect: { damage: 1 } }],
  }
  const b = new Encounter({ tp: 43, enemies: [{ name: 'F', hp: 15, acts: [] }], waves: [() => ({})] }, [
    hero,
    hero,
  ])
  const c = canvas(),
    skin = {
      gauge: { width: 22 },
      colors: ['#fff', '#faa'],
      drawParty() {},
      drawEnemy() {},
      background() {},
    }
  const draw = (t) => drawBattle(c, b, t, skin)
  const temp = b.scope.fork()
  styles.gauge.patch(temp, (s, { readout }) => ({
    ...s,
    enter: 0,
    title: readout.cost ? '!' : 'TP',
    width: 30,
  }))
  const seen = [],
    fills = []
  c.fillRect = function (x, y, w, h) {
    if (this.fillStyle === '#ff8b18') fills.push({ x, y, w, h })
  }
  layers.gauge.wrap(b.scope, (v) => {
    seen.push(v)
    paintTension(v)
  })
  draw(0)
  b.choose(2)
  draw(0.1)
  assert.equal(seen.at(-1).style.title, '!')
  assert.equal(seen.at(-1).amount, 43)
  assert.equal(seen.at(-1).readout.cost, 20)
  assert.equal(seen.at(-1).opening, 1)
  assert.deepEqual(fills[0], { x: 42, y: 142, w: 22, h: 82 })
  b.choose(0)
  b.choose(0)
  draw(0.2)
  draw(0.28)
  const last = seen.at(-1)
  assert.ok(last.amount === 23 && last.amount < last.front && last.front < last.trail)
  assert.equal(last.readout.total, 43)
  temp.dispose()
  draw(0.8)
  assert.deepEqual(seen.at(-1).style, { width: 22 })
  assert.equal(seen.at(-1).trail, 23)
  assert.equal(c.nesting, 0)
  assert.equal(b.combat.availableTP, 23)
  assert.equal(b.events.diagnostics.issues.length, 0)
})

test('原画层在不同实例间隔离。只换敌人和队员卡，队伍与外层绘制仍生效', () => {
  const hero = { name: 'Amy', attack: 7, hp: 10, skills: [] }
  const setup = { enemies: [{ name: 'F', hp: 52, acts: [] }], waves: [() => ({})] }
  const b = new Encounter(setup, [hero])
  const other = new Encounter(setup, [hero])
  const c = canvas(),
    custom = [],
    base = []
  const skin = {
    background() {},
    colors: ['#fff'],
    drawParty() {
      base.push('party')
    },
    drawEnemy() {
      base.push('enemy')
    },
  }
  const scope = b.scope.fork()
  layers.enemy.wrap(scope, (_, next) => {
    custom.push('before')
    next()
    custom.push('after')
  })
  layers.sprite.wrap(scope, (v, next) => {
    assert.equal(v.battle, b)
    assert.equal(v.index, 0)
    custom.push(v.place)
    if (v.place === 'party') next()
    if (v.place === 'enemy') assert.deepEqual([v.x, v.y, v.pose.state], [0, 0, 'idle'])
  })
  drawBattle(c, b, 1, skin)
  assert.deepEqual(custom, ['party', 'before', 'enemy', 'after', 'card'])
  assert.deepEqual(base, ['party'])
  scope.dispose()
  drawBattle(c, b, 1, skin)
  drawBattle(c, other, 1, skin)
  assert.equal(base.filter((v) => v === 'enemy').length, 2)
  assert.equal(base.filter((v) => v === 'party').length, 5)
  assert.equal(c.nesting, 0)
  assert.deepEqual(b.events.diagnostics.issues, [])
})

test('对话肖像和背包使用同一原画接口。翻页不产生新的逻辑事件，换房后恢复原主题', () => {
  const g = new Game(project),
    c = canvas(),
    draws = []
  const box = new DialogueBox(),
    portrait = () => draws.push('original')
  const d = { speaker: 'A', portrait: 'guide', text: 'yes', selected: 0, choices: [] }
  const skin = {
    colors: ['#fff'],
    drawParty() {
      draws.push('member')
    },
  }
  const card = { game: g, index: 0, focused: false, style: { x: 0, y: 0, w: 242, h: 72, name: '甲' } }
  const draw = () => {
    box.layout(c, d, portrait, {}, g)
    box.draw(c, d, 2, portrait)
    paintInventoryCard(c, card, skin, 2)
  }
  layers.sprite.wrap(g.world.scene, (v) => {
    assert.equal(v.game, g)
    if (v.place === 'portrait') assert.equal(v.key, 'guide')
    draws.push(v.place)
  })
  draw()
  g.world.travel('cape')
  draw()
  assert.deepEqual(draws, ['portrait', 'bag', 'original', 'member'])
  assert.equal(c.nesting, 0)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('定向弹体画笔按总线、类别和优先级隔离，装饰、报错、注销不污染默认绘制', () => {
  const bus = new EventBus(),
    other = new EventBus(),
    root = new EventScope(bus, 'rig'),
    short = root.fork()
  const trace = []
  const draw = () => {
    const original = () => trace.push('base')
    const layer = brushes(bus)?.get('pin')
    if (layer) layer.draw(bus, { c: canvas() }, original)
    else original()
  }
  assert.throws(() => wrapProjectile(root, '', () => {}), TypeError)
  const remove = wrapProjectile(root, 'pin', (_, next) => {
    trace.push('in')
    next()
  })
  wrapProjectile(
    short,
    'pin',
    (_, next) => {
      trace.push('out')
      next()
    },
    3,
  )
  wrapProjectile(short, 'bar', () => assert.fail())
  assert.equal(brushes(other), undefined)
  draw()
  short.dispose()
  assert.equal(brushes(bus).size, 1)
  draw()
  const clear = wrapProjectile(
    root,
    'pin',
    () => {
      throw Error('broken')
    },
    9,
  )
  draw()
  draw()
  assert.equal(bus.diagnostics.issues.length, 1)
  clear()
  remove()
  remove()
  assert.equal(brushes(bus), undefined)
  draw()
  assert.deepEqual(trace, ['out', 'in', 'base', 'in', 'base', 'in', 'base', 'in', 'base', 'base'])
  root.dispose()
  wrapProjectile(root, 'pin', () => {})
  assert.equal(brushes(bus), undefined)
})
