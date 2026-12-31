/** @file 事件预演与游戏共用判定，测试用位置、按键和数值只存在于采样。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { gardenId } from '../src/kit/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { blankGround } from '../src/maker/project/ground.ts'
import { freshLens } from '../src/maker/project/lens/model.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { observation, condition } from '../src/maker/project/logic/facts.ts'
import { newRule } from '../src/maker/project/logic/model.ts'
import { Sample } from '../src/maker/editor/logic/sample.ts'

test('在场、巡逻、面向、墙体遮挡、通道改格与库存模拟使用真实判定，不运行事件', () => {
  const d = fresh()
  d.lens = freshLens()
  d.map.ground = blankGround()
  const wall = Array(32 * 18).fill(0)
  wall[32 * 8 + 10] = gardenId('deep', true)
  const water = wall.slice()
  water[32 * 8 + 10] = gardenId('deep')
  d.map.ground.layers.B = water
  d.map.ground.layers.A = wall
  d.map.behavior = 'patrol'
  d.logic = [{ ...newRule([], 'P'), tests: [{ type: 'always' }] }]
  const game = new Game(makeGame(readDraft(d), { arrival: false }))
  const before = game.save()
  const p = new Sample(game)
  const check = (q) => condition(q, p.read())
  const a = { actor: '$hero' }
  assert.equal(p.place('missing', { x: 11 }), false)
  p.place('$hero', { x: 216, y: 204, dir: 'right' })
  p.place('stray', { x: 300, y: 204 })
  assert.ok(check({ type: 'present', actor: 'stray' }))
  const pair = { ...a, other: 'stray', radius: 84 }
  const visual = { type: 'sight', ...pair, angle: 60 }
  assert.ok(check({ type: 'distance', ...pair }) && check(visual))
  assert.ok(!check({ ...visual, radius: 83 }))
  p.place('$hero', { dir: 'up' })
  assert.ok(!check(visual) && check({ type: 'facing', ...a, dir: 'up' }))
  p.place('$hero', { dir: 'right' })
  p.flag('A', true)
  assert.ok(check({ type: 'gate', key: 'A' }))
  assert.ok(!check(visual) && check({ ...visual, not: true }))
  p.flag('B', true)
  assert.ok(check(visual), '同一种水面画笔取消阻挡后，可以看见对方')
  p.place('$hero', { x: 252 })
  assert.ok(check({ type: 'tile', ...a, tile: 'deep' }))
  p.state = 'alert'
  assert.ok(check({ type: 'patrol', actor: 'stray', state: 'alert' }))
  p.stock.money = 12000
  const rich = { type: 'stock', stock: 'money', min: 12000 }
  assert.ok(check(rich))
  assert.ok(!condition(rich, observation(game)))
  p.shot = d.lens.shots[1].id
  const camera = { type: 'shot', shot: p.shot, settled: true }
  assert.ok(check(camera))
  p.moving = true
  assert.ok(!check(camera) && check({ ...camera, settled: false }))
  p.key = 'view'
  const key = { type: 'key', key: 'view', held: false }
  assert.ok(check(key) && check({ ...key, held: true }))
  p.held = true
  assert.ok(!check(key) && check({ ...key, held: true }))
  assert.equal(p.on('P'), false)
  p.reset()
  assert.equal(p.pose.size, 0)
  assert.ok(!p.on('A') && !check(rich) && !check({ ...key, held: true }))
  assert.deepEqual(game.save(), before)
  game.dispose()
})

test('编辑器的物资模拟逐行覆盖且不写入库存或伪造消息', () => {
  const g = new Game(makeGame(fresh()))
  const sample = new Sample(g)
  const q = { type: 'quantity', product: 'tea', place: 'pocket', min: 3 }
  const b = [q, { ...q, place: 'storage' }]
  const frame = sample.read(b, new Map([[0, 3]]))
  assert.ok(condition(q, frame))
  assert.equal(frame.quantity(b[1]), 0)
  assert.equal(frame.recent.size, 0)
  assert.equal(sample.read().quantity(q), 2)
  assert.equal(g.stock.count(0), 2)
})
