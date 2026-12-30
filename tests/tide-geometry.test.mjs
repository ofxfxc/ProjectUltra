/** @file 检查章节实际使用的模型、转镜头遮挡和局部姿势。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Projection } from '../src/engine/index.ts'
import { PixelStage, PixelModel } from '../src/player/index.ts'
import { Harbor } from '../src/example/tide/landscape.ts'
import { jetty } from '../src/example/tide/jetty.ts'
import { lighthouse, hands } from '../src/example/tide/lighthouse.ts'
import { clock, views } from '../src/example/tide/layout.ts'

test('转场前后与中段的栈桥和塔楼模型，逐像素等同直接造型，遮挡和拾取也保持一致', () => {
  const stage = new PixelStage(),
    direct = new PixelStage()
  const pier = new PixelModel(jetty)
  for (const lit of [false, true]) {
    const lamp = new PixelModel((s) => lighthouse(s, lit))
    for (const t of [0, 0.14, 0.5, 0.87, 1]) {
      const lens = new Projection(
        Object.fromEntries(Object.entries(views.page).map(([k, v]) => [k, v + (views.deep[k] - v) * t])),
      )
      stage.begin(lens)
      direct.begin(lens)
      pier.draw(stage)
      lamp.draw(stage)
      jetty(direct)
      lighthouse(direct, lit)
      assert.deepEqual(stage.pixels, direct.pixels)
      for (let x = 0; x < 768; x += 41)
        for (let y = 0; y < 432; y += 31) assert.deepEqual(stage.pick(x, y), direct.pick(x, y))
    }
  }
})
test('钟针相交时长针在前，侧视和透视下不会与同深度的短针交替闪烁', () => {
  const angle = 30 / 11,
    stage = new PixelStage()
  for (const pose of Object.values(views)) {
    const lens = new Projection({ ...pose, ...clock, y: clock.y + 62, z: 93, zoom: 4 })
    stage.begin(lens)
    hands(stage, angle, true, 1.25)
    for (let r = 5; r < 13; r++) {
      const p = lens.project({
        x: clock.x + Math.sin(angle) * r,
        y: clock.y + 62.5,
        z: 93 + Math.cos(angle) * r,
      })
      const hit = stage.pick(p.x, p.y)
      assert.equal(hit.id, 'tower')
      assert.ok(Math.abs(hit.world.y - clock.y - 62.5) < 1e-8)
    }
  }
})

test('转动时直接绘制的每个像素、遮挡和命中与静态层一致，中断回原位不保留动态物体', () => {
  const live = new Harbor()
  const reference = new Harbor()
  for (const [key, moving, changed] of [
    ['pier', false, false],
    ['deep', true, true],
    ['page', true, false],
    ['pier', false, false],
    ['pier', true, true],
    ['pier', false, true],
    ['page', true, true],
    ['page', false, true],
    ['page', false, true],
  ]) {
    const camera = new Projection(views[key])
    const state = { lit: changed, rung: moving && changed, open: changed }
    const fold = live.prepare(camera, { ...state, moving })
    assert.equal(fold, reference.prepare(camera, state))
    assert.deepEqual(live.stage.pixels, reference.stage.pixels)
    assert.deepEqual(live.stage.buffer.depths, reference.stage.buffer.depths)
    assert.deepEqual(live.stage.buffer.tags, reference.stage.buffer.tags)
    for (let y = 11; y < 432; y += 49)
      for (let x = 7; x < 768; x += 37)
        assert.deepEqual(live.stage.pick(x, y), reference.stage.pick(x, y))
    live.stage.box({ x: 210, y: 331, z: 92 }, { x: 70, y: 180, z: 50 }, 0x12abcd, 'only-now')
  }
})
