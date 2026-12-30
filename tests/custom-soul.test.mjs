/** @file 自定义控制与运动仍经连续碰撞和真实旋转框。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Activity, Arena, Game, WaveRun, practiceArena } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
const box = { left: 0, right: 100, top: 0, bottom: 100 }
const still = new Set()
const step = 1 / 120

test('由输入到局部坐标再到实际碰撞。屏幕方向、指针和高速移动共用一套管道', () => {
  const log = []
  const a = new Arena({
    box,
    duration: 1,
    speed: 120,
    rotation: Math.PI / 2,
    controls: (input) => (input.held.has('left') ? { held: new Set(['right']) } : input),
    motion(next, { dt, from, held, target }) {
      log.push({ dt, from, next, right: held.has('right'), target })
      return target ? { x: 80, y: 49 } : next
    },
  })
  a.update(step, new Set(['left']))
  assert.equal(log[0].right, true)
  assert.deepEqual(log[0].from, { x: 50, y: 50 })
  assert.deepEqual(log[0].next, { x: 50, y: 49 })
  a.emit({ x: 62, y: 49, dx: 0, dy: 0, radius: 1, damage: 6, rule: 'moving' })
  assert.equal(a.update(step, still, { x: 50, y: 90 }).damage, 6)
  assert.equal(a.x, 80)
  assert.equal(log[1].target.x, 90)
  assert.equal(log[1].target.y, 50)
})

test('运动按 120 Hz 确定性重算。位置仍受框限制，错误变换不覆盖其他规则', () => {
  const create = () =>
    new Arena({
      box,
      duration: 1,
      motion: (_, ctx) => ({ x: ctx.from.x + ctx.dt * 48, y: ctx.from.y + ctx.dt * 17 }),
    })
  const a = create(),
    b = create()
  a.update(0.5, still)
  for (let frame = 0; frame < 30; frame++) b.update(1 / 60, still)
  assert.deepEqual([a.x, a.y], [b.x, b.y])
  const owner = b.scope.fork()
  b.controls.patch(() => undefined, owner)
  b.motion.patch(() => ({ x: Infinity, y: 0 }), owner)
  a.update(step, still)
  b.update(step, still)
  assert.deepEqual([a.x, a.y], [b.x, b.y])
  assert.deepEqual(
    b.events.diagnostics.issues.map((e) => e.site),
    ['arena.controls', 'soul.motion'],
  )
  b.motion.patch(() => ({ x: -200, y: 500 }), owner)
  b.update(step, still)
  assert.deepEqual([b.x, b.y], [4, 96])
  owner.dispose()
  assert.equal(b.controls.size, 0)
  assert.equal(b.motion.size, 1)
})
test('训练中热装接管正在进行的战场和未来战场，任一方释放均清理', () => {
  const game = new Game(project)
  const b = game.encounter('relay')
  const field = practiceArena(b.spec, b.combat, 0, b.scope)
  let joins = 0,
    leaves = 0
  game.plugins.install({
    id: 'test/tide',
    api: 1,
    setup(api) {
      api.forArenas((arena, scope) => {
        joins++
        arena.motion.patch((position) => ({ ...position, y: arena.box.top }), scope)
        return () => {
          leaves++
        }
      })
    },
  })
  assert.equal(joins, 1)
  field.update(step, still)
  assert.equal(field.y, field.box.top + field.radius)
  const other = new Arena({ box, duration: 2 }, game.scope)
  assert.equal(joins, 2)
  assert.equal(game.arenas.length, 2)
  assert.ok(game.plugins.uninstall('test/tide'))
  assert.equal(leaves, 2)
  assert.equal(other.motion.size, 0)
  b.dispose()
  assert.deepEqual(game.arenas, [other])
  game.dispose()
  assert.deepEqual(game.arenas, [])
})

test('录制、定位与接手锁定项目和本地扩展，按输入边沿重演插入的活动', () => {
  let active = 0
  const order = []
  const builtin = {
    id: 'test/gate',
    api: 1,
    setup(api) {
      api.forArenas((arena, scope) => {
        active++
        new Activity(scope, {
          id: 'confirm',
          step({ activity, held, pressed, pointer }) {
            order.push([held.has('menu'), pressed.has('ok'), pointer?.y])
            if (pressed.has('ok') && activity.elapsed > 0.02) activity.finish()
          },
        })
        scope.on('simulation:step', (e) => order.push(e.target))
        return () => {
          active--
        }
      })
    },
  }
  const extensions = [
    {
      id: 'test/lock',
      api: 1,
      setup(api) {
        api.forArenas((a, scope) => a.motion.patch((p) => ({ ...p, x: a.box.left }), scope))
      },
    },
  ]
  const proj = { ...project, plugins: [builtin] }
  const rec = new WaveRun(proj, 'maestro', 0, extensions)
  extensions.length = 0
  const ok = new Set(['menu', 'ok'])
  rec.step(ok, { x: 45, y: 77 })
  rec.step(ok)
  rec.step()
  rec.step(ok)
  assert.equal(rec.arena.time, 0)
  assert.deepEqual(order, [
    [false, true, 135],
    [false, false, undefined],
    [false, false, undefined],
    [false, true, undefined],
  ])
  rec.step()
  assert.equal(rec.arena.x, rec.arena.box.left + rec.arena.radius)
  assert.equal(order.at(-1), 'practice')
  const prefix = order.slice()
  order.length = 0
  const tape = rec.tape()
  assert.ok(!JSON.stringify(tape).includes('test/'))
  const play = WaveRun.replay(proj, tape, 2, rec.extensions)
  assert.equal(play.takeOver(), true)
  play.step()
  play.step(ok)
  play.step()
  assert.deepEqual(order, prefix)
  assert.deepEqual(play.tape(), tape)
  const check = WaveRun.replay(proj, tape, 5, rec.extensions)
  const missing = WaveRun.replay(proj, tape, 5)
  assert.ok(check.verified)
  assert.equal(missing.verified, false)
  assert.equal(active, 4)
  for (const r of [rec, play, check, missing]) {
    r.dispose()
    r.dispose()
    assert.equal(r.step(), false)
    assert.ok(r.arena.scope.disposed)
  }
  assert.equal(active, 0)
})
