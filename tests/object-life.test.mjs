/** @file 执行关卡脚本、巡逻、对象变形、读档与热装中的成员绑定。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const point = { x: 200, y: 200 },
  spawn = { x: 50, y: 50 },
  lot = { x: 120, y: 80 }
const notice = { name: 'note', lines: [{ text: 'look' }], tags: ['notice'] }
const actor = {
  id: 'watch',
  ...notice,
  ...point,
  name: 'Scout',
  patrol: { speed: 35, waypoints: [{ x: 420, y: 200 }] },
}
const make = (plugins = [], extra = []) =>
  new Game({
    ...project,
    plugins,
    rooms: [
      { id: 'pier', spawn, npcs: [actor, ...extra] },
      { id: 'deck', spawn },
    ],
    prefabs: { note: notice, ice: { name: 'ice', lines: [], passable: true, tags: ['cold'] } },
  })
const plugin = (setup) => ({ id: 'objects', api: 1, setup })
const step = (w) => w.step(0.2, new Set(), new Set())
const saved = (g) => JSON.parse(JSON.stringify(g.save()))

test('地图更新保留巡逻实例行为，最新坐标继续移动，同 ID 替换和还原各建立一次新行为', () => {
  const log = [],
    roles = []
  const g = make([
    plugin((api) => {
      api.forObjects((life) => {
        roles.push(life)
        const id = life.id + ':' + life.npc.name
        log.push('+' + id)
        life.scope.on('user:ping', () => log.push(id), { target: life.id })
        return () => log.push('-' + id)
      })
    }),
  ])
  const w = g.world
  step(w)
  const moved = roles[0].npc.x
  assert.ok(moved > 200)
  assert.equal(roles[0].definition, actor)
  assert.equal(actor.x, 200)
  assert.ok(w.place({ id: 'board', prefab: 'note', ...lot }))
  assert.equal(roles[0].npc.x, moved)
  step(w)
  assert.ok(roles[0].npc.x > moved)
  assert.equal(roles.length, 2)
  assert.ok(w.place({ id: 'watch', prefab: 'ice', ...point }))
  assert.equal(roles[0].scope.disposed, true)
  assert.equal(roles[1].scope.disposed, false)
  assert.deepEqual(log, ['+watch:Scout', '+board:note', '-watch:Scout', '+watch:ice'])
  assert.equal(roles[2].definition.prefab, 'ice')
  assert.ok(w.resetObject('watch'))
  g.scope.emit('user:ping', null, 'watch')
  assert.deepEqual(log.slice(-3), ['-watch:ice', '+watch:Scout', 'watch:Scout'])
  g.dispose()
  assert.ok(roles.every((l) => l.scope.disposed))
})

test('隐藏、标记、实例记忆和作者的额外触发源分别控制对象生存期', () => {
  const active = new Set()
  let visible = false
  const g = make(
    [
      plugin((api) => {
        api.forObjects(
          (life) => {
            active.add(life.id)
            return () => {
              active.delete(life.id)
            }
          },
          { on: ['user:curtain'] },
        )
      }),
    ],
    [
      { id: 'sign', ...notice, ...lot, hiddenBy: 'night' },
      { id: 'lamp', ...notice, ...lot, requires: 'night' },
      { id: 'moon', ...notice, ...lot, when: { test: ({ read }) => read('sky', 'lit') === true } },
      { id: 'guest', ...notice, ...lot, when: { test: () => visible } },
    ],
  )
  const w = g.world
  assert.deepEqual([...active], ['watch', 'sign'])
  w.record({ set: 'night' })
  assert.deepEqual([...active], ['watch', 'lamp'])
  g.memory.space('sky').set('lit', true)
  assert.ok(active.has('moon'))
  visible = true
  g.scope.emit('user:curtain', null)
  assert.ok(active.has('guest'))
  assert.ok(!g.events.listening('world:step'))
  w.record({ clear: 'night' })
  assert.deepEqual(active, new Set(['watch', 'moon', 'guest', 'sign']))
  g.dispose()
  assert.equal(active.size, 0)
})

test('中途装入、异地放置、传送、读档和卸载只在本房间有效，闭包不进入存档', () => {
  const g = make(),
    w = g.world
  assert.ok(w.place({ id: 'note', ...lot, prefab: 'note', room: 'deck', data: 'recording' }))
  let prior = 0
  const actors = []
  const pack = plugin((api) => {
    api.forObjects((l) => {
      actors.push(l)
      l.scope.after(1, () => prior++)
    })
  })
  assert.deepEqual(g.plugins.install(pack), ['objects'])
  assert.equal(actors.length, 1)
  const a = saved(g)
  assert.ok(w.travel('deck'))
  assert.ok(actors[0].scope.disposed)
  const b = saved(g)
  assert.equal(actors[1].npc.data, 'recording')
  assert.ok(g.restore(a))
  assert.ok(actors[1].scope.disposed)
  assert.equal(actors[2].room, 'pier')
  assert.ok(g.restore(b))
  assert.equal(actors[3].room, 'deck')
  assert.ok(actors[2].scope.disposed)
  assert.ok(g.plugins.uninstall('objects'))
  g.events.clock.advance(2)
  assert.equal(prior, 0)
  assert.ok(actors[3].scope.disposed)
  assert.equal(actors.length, 4)
  assert.ok(w.remove('note'))
  g.dispose()
})

test('默认优先级能在普通房间脚本触发第一句交互前注册对象响应', () => {
  const log = []
  const g = make(
    [
      {
        id: 'scene',
        api: 1,
        setup(api) {
          api.forRooms(({ world }) => {
            world.interact('actor')
          })
        },
      },
      plugin((api) => {
        api.forObjects((life) => {
          life.scope.on('npc:interact', (e) => log.push(e.target), { target: life.id })
        })
      }),
    ],
    [{ id: 'actor', ...lot, ...notice }],
  )
  assert.deepEqual(log, ['actor'])
  assert.ok(g.world.dialogue)
  g.dispose()
})

test('一个错误的新增对象不会取消已出现对象的能力，移除后允许新的同名实例重试', () => {
  const log = []
  const g = make([
    plugin((api) => {
      api.forObjects((l) => {
        l.scope.on('user:tick', () => log.push(l.id))
        if (l.definition.prefab === 'ice') throw Error('missing drawing')
      })
    }),
  ])
  const w = g.world
  assert.ok(w.place({ id: 'guest', ...lot, prefab: 'ice' }))
  g.scope.emit('user:tick', null)
  assert.deepEqual(log, ['watch'])
  assert.ok(g.diagnostics.issues.some((i) => i.code === 'query-install' && i.site === 'objects/pier'))
  assert.ok(w.place({ id: 'guest', ...lot, prefab: 'note' }))
  g.scope.emit('user:tick', null)
  assert.deepEqual(log, ['watch', 'watch', 'guest'])
  g.dispose()
})
