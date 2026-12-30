import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, Lifetime } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

function store(slots = 3) {
  const data = new Map()
  return {
    slots,
    data,
    selected() {
      return this.slot
    },
    slot: 1,
    read(n) {
      return this.data.get(n) ?? null
    },
    write(n, v) {
      this.data.set(n, v)
    },
  }
}

test('槽位隔离，读取摘要不执行迁移，恢复使用完整存档校验', () => {
  const storage = store(),
    g = new Game(project, undefined, undefined, { storage })
  const a = g.checkpoints
  assert.deepEqual(a.inspect(), { state: 'empty', slot: 1 })
  assert.equal(a.save('bell'), 'saved')
  const info = a.inspect(1)
  assert.equal(info.state, 'ready')
  assert.equal(info.room, g.world.room.id)
  assert.equal(info.gold, g.gold)
  assert.deepEqual(
    info.hp,
    g.party.map((h) => h.hp),
  )
  const json = storage.data.get(1)
  g.world.record({ set: 'remember' })
  assert.equal(a.save('bell'), 'occupied')
  assert.equal(storage.data.get(1), json)
  storage.slot = 2
  assert.equal(a.save('bell'), 'saved')
  assert.equal(a.load(1), true)
  assert.equal(g.world.has('remember'), false)
  assert.equal(a.load(), true)
  assert.equal(g.world.has('remember'), true)
  assert.equal(a.save('bell', 1, true), 'saved')
  assert.ok(a.read(1).world.flags.includes('remember'))
  const damaged = a.read(1)
  damaged.world.hero.x = -10
  storage.data.set(1, JSON.stringify(damaged))
  const before = g.save()
  assert.equal(a.load(1), false)
  assert.deepEqual(g.save(), before)
})
test('未连接、嵌套切换、释放、读写异常、无效选择器与项目不匹配都不误报成功', () => {
  const g = new Game(project),
    a = g.checkpoints
  assert.equal(a.save('bell'), 'unavailable')
  assert.equal(a.count, 0)
  assert.throws(() => a.connect(store(0)), /槽位/)
  const disk = store(),
    life = new Lifetime('test')
  const off = a.connect(disk)
  assert.equal(a.save('bell'), 'saved')
  const old = disk.data.get(1)
  const shadow = store(2)
  a.connect(shadow, life)
  assert.equal(a.count, 2)
  assert.equal(a.save('bell'), 'saved')
  life.dispose()
  assert.equal(a.count, 3)
  for (const slot of [-1, 3, 0.5, Infinity]) {
    disk.slot = slot
    assert.equal(a.selected, -1)
    assert.equal(a.save('bell', undefined, true), 'invalid')
  }
  assert.equal(disk.data.has(0), false)
  for (const bytes of [
    '[',
    JSON.stringify({ ...g.save(), project: 'foreign' }),
    JSON.stringify({ ...g.save(), revision: 99 }),
  ]) {
    disk.data.set(0, bytes)
    assert.equal(a.save('bell', 0, true), 'invalid')
    assert.equal(a.inspect(0).state, 'invalid')
    assert.equal(disk.data.get(0), bytes)
  }
  disk.slot = 1
  for (const site of ['read', 'write']) {
    const release = a.connect({
      ...disk,
      [site]() {
        throw new Error('quota')
      },
    })
    assert.equal(a.save('bell', 1, true), 'failed')
    if (site === 'read') assert.equal(a.inspect(1).state, 'unavailable')
    assert.equal(disk.data.get(1), old)
    release()
  }
  assert.ok(g.diagnostics.issues.some((x) => x.message === 'quota'))
  off()
  assert.equal(a.save('bell'), 'unavailable')
})
test('事件可以取消或改槽，替换适配器和递归写入受保护，结果保留因果来源', () => {
  const g = new Game(project),
    a = g.checkpoints,
    disk = store()
  a.connect(disk)
  const results = []
  g.events.on('checkpoint:result', (e) => results.push([e.target, e.data.slot, e.data.result, e.parent]))
  let nested, source
  g.events.on('checkpoint:before', (e) => {
    if (e.target === 'cancel') e.cancel()
    if (e.target === 'third') {
      source = e.id
      e.data.slot = 2
      nested = a.save('nested')
      g.world.record({ set: 'also-written' })
    }
    if (e.target === 'swap') a.connect(store())
  })
  assert.equal(a.save('cancel'), 'cancelled')
  assert.equal(disk.data.size, 0)
  assert.equal(a.save('third'), 'saved')
  assert.equal(nested, 'busy')
  assert.deepEqual(results.at(-1), ['third', 2, 'saved', source])
  assert.ok(a.read(2).world.flags.includes('also-written'))
  assert.equal(a.save('swap'), 'unavailable')
  assert.equal(disk.data.size, 1)
  assert.equal(results.length, 3)
})
test('战斗保存读取战前进度，不丢失已经发生的场景变化', () => {
  const g = new Game(project)
  g.checkpoints.connect(store())
  const press = () => g.step(0.016, new Set(), new Set(['ok']))
  g.world.record({ set: 'arrived' })
  press()
  press()
  assert.ok(g.battle)
  g.battle.combat.party[0].hp = 1
  assert.equal(g.checkpoints.save('during'), 'saved')
  const expected = g.party[0].hp
  assert.ok(g.checkpoints.load())
  assert.equal(g.battle.combat.party[0].hp, expected)
  assert.equal(g.world.has('arrived'), true)
})
