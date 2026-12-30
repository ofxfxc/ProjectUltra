import test from 'node:test'
import assert from 'node:assert/strict'
import { Projection } from '../src/engine/index.ts'
import { PixelStage, PixelFrames, pixelTexture } from '../src/player/index.ts'
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' vs ' + b)
const pose = { x: 40, y: 23, cx: 40, cy: 23 }
const across = (d) => [
  { x: 10, y: 10, z: 20 * d },
  { x: 70, y: 10, z: -20 * d },
  { x: 70, y: 36, z: -20 * d },
  { x: 10, y: 36, z: 20 * d },
]
test('斜面交叉时以像素区分前后，透视深度与反算的世界点完全一致，绘制顺序无关', () => {
  for (const k of [0, 1 / 130])
    for (const order of [
      [1, -1],
      [-1, 1],
    ]) {
      const stage = new PixelStage(80, 46, 1)
      stage.begin(new Projection({ ...pose, perspective: k }))
      for (const d of order) stage.face(across(d), d === 1 ? 0xff8811 : 0x88ff11, 'f' + d)
      for (let x = 20; x < 59; x++) {
        const hit = stage.pick(x, 20)
        const { world, screen, depth } = hit
        assert.equal(hit.id, x < 40 ? 'f1' : 'f-1')
        near(world.z, (Math.abs(world.x - 40) * 2) / 3)
        near(world.z, depth)
        const v = stage.camera.project(world)
        near(v.x, screen.x)
        near(v.y, screen.y)
      }
      assert.equal(stage.pick(0, 0), undefined)
    }
})
test('像素角色外沿和孔洞可穿透到背景，墙体会挡住角色，翻转与缩放仍可点中同一像素', () => {
  const stage = new PixelStage(80, 46, 2)
  const torch = pixelTexture(['.#.', '..#', '###'], { '#': 0x000000 })
  const wall = () =>
    stage.box(
      { x: 38, y: 16, z: 10 },
      { x: 4, y: 8, z: 10 },
      { top: 0x002211, front: 0x221100 },
      'grate',
    )
  const draw = (flip = false) => stage.sprite({ x: 40, y: 28, z: 5 }, torch, 'torch', { scale: 4, flip })
  stage.begin(new Projection(pose))
  stage.face(
    [
      { x: 10, y: 10 },
      { x: 70, y: 10 },
      { x: 70, y: 36 },
      { x: 10, y: 36 },
    ],
    0xaabbcc,
    'floor',
  )
  draw()
  assert.equal(stage.pick(35, 17).id, 'floor')
  assert.equal(stage.pick(39, 17).id, 'torch')
  assert.equal(stage.pick(40, 22).id, 'floor')
  assert.equal(stage.pick(43, 22).id, 'torch')
  assert.equal(stage.pick(37, 22).id, 'floor')
  wall()
  draw(true)
  assert.equal(stage.pick(37, 22).id, 'torch')
  assert.equal(stage.pick(39, 17).id, 'grate')
  near(stage.pick(39, 17).depth, 20)
  assert.equal(stage.pick(40, 24).id, 'torch')
  const original = stage.pixels
  stage.begin(new Projection(pose), 0x102030)
  assert.equal(stage.pick(39, 17), undefined)
  assert.equal(stage.pixels, original)
  assert.deepEqual(Array.from(new Uint8Array(original.buffer).slice(0, 4)), [16, 32, 48, 255])
})
test('无标识面仍可遮挡后方的可交互物体，像素边界外不可拾取，坏缓冲与空图案被拒绝', () => {
  const stage = new PixelStage(80, 46, 2)
  stage.begin(new Projection(pose))
  stage.box({ x: 4, y: 4, z: 3 }, { x: 35, y: 8, z: 3 }, 0x001122, 'door')
  stage.box({ x: 6, y: 6, z: 10 }, { x: 30, y: 8, z: 3 }, 0x001122)
  assert.ok(stage.pick(12, 8))
  assert.equal(stage.pick(12, 8).id, undefined)
  assert.equal(stage.pick(12, 4).id, 'door')
  assert.ok(!stage.pick(-1, 8) && !stage.pick(80, 8) && !stage.pick(12, 46))
  assert.throws(() => new PixelStage(1000, 1000, 3))
  assert.throws(() => new PixelStage(16384, 16384, 1))
  assert.throws(() => pixelTexture([], {}))
  assert.throws(() =>
    stage.sprite({ x: 12, y: 4 }, { width: 20, height: 1, pixels: new Uint32Array(5) }),
  )
})
test('两三角形共用斜边不会开缝。近裁剪面与投影边缘的遍历受像素视口限制', () => {
  const stage = new PixelStage(80, 46, 1)
  const a = { x: 0, y: 0 },
    b = { x: 80, y: 0 },
    c = { x: 80, y: 46 },
    d = { x: 0, y: 46 }
  stage.begin(new Projection(pose))
  stage.face([a, b, c], 0x000000, 'one')
  stage.face([c, d, a], 0x000000, 'two')
  assert.ok(stage.pixels.every((p) => p !== 0))
  stage.begin(new Projection({ ...pose, perspective: 0.01 }))
  stage.face(
    [
      { ...a, y: 24, z: 70 },
      { ...b, y: 24, z: 70 },
      { ...c, z: 122 },
      { ...d, z: 122 },
    ],
    123,
    'near',
  )
  assert.ok(stage.pixels.some((p) => p !== 0))
  assert.ok(stage.pixels.some((p) => p === 0))
})

test('世界点击读取上次实际绘制的 ID。开启对话后不会同时跳过第一句，菜单以外可消费非对话点击', async () => {
  const { World } = await import('../src/engine/index.ts')
  const { StoryUI } = await import('../src/player/story.ts')
  const w = new World([
    {
      id: 'pier',
      spawn: { x: 35, y: 55 },
      npcs: [{ id: 'bell', name: '铃', x: 28, y: 48, lines: [{ text: '一' }, { text: '二' }] }],
    },
  ])
  const ui = new StoryUI({}, {}),
    game = { world: w }
  const stage = new PixelStage()
  stage.begin(new Projection({ yaw: 0.21, tilt: 0.62, perspective: 1 / 640 }))
  stage.box({ x: 282, y: 175, z: 0 }, { x: 120, y: 96, z: 60 }, 0xeedd11, 'bell')
  const seen = []
  w.scene.on('world:tap', (e) => {
    const { point } = e.data
    seen.push(point)
    const hit = stage.pick(point.x, point.y)
    if (hit?.id) w.interact(hit.id)
    if (point.x < 40) e.cancel()
  })
  assert.equal(ui.touch(game, { x: 4, y: 6 }), true)
  assert.equal(ui.touch(game, { x: 730, y: 100 }), false)
  assert.equal(ui.touch(game, { x: 370, y: 205 }), true)
  assert.equal(w.dialogue.text, '一')
  assert.equal(w.tap({ x: 370, y: 205 }), false)
  assert.equal(seen.length, 3)
})

test('预绘制静态场景保留深度和拾取 ID，不污染下一帧', () => {
  const base = new PixelStage(80, 46, 1),
    live = new PixelStage(80, 46, 1)
  base.begin(new Projection(pose))
  base.box({ x: 3, y: 3, z: 0 }, { x: 50, y: 34, z: 10 }, 0x438ac6, 'wall')
  live.beginFrom(base)
  live.box({ x: 3, y: 3, z: -10 }, { x: 20, y: 16, z: 5 }, 0x234b6c, 'behind')
  assert.deepEqual(live.pixels, base.pixels)
  assert.equal(live.pick(8, 8).id, 'wall')
  live.box({ x: 3, y: 3, z: 11 }, { x: 20, y: 16, z: 5 }, 0x234b6c, 'front')
  assert.equal(live.pick(8, 8).id, 'front')
  assert.equal(base.pick(8, 8).id, 'wall')
  live.beginFrom(base)
  base.begin(new Projection({ tilt: 0.5 }))
  assert.equal(live.pick(8, 8).id, 'wall')
  assert.equal(live.camera.pose.tilt, 0)
  assert.throws(() => live.beginFrom(live))
  assert.throws(() => live.beginFrom(new PixelStage()))
})
test('实体盒的背面剔除与手绘六面在正交、透视和近裁剪下逐像素一致', () => {
  for (const yaw of [0, 0.55, 1.47, 3.11, 5.8])
    for (const tilt of [0, 1.2, -2.4])
      for (const perspective of [0, 0.008, 0.054]) {
        const lens = new Projection({ ...pose, yaw, tilt, perspective, roll: 0.07 })
        const a = new PixelStage(80, 46, 1),
          b = new PixelStage(80, 46, 1)
        a.begin(lens)
        b.begin(lens)
        a.box(
          { x: 19, y: 7, z: -8 },
          { x: 37, y: 29, z: 20 },
          { top: 1, bottom: 2, front: 3, back: 4, left: 5, right: 6 },
          'sample',
        )
        const p = Array.from({ length: 8 }, (_, i) => ({
          x: i & 1 ? 56 : 19,
          y: i & 2 ? 36 : 7,
          z: i & 4 ? 12 : -8,
        }))
        for (const [color, indices] of [
          [2, [0, 1, 3, 2]],
          [4, [0, 1, 5, 4]],
          [3, [2, 3, 7, 6]],
          [5, [0, 2, 6, 4]],
          [6, [1, 3, 7, 5]],
          [1, [4, 5, 7, 6]],
        ])
          b.face(
            indices.map((i) => p[i]),
            color,
            'sample',
          )
        assert.ok(
          a.pixels.every((v, i) => v === b.pixels[i]),
          JSON.stringify({ yaw, tilt, perspective }),
        )
      }
})

test('动态装饰绕过缓存，旧帧按访问顺序淘汰，重入或读图失败不影响后续帧', (t) => {
  const prior = globalThis.document
  let made = 0,
    draws = 0
  globalThis.document = {
    createElement() {
      made++
      const canvas = { width: 300, height: 180 }
      const c = {
        canvas,
        reset() {},
        getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      }
      canvas.getContext = () => c
      return canvas
    },
  }
  t.after(() => {
    if (prior) globalThis.document = prior
    else delete globalThis.document
  })
  const frames = new PixelFrames(7, 6, 2)
  const paint = () => {
    draws++
  }
  const first = frames.draw('fly', paint)
  const second = frames.draw('fall', paint)
  assert.equal(first.pixels.length, 42)
  assert.equal(first, frames.draw('fly', paint))
  frames.draw('bow', paint)
  assert.equal(draws, 3)
  assert.equal(first, frames.draw('fly', paint))
  assert.notEqual(second, frames.draw('fall', paint))
  assert.notEqual(frames.draw(undefined, paint), frames.draw(undefined, paint))
  assert.equal(made, 1)
  assert.equal(frames.size, 2)
  assert.throws(() => frames.draw('bad', () => frames.draw('nest', paint)))
  assert.equal(frames.size, 2)
  frames.draw('bad', paint)
  assert.equal(made, 2)
  assert.equal(frames.invalidate('bad'), true)
  frames.clear()
  assert.equal(frames.size, 0)
  assert.throws(() => new PixelFrames(2, 0))
  assert.throws(() => new PixelFrames(5, 8, -1))
})

test('连续提交三角形、四边形与跨越近面的面片，与强制裁切的像素和拾取深度逐点一致', () => {
  const clipped = new PixelStage(80, 46, 2),
    fast = new PixelStage(80, 46, 2)
  class Clip extends Projection {
    projectInto() {
      return false
    }
  }
  for (const k of [0, 1 / 200, 1 / 15]) {
    const view = { ...pose, perspective: k, roll: 0.43, tilt: 0.05 }
    fast.begin(new Projection(view))
    clipped.begin(new Clip(view))
    for (const stage of [fast, clipped]) {
      for (let i = 0; i < 32; i++)
        stage.face(across(i / 9 - 0.8).slice(0, 3 + (i % 2)), 0x27184d + 43 * i, 'face-' + i)
    }
    assert.deepEqual(fast.pixels, clipped.pixels)
    for (let i = 0; i < 46; i += 2)
      for (let j = 0; j < 80; j += 2) assert.deepEqual(fast.pick(j, i), clipped.pick(j, i))
  }
})

test('扫描线穿过凸面顶点或平边时，左右边界的半像素仍只由一面覆盖，顶点顺序无关', () => {
  const sheet = (x1, y1, x2, y2) => [
    { x: x1, y: y1 },
    { x: x1, y: y2 },
    { x: x2, y: y2 },
    { x: x2, y: y1 },
  ]
  for (const reverse of [false, true]) {
    const stage = new PixelStage(8, 8, 1)
    stage.begin(new Projection())
    const paint = (points, id) => stage.face(reverse ? points.reverse() : points, 0x441155, id)
    paint(sheet(-12, -4, 0.5, 20), 'out-left')
    paint(sheet(7.51, -4, 12, 20), 'out-right')
    assert.ok(stage.pixels.every((n) => n === 0))
    paint(sheet(-12, 0.5, 0.51, 7.5), 'left')
    paint(sheet(7.5, 0.5, 12, 7.5), 'right')
    paint(
      [
        { x: 3.5, y: 0.5 },
        { x: 5.5, y: 2.5 },
        { x: 6.5, y: 3.5 },
        { x: 4.5, y: 5.5 },
        { x: 2.5, y: 5.5 },
        { x: 0.5, y: 3.5 },
      ],
      'gem',
    )
    const rows = Array.from({ length: 8 }, (_, y) =>
      Array.from({ length: 8 }, (_, x) => stage.pick(x, y)?.id?.[0] ?? '.').join(''),
    )
    assert.deepEqual(rows, [
      'l......r',
      'l.gg...r',
      'lgggg..r',
      'gggggg.r',
      'lgggg..r',
      'l......r',
      'l......r',
      '........',
    ])
  }
})

test('可见范围只保留深度测试后的像素，预绘制副本、画布倍率和清屏与拾取一致', () => {
  for (const pixel of [1, 2, 4]) {
    const base = new PixelStage(80, 48, pixel),
      stage = new PixelStage(80, 48, pixel)
    const cover = (x, width, z) => [
      { x, y: 8, z },
      { x: x + width, y: 8, z },
      { x: x + width, y: 40, z },
      { x, y: 40, z },
    ]
    base.begin(new Projection(pose))
    base.face(cover(8, 60, 0), 0x667799, 'lamp')
    assert.deepEqual(base.visibleBounds('lamp'), { x: 8, y: 8, w: 60, h: 32 })
    stage.beginFrom(base)
    stage.face(cover(0, 40, 5), 0xffff77, 'screen')
    assert.deepEqual(stage.visibleBounds('lamp'), { x: 40, y: 8, w: 28, h: 32 })
    assert.equal(stage.pick(40, 20).id, 'lamp')
    assert.equal(stage.pick(39, 20).id, 'screen')
    stage.face(cover(40, 40, 5), 0xffff77, 'screen')
    assert.equal(stage.visibleBounds('lamp'), undefined)
    assert.deepEqual(stage.visibleBounds('screen'), { x: 0, y: 8, w: 80, h: 32 })
    assert.equal(base.visibleBounds('lamp').w, 60)
    assert.equal(base.visibleBounds('screen'), undefined)
    stage.begin(new Projection(pose))
    assert.equal(stage.visibleBounds('screen'), undefined)
  }
})
