import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, watch } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
const quiet = new Set()
const step = (world, dt = 0.1) => world.step(dt, quiet, quiet)
const ok = (w) => w.step(0.01, quiet, new Set(['ok']))
const cast = {
  echo: ({ data }) => ({
    tags: ['sound'],
    name: data?.name ?? 'Echo',
    lines: [{ text: 'hello' }, { text: 'goodbye', add: { spoke: 1 } }],
  }),
  watch: {
    name: 'Scout',
    lines: [{ text: 'watch' }],
    patrol: { speed: 40, facing: 'right', waypoints: [{ x: 370, y: 200 }] },
  },
  note: { name: 'Slip', lines: [{ text: 'a note' }], tags: ['paper'], passable: true },
}
const map = {
  id: 'shore',
  spawn: { x: 50, y: 50 },
  solids: [{ x: 150, y: 150, w: 18, h: 150, when: { flag: 'blocked' } }],
  npcs: [{ id: 'sign', x: 94, y: 49, name: 'Map', lines: [{ text: 'original' }, { text: 'second' }] }],
}
const make = (plugins = []) =>
  new Game({ ...project, prefabs: cast, plugins, rooms: [map, { id: 'ship', spawn: { x: 30, y: 80 } }] })
const save = (g) => JSON.parse(JSON.stringify(g.save()))

test('异地放置、同名替换、撤下与恢复原图在多次传送和读档后仍然一致', () => {
  const g = make(),
    w = g.world
  const original = save(g)
  assert.ok(w.place({ id: 'note', prefab: 'note', room: 'ship', x: 60, y: 74 }))
  assert.ok(w.place({ id: 'sign', prefab: 'echo', data: { name: 'North' }, x: 75, y: 45 }))
  assert.equal(w.nearby.name, 'North')
  const data = w.entity('sign')
  data.data.name = 'poison'
  assert.equal(w.entity('sign').data.name, 'North')
  assert.ok(w.remove('sign'))
  assert.equal(w.nearby, undefined)
  assert.ok(w.travel('ship'))
  assert.equal(w.nearby.prefab, 'note')
  assert.ok(w.remove('note'))
  assert.equal(w.nearby, undefined)
  const checkpoint = save(g)
  assert.deepEqual(checkpoint.world.objects, [{ id: 'sign', room: 'shore', removed: true }])
  const b = make()
  assert.ok(b.restore(checkpoint))
  assert.ok(b.world.travel('shore'))
  assert.equal(b.world.nearby, undefined)
  assert.ok(b.world.resetObject('sign'))
  assert.equal(b.world.nearby.name, 'Map')
  assert.ok(!('objects' in b.save().world))
  assert.deepEqual(save(make()), original)
})

test('可以在说话中替换或移除说话者。读档仍按原脚本继续，下一次交互才使用新模板', () => {
  const g = make(),
    w = g.world
  assert.ok(w.interact('sign'))
  assert.ok(w.place({ id: 'sign', prefab: 'echo', x: 70, y: 50 }))
  assert.equal(w.nearby.name, 'Echo')
  assert.ok(g.restore(save(g)))
  assert.equal(w.dialogue.text, 'original')
  ok(w)
  assert.equal(w.dialogue.text, 'second')
  ok(w)
  ok(w)
  assert.equal(w.dialogue.speaker, 'Echo')
  assert.ok(w.remove('sign'))
  assert.ok(g.restore(save(g)))
  assert.equal(w.dialogue.text, 'hello')
  assert.equal(w.nearby, undefined)
  ok(w)
  ok(w)
  assert.equal(w.value('spoke'), 1)
  assert.equal(save(g).world.speaker, undefined)
})

test('动态巡逻者的运动状态跨读档保留，增删旁边的对象不会重置已走过的路', () => {
  const g = make(),
    w = g.world
  assert.ok(w.place({ id: 'scout', prefab: 'watch', x: 50, y: 200 }))
  step(w, 0.5)
  const seen = structuredClone(w.agent('scout'))
  assert.ok(seen.x > 50)
  assert.ok(w.place({ id: 'note', prefab: 'note', x: 223, y: 201 }))
  assert.deepEqual(w.agent('scout'), seen)
  assert.ok(g.restore(save(g)))
  assert.deepEqual(w.agent('scout'), seen)
  assert.ok(w.remove('note'))
  step(w, 0.2)
  assert.ok(w.agent('scout').x > seen.x)
  assert.ok(w.remove('scout'))
  assert.equal(w.agent('scout'), undefined)
})

test('感知进入、持续、离开只按条件变化发生，能观察新出现的对象，墙体挡住视线', () => {
  const g = make(),
    w = g.world
  w.record({ set: 'blocked' })
  w.place({ id: 'scout', prefab: 'watch', x: 50, y: 200 })
  w.place({ id: 'note', prefab: 'note', x: 190, y: 200 })
  const log = []
  watch(w, {
    id: 'scan',
    from: 'scout',
    to: (s) => s.npc?.tags?.includes('paper'),
    radius: 170,
    fov: 45,
    repeat: 0.1,
  })
  for (const name of ['enter', 'stay', 'leave'])
    w.events.on('sense:' + name, (e) => log.push([name, e.target, e.data.to.id]))
  step(w, 0.2)
  assert.equal(log.length, 0)
  w.record({ clear: 'blocked' })
  step(w, 0.24)
  assert.deepEqual(
    log.map((x) => x[0]),
    ['enter', 'stay', 'stay'],
  )
  assert.deepEqual(log[0], ['enter', 'scan', 'note'])
  w.remove('note')
  step(w, 0.2)
  step(w, 0.2)
  assert.equal(log.length, 4)
  assert.equal(log[3][0], 'leave')
  w.place({ id: 'second', prefab: 'note', x: 170, y: 200 })
  step(w, 0.05)
  assert.deepEqual(log[4], ['enter', 'scan', 'second'])
  w.travel('ship')
  assert.equal(w.events.listening('world:motion'), false)
})

test('未知模板、非法位置、重复对象和无效的说话者版本不会破坏原场景', () => {
  const g = make(),
    w = g.world
  const initial = save(g)
  assert.ok(!w.place({ id: 'bad', prefab: 'unknown', x: 20, y: 40 }))
  assert.ok(!w.place({ id: 'bad', prefab: 'note', x: Infinity, y: 0 }))
  assert.deepEqual(save(g), initial)
  assert.equal(g.diagnostics.issues.length, 2)
  w.events.on('object:before', (e) => e.cancel('no'), { once: true })
  assert.ok(!w.remove('sign'))
  w.place({ id: 'note', prefab: 'note', x: 180, y: 60 })
  const valid = save(g)
  const entity = valid.world.objects[0]
  for (const data of [
    { objects: [entity, entity] },
    { objects: [{ ...entity, prefab: 'missing' }] },
    { objects: [{ ...entity, room: 'bad' }] },
    { speaker: 'base' },
    { objects: [{ ...entity, x: -10 }] },
  ]) {
    assert.equal(g.restore({ ...valid, world: { ...valid.world, ...data } }), false)
    assert.deepEqual(save(g), valid)
  }
})
test('真实战斗结算可触发异地后果。插件卸载后旧实例还可交互，缺少工厂时明确拒绝存档', () => {
  const plugin = {
    id: 'letters',
    api: 1,
    setup(api) {
      api.own(api.game.world.registerPrefab('letter', cast.note))
      api.on('battle:result', (e) => {
        if (e.data.result === 'won')
          api.game.world.place({ room: 'cape', id: 'post', prefab: 'letter', x: 100, y: 310 })
      })
    },
  }
  const p = { ...project, plugins: [plugin] }
  const g = new Game(p)
  ok(g)
  ok(g)
  const b = g.battle
  for (const name of ['行动', '棱镜蝶', '模仿振翅', '行动', '棱镜蝶', '模仿振翅', '饶恕', '棱镜蝶'])
    b.choose(b.options.findIndex((o) => o.text === name))
  ok(g)
  ok(g)
  assert.equal(g.world.entity('post', 'cape')?.prefab, 'letter')
  ok(g)
  assert.ok(g.world.travel('cape'))
  const snapshot = save(g)
  assert.ok(new Game(p).restore(snapshot))
  assert.ok(!new Game(project).restore(snapshot))
  assert.ok(g.plugins.uninstall('letters'))
  assert.ok(g.world.interact('post'))
  assert.equal(g.world.dialogue.text, 'a note')
})
