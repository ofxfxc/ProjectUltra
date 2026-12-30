import test from 'node:test'
import assert from 'node:assert/strict'
import { Projection } from '../src/engine/index.ts'
import { PixelStage, pixelTexture } from '../src/player/index.ts'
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
