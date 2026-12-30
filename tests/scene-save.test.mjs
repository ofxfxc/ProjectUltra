import { test } from 'node:test'
import assert from 'node:assert/strict'
import { World, Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const rooms = ['first', 'second'].map((id) => ({ id, spawn: { x: 40, y: 80 } }))
test('只在保存时读取组件数据。热安装可认领暂存值，卸载和离场释放所有绑定', () => {
  const w = new World(rooms)
  let n = 0
  const source = { points: [1, 2] }
  const stop = w.snapshots.bind('test', {
    save: () => {
      n++
      return source
    },
    restore: () => {
      throw Error('unreachable')
    },
  })
  w.step(0.5, new Set(), new Set())
  assert.equal(n, 0)
  assert.throws(() => w.snapshots.bind('test', { save: () => 0, restore: () => {} }))
  const save = w.save()
  source.points[0] = 50
  assert.equal(save.components.test.points[0], 1)
  assert.equal(n, 1)
  stop()
  assert.ok(!w.save().components)
  const old = w.snapshots
  assert.ok(w.restore(save))
  old.bind('closed', { save: () => 99, restore: () => {} })
  save.components.test.points[0] = 30
  assert.ok(w.snapshots.waiting('test'))
  assert.deepEqual(w.save().components, { test: { points: [1, 2] } })
  let data
  const owner = w.scene.fork()
  w.snapshots.bind(
    'test',
    {
      save: () => data,
      restore: (v) => {
        data = v
      },
    },
    owner,
  )
  assert.deepEqual(data, { points: [1, 2] })
  assert.ok(!w.snapshots.waiting('test'))
  owner.dispose()
  assert.ok(!w.save().components)
  w.snapshots.bind('x', { save: () => 1, restore: () => true })
  assert.ok(w.travel('second'))
  assert.ok(!w.save().components)
})
test('拒绝畸形和访问器存档时不销毁原场景。读入组件结构不兼容保留原始数据并定位错误', () => {
  const w = new World(rooms),
    scene = w.scene
  let reads = 0
  for (const components of [
    null,
    2,
    [],
    { bad: Infinity },
    { '': true },
    {
      get spy() {
        reads++
        return 1
      },
    },
  ]) {
    assert.equal(w.restore({ ...w.save(), components }), false)
    assert.equal(w.scene, scene)
  }
  assert.equal(reads, 0)
  assert.ok(w.restore({ ...w.save(), components: { x: 'too new' } }))
  w.snapshots.bind('x', { save: () => 0, restore: () => false })
  assert.equal(w.events.diagnostics.issues.at(-1).code, 'snapshot-read')
  assert.equal(w.save().components.x, 'too new')
  assert.ok(w.snapshots.forget('x'))
  assert.equal(w.save().components, undefined)
})
test('防止递归、异步和无法 JSON 序列化的写入。撤下失效组件后其余数据仍可保存', () => {
  const w = new World(rooms)
  w.snapshots.bind('valid', { save: () => 42, restore: () => {} })
  for (const save of [() => w.save(), () => ({ bad: undefined }), async () => 1]) {
    const stop = w.snapshots.bind('invalid', { save, restore: () => {} })
    assert.throws(() => w.save())
    assert.equal(w.events.diagnostics.issues.at(-1).code, 'snapshot-write')
    stop()
    assert.deepEqual(w.save().components, { valid: 42 })
  }
})
test('实际项目在房间进入时恢复模块。未安装模块时再次导出保持数据内容', () => {
  let time = 0
  const plugin = {
    id: 'room-clock',
    api: 1,
    setup(api) {
      api.forRooms(({ world }, life) => {
        time = 0
        world.snapshots.bind(
          'room-clock',
          {
            save: () => time,
            restore: (x) => {
              time = x
            },
          },
          life,
        )
        life.on('world:motion', ({ data }) => {
          time += data.dt
        })
      })
    },
  }
  const g = new Game({ ...project, plugins: [plugin] })
  time = 54
  const data = g.save()
  const bare = new Game(project)
  assert.ok(bare.restore(data))
  assert.equal(bare.save().world.components['room-clock'], 54)
  time = 16
  assert.ok(g.restore(bare.save()))
  assert.equal(time, 54)
  g.dispose()
  bare.dispose()
})
