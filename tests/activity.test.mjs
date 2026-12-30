import test from 'node:test'
import assert from 'node:assert/strict'
import { Activity, topActivity, Game, Encounter } from '../src/engine/index.ts'
import { present, drawActivity } from '../src/player/index.ts'
import { project } from '../src/example/project.ts'
const off = new Set(),
  ok = new Set(['ok'])
const enter = () =>
  new Encounter(
    {
      enemies: [{ name: 'K', hp: 42, acts: [] }],
      waves: [() => ({ box: { left: 0, right: 100, top: 0, bottom: 100 }, duration: 5 })],
    },
    [{ name: 'M', hp: 90, attack: 45, skills: [] }],
  )

test('嵌套活动只推进栈顶。确认不穿透，结束后恰好回到先前的闪避位置和时钟', () => {
  const b = enter(),
    log = []
  b.choose(5)
  b.step(0.02, off, ok)
  b.step(0.25, off, off)
  const active = b.arena,
    time = active.time,
    before = b.events.clock.time
  let result
  const parent = new Activity(b.scope, {
    id: 'storm',
    duration: 1,
    start(a) {
      a.after(0.45, () => log.push('alarm'))
    },
    step({ activity, pressed }) {
      if (!pressed.has('ok')) return
      new Activity(activity.scope, {
        id: 'tile',
        step({ activity, pressed, pointer }) {
          if (pressed.has('ok')) activity.finish(pointer)
        },
        end(e) {
          result = e.value
          log.push(e.reason)
        },
      })
    },
    end(e) {
      log.push(e.reason)
    },
  })
  b.step(0.25, off, ok)
  assert.equal(parent.elapsed, 0.25)
  assert.equal(parent.active, false)
  assert.equal(topActivity(b.events).id, 'tile')
  b.step(2, off, off)
  b.step(0.01, off, ok, { x: 130, y: 210 })
  assert.deepEqual(result, { x: 130, y: 210 })
  assert.equal(parent.active, true)
  assert.equal(parent.elapsed, 0.25)
  b.step(0.76, off, off)
  assert.equal(parent.finish(), false)
  assert.equal(parent.elapsed, 1)
  assert.deepEqual(log, ['done', 'alarm', 'done'])
  assert.equal(active.time, time)
  assert.equal(b.events.clock.time, before)
  b.step(0.25, off, off)
  assert.equal(active.time, time + 0.25)
})
test('命令打开时接管，视图按栈顶重绘，关闭当前层不会同时点选下层菜单', () => {
  const b = enter()
  const c = { save() {}, restore() {} }
  let frames = 0
  b.scope.on('menu:open', () =>
    present(b.scope, {
      id: 'steal',
      sharedTime: true,
      draw() {
        frames++
      },
      step({ activity, pressed }) {
        if (pressed.has('ok')) activity.finish()
      },
    }),
  )
  b.choose(0)
  assert.equal(b.stage, 'target')
  drawActivity(c, b.events)
  drawActivity(c, b.events)
  assert.equal(frames, 2)
  assert.equal(topActivity(b.events).elapsed, 0)
  b.step(0.2, off, ok)
  assert.equal(b.events.clock.time, 0.2)
  assert.equal(b.elapsed, 0)
  assert.equal(b.stage, 'target')
  drawActivity(c, b.events)
  assert.equal(frames, 2)
  b.step(0, off, ok)
  assert.equal(b.stage, 'timing')
})
test('挂起活动随房间、插件、战斗的拥有者撤销，载入存档也会清除临时输入', () => {
  const g = new Game(project),
    ends = []
  new Activity(g.world.scene, { id: 'room', end: (e) => ends.push(e.reason) })
  g.step(0.5, new Set(['right']), off)
  assert.equal(g.world.hero.x, 302)
  assert.ok(g.world.travel('cape'))
  assert.equal(topActivity(g.events), undefined)
  const snapshots = g.save()
  new Activity(g.scope, { id: 'puzzle', end: (e) => ends.push(e.reason) })
  assert.ok(g.restore(snapshots))
  assert.equal(topActivity(g.events), undefined)
  assert.deepEqual(ends, ['owner', 'cancelled'])
})
test('脚本可阻止压栈或本次输入，坏绘制、坏逻辑和坏清理不会永久夺走输入', () => {
  const b = enter()
  b.scope.on('activity:before', (e) => e.cancel(), { target: 'never' })
  const blocked = new Activity(b.scope, { id: 'never' })
  assert.equal(blocked.active, false)
  assert.equal(blocked.scope.disposed, true)
  const view = present(b.scope, {
    id: 'view',
    draw() {
      throw Error('bad paint')
    },
    end() {
      throw Error('bad end')
    },
  })
  drawActivity({ save() {}, restore() {} }, b.events)
  assert.equal(view.active, false)
  const a = new Activity(b.scope, {
    id: 'fault',
    step() {
      throw Error('bad logic')
    },
  })
  b.scope.on('activity:input', (e) => e.cancel(), { once: true })
  b.step(0.1, off, ok)
  assert.ok(a.active)
  b.step(0.1, off, ok)
  assert.equal(a.active, false)
  assert.deepEqual(
    b.events.diagnostics.issues.map((e) => e.site),
    ['view/draw', 'view/end', 'fault/step'],
  )
  assert.equal(b.stage, 'command')
  b.step(0.1, off, ok)
  assert.equal(b.stage, 'target')
})
test('本地定时器完成活动时撤销同一长帧后面的回调；多次退出保持幂等', () => {
  const b = enter(),
    log = []
  const a = new Activity(b.scope, { id: 'timer' })
  a.after(0.1, () => a.finish())
  a.after(0.2, () => log.push('late'))
  b.step(0.5, off, ok)
  assert.equal(b.stage, 'command')
  assert.deepEqual(log, [])
  assert.equal(topActivity(b.events), undefined)
})

test('在输入事件中压入活动时，原界面不会处理启动它的同一次确认', () => {
  const b = enter()
  b.scope.on('battle:input', () => new Activity(b.scope, { id: 'gate', duration: 0.1 }), { once: true })
  b.step(0.04, off, ok)
  assert.equal(topActivity(b.events).id, 'gate')
  assert.equal(b.stage, 'command')
  b.step(0.2, off, ok)
  assert.equal(b.stage, 'command')
  b.step(0.1, off, ok)
  assert.equal(b.stage, 'target')
  const g = new Game(project)
  const x = g.world.hero.x
  g.scope.on('world:input', () => new Activity(g.scope, { id: 'alarm', duration: 0.1 }), { once: true })
  g.step(0.1, new Set(['left']), off)
  assert.equal(g.world.hero.x, x)
  assert.equal(topActivity(g.events).id, 'alarm')
})

test('活动内的定时器和直接输入可追溯至不同来源，无需添加空监听器', () => {
  const b = enter(),
    trace = b.events.diagnostics
  trace.trace()
  const pending = () => b.scope.emit('user:timer', null)
  new Activity(b.scope, {
    id: 'cut',
    start(event) {
      event.after(0.025, pending)
    },
    step({ activity, pressed }) {
      if (pressed.has('ok')) activity.finish('yes')
    },
  })
  b.step(0.04, off, ok)
  const chain = (key) => trace.causes(trace.history().find((r) => r.type === key).id).map((r) => r.type)
  assert.deepEqual(chain('user:timer'), ['activity:before', 'activity:enter', 'user:timer'])
  assert.deepEqual(chain('activity:leave'), ['activity:input', 'activity:leave'])
})
