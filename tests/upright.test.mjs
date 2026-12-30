import test from 'node:test'
import assert from 'node:assert/strict'
import { Projection } from '../src/engine/index.ts'
import { PixelStage, pixelTexture } from '../src/player/index.ts'
import { uprightDepth } from '../src/player/space/upright.ts'

const at = { x: 318, y: 262, z: 0 },
  rad = Math.PI / 180
const solid = pixelTexture(['X'], { X: 0x42ffff })

test('透视、偏航和翻滚后，竖直平面的深度与直接投影一致', () => {
  for (const yaw of [0, 0.51, 1.2, -2.4])
    for (const roll of [0, -0.44, 0.51])
      for (const perspective of [0, 1 / 740]) {
        const camera = new Projection({ yaw, tilt: 0.832, roll, perspective, zoom: 1.1 })
        const p = camera.project(at)
        const axis = uprightDepth(p, camera.pose)
        for (const z of [-3, 12, 44, 80]) {
          for (const u of [-7, 0, 15]) {
            const q = camera.project({ x: at.x + u * Math.cos(yaw), y: at.y + u * Math.sin(yaw), z })
            const delta = axis.x * (q.x - p.x) + axis.y * (q.y - p.y)
            assert.ok(Math.abs(q.depth * q.scale - p.depth * p.scale - delta) < 0.00001)
          }
        }
      }
  assert.equal(uprightDepth(new Projection().project(at), new Projection().pose), undefined)
})

test('遮挡按脚底到头顶分别结算。后墙不压脸，前墙会挡住角色靠地面的部分', () => {
  const s = new PixelStage(768, 432, 2)
  for (const tilt of [32, 47, 59]) {
    const camera = new Projection({ tilt: tilt * rad, perspective: 0.001, x: at.x, y: at.y })
    const p = camera.project(at)
    const sprite = () => s.sprite(at, solid, 'visitor', { scale: 55, upright: true })
    s.begin(camera)
    s.box({ x: at.x - 55, y: at.y - 30, z: 0 }, { x: 110, y: 20, z: 70 }, 0x453918, 'rear')
    assert.equal(s.pick(p.x, p.y - 24).id, 'rear')
    sprite()
    assert.equal(s.pick(p.x, p.y - 24).id, 'visitor')
    const pos = s.pick(p.x, p.y - 24).world
    assert.ok(pos.z > 0)
    assert.ok(Math.abs(at.y - pos.y) < 1e-3)
    s.begin(camera)
    s.box({ x: at.x - 55, y: at.y + 4, z: 0 }, { x: 110, y: 20, z: 30 }, 0x547223, 'fence')
    sprite()
    assert.equal(s.pick(p.x, p.y - 6).id, 'fence')
    assert.equal(s.pick(p.x, p.y - 42).id, 'visitor')
  }
})
