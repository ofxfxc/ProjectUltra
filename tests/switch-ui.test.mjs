import assert from 'node:assert/strict'
import test from 'node:test'
import { World, WorldCamera, CameraRig, CameraDirector } from '../src/engine/index.ts'
import { styles, layers, viewSwitch, switchHit, drawViewSwitch } from '../src/player/index.ts'
function mount() {
  const world = new World([{ id: 'room', spawn: { x: 300, y: 220 } }])
  const game = { world, events: world.events }
  const d = new CameraDirector(new CameraRig(world.scene), [
    { id: 'plain', pose: {} },
    { id: 'angle', pose: { tilt: 1 } },
    { id: 'closed', when: (v) => v.has('focus'), pose: { x: 66 }, lock: true },
  ])
  d.update(world, true)
  return { game, world, view: new WorldCamera(world, d) }
}
test('镜头插件移位同时改变键区和绘制，房间失焦后旧按钮不可用', () => {
  const { game, world, view } = mount()
  const old = viewSwitch(game, view)
  const life = world.scene.fork()
  styles.viewSwitch.patch(life, (s) => ({ ...s, x: 42, y: 175, w: 120, h: 50 }))
  const next = viewSwitch(game, view)
  assert.equal(switchHit(next, { x: 42, y: 175 }), -1)
  assert.equal(switchHit(next, { x: 102, y: 224 }), 1)
  assert.equal(switchHit(next, { x: 162, y: 199 }), undefined)
  assert.equal(switchHit(next, old.style), undefined)
  let at
  layers.viewSwitch.wrap(life, (v) => {
    at = v.style.x
  })
  drawViewSwitch({ save() {}, restore() {} }, next, view.projection())
  assert.equal(at, 42)
  life.dispose()
  assert.equal(viewSwitch(game, view).style.x, old.style.x)
  world.record({ set: 'focus' })
  view.director.update(world)
  assert.equal(viewSwitch(game, view), undefined)
  view.dispose()
  assert.equal(viewSwitch(game, view), undefined)
})
