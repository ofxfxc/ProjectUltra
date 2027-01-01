import test from 'node:test'
import assert from 'node:assert/strict'
import { backdrop } from '../src/kit/field/backdrop.ts'
import { Scenery } from '../src/kit/field/scenery.ts'
import { Projection } from '../src/engine/index.ts'
import { PixelStage } from '../src/player/index.ts'
const card = (name, offset = 0) => ({
  id: name,
  item: { alpha: 0.5, stamp: name },
  bounds: { x: 0, y: 0, w: 8, h: 8 },
  face: { at: { x: offset, y: 0, z: 1 }, across: { x: 4, y: 0, z: 0 }, down: { x: 0, y: 4, z: 1 } },
})
const stamp = (i) => i.stamp

test('有一个不透明度、命中标识、图案帧、顺序或变换不同就不能沿用舞台。首面为动态时整组仍按顺序绘制', () => {
  const a = card('a'),
    b = card('b', 2)
  const key = (pair) => backdrop(3, pair, stamp).key
  const v = key([a, b])
  assert.equal(backdrop(3, [a, b], stamp).prefix, 2)
  assert.equal(v, key(structuredClone([a, b])))
  assert.notEqual(v, key([b, a]))
  assert.notEqual(v, key([a, card('b', 3)]))
  assert.notEqual(v, key([a, { ...b, id: 'z' }]))
  assert.notEqual(v, key([a, { ...b, item: { ...b.item, alpha: 1 } }]))
  assert.notEqual(v, key([a, { ...b, item: { ...b.item, stamp: 'q' } }]))
  assert.notEqual(v, key([a, { ...b, bounds: { ...b.bounds, x: 4 } }]))
  assert.notEqual(v, backdrop('3', [a, b], stamp).key)
  assert.equal(backdrop(NaN, [a, b], stamp).key, undefined)
  assert.equal(backdrop(undefined, [a, b], stamp).prefix, 0)
  assert.equal(backdrop(3, [a, b]).prefix, 0)
  const plan = backdrop(3, [a, b], (i) => (i === a.item ? undefined : i.stamp))
  assert.deepEqual(plan.versions, [undefined, 'b'])
  assert.equal(plan.prefix, 0)
  assert.equal(plan.key, key([]))
})

test('布景与地板缓存一起恢复深度和命中。撤掉布景后清除旧命中', () => {
  const cache = new Scenery()
  const screen = new PixelStage(8, 8, 1)
  const eye = new Projection({ x: 4, y: 4, cx: 4, cy: 4 })
  const image = { width: 8, height: 8, pixels: new Uint32Array(64).fill(0xffffffff) }
  let draws = 0
  const draw = (panels) => {
    const floor = cache.sample('deck', () => image)
    const plan = backdrop('stage', panels, stamp)
    const paint = (rows) => {
      for (const panel of rows) screen.surface(panel.face, image, panel.id)
    }
    const held = cache.project(
      screen,
      eye,
      undefined,
      floor,
      plan.key,
      () => {
        draws++
      },
      () => paint(panels.slice(0, plan.prefix)),
    )
    paint(panels.slice(held ? plan.prefix : 0))
  }
  const p = card('lantern')
  draw([p])
  draw([p])
  const expected = screen.pick(1, 1)
  assert.equal(expected.id, 'lantern')
  screen.begin(eye)
  draw([p])
  assert.equal(draws, 2)
  assert.deepEqual(screen.pick(1, 1), expected)
  draw([])
  assert.equal(screen.pick(1, 1).id, 'field/floor')
  assert.equal(draws, 3)
})

test('首个动态面截断缓存。后面的物件保留单独的版本，不能越过它', () => {
  const bridge = card('bridge'),
    actor = card('talking'),
    mist = card('mist')
  actor.item.stamp = undefined
  const visited = []
  const plan = backdrop(2, [bridge, actor, mist], (item) => {
    visited.push(item.stamp)
    return stamp(item)
  })
  assert.deepEqual(visited, ['bridge', undefined, 'mist'])
  assert.deepEqual(visited, plan.versions)
  assert.equal(plan.prefix, 1)
  assert.equal(plan.key, backdrop(2, [bridge], stamp).key)
  assert.equal(plan.key, backdrop(2, [bridge, actor, card('late')], stamp).key)
  assert.notEqual(plan.key, backdrop(2, [bridge, mist, actor], stamp).key)
  assert.equal(backdrop(2, [bridge, actor], (item) => item.stamp ?? NaN).prefix, 1)
})

test('静止时只留底一次。转镜、动态面和半透明前景严格保留逐像素的遮挡与拾取', () => {
  const cache = new Scenery()
  const screen = new PixelStage(8, 8, 1),
    direct = new PixelStage(8, 8, 1)
  const tex = (rgba) => ({ width: 8, height: 8, pixels: new Uint32Array(64).fill(rgba) })
  const floor = tex(0xff263333)
  const rail = card('rail'),
    npc = card('npc', 1),
    mist = card('mist', 2)
  npc.item.stamp = undefined
  const seen = []
  function frame(n, panels, zoom = 1, version = 'deck') {
    const eye = new Projection({ x: 4, y: 4, cx: 4, cy: 4, zoom })
    const image = {
      rail: tex(0xff0000ff),
      npc: tex(n % 2 ? 0xff00ff00 : 0x8000ffff),
      mist: tex(0xffff0000),
    }
    const draw = (target, rows) => {
      for (const row of rows) {
        if (target === screen) seen.push(row.id)
        target.surface(row.face, image[row.id], row.id, { opacity: row.item.alpha })
      }
    }
    const plan = backdrop('v', panels, stamp)
    const held = cache.project(
      screen,
      eye,
      undefined,
      cache.sample(version, () => floor),
      plan.key,
      () => {},
      () => draw(screen, panels.slice(0, plan.prefix)),
    )
    draw(screen, panels.slice(held ? plan.prefix : 0))
    const verify = new Scenery()
    verify.project(direct, eye, undefined, floor, undefined, () => {})
    draw(direct, panels)
    assert.deepEqual(screen.pixels, direct.pixels)
    for (let i = 0; i < 64; i++) assert.deepEqual(screen.pick(i % 8, i >> 3), direct.pick(i % 8, i >> 3))
    return held
  }
  const group = [rail, npc, mist]
  assert.equal(frame(0, group), false)
  assert.equal(frame(1, group), true)
  for (let i = 2; i < 9; i++) assert.equal(frame(i, group), true)
  assert.deepEqual(seen.slice(0, 8), ['rail', 'npc', 'mist', 'rail', 'npc', 'mist', 'npc', 'mist'])
  assert.equal(seen.filter((x) => x === 'rail').length, 2)
  assert.equal(seen.filter((x) => x === 'npc').length, 9)
  assert.equal(seen.filter((x) => x === 'mist').length, 9)
  frame(9, [mist, npc, rail])
  frame(10, [mist, npc, rail])
  assert.equal(frame(11, group, 1.2), false)
  frame(12, [rail, mist])
  frame(13, [rail, mist])
  frame(14, [])
  frame(15, group, 1, 'another-map')
})

test('布景绘制失败不会写入半成品或复用上一次的命中', () => {
  const cache = new Scenery()
  const stage = new PixelStage(4, 4, 1)
  const camera = new Projection({ x: 2, y: 2, cx: 2, cy: 2 })
  const floor = cache.sample('plain', () => ({
    width: 4,
    height: 4,
    pixels: new Uint32Array(16).fill(0xff000000),
  }))
  let calls = 0
  const doFrame = (f) => cache.project(stage, camera, undefined, floor, 'base', () => {}, f)
  assert.equal(
    doFrame(() => assert.fail('moving')),
    false,
  )
  assert.throws(
    () =>
      doFrame(() => {
        stage.box({ x: 1, y: 1, z: 0 }, { x: 2, y: 2, z: 1 }, 0x22ffee, 'partial')
        throw Error('drawing')
      }),
    /drawing/,
  )
  assert.equal(
    doFrame(() => calls++),
    true,
  )
  assert.equal(
    doFrame(() => calls++),
    true,
  )
  assert.equal(calls, 1)
  assert.equal(stage.pick(1, 1).id, 'field/floor')
})
