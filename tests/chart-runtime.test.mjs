/** @file 走 Arena 的真实物理步验证时间轴。所有验收同时覆盖重新解析过的交换数据。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Arena } from '../src/engine/index.ts'
import { preset } from '../src/maker/defaults.ts'
import { scoreWave } from '../src/maker/project/wave.ts'
import { readChart } from '../src/chart/read.ts'
import { Queue } from '../src/chart/queue.ts'
import { newCue } from '../src/chart/model.ts'
import { chartPattern } from '../src/chart/runtime.ts'

const step = 1 / 120,
  idle = new Set()
const cue = (kind, id, spec = {}) => ({ ...newCue(kind, []), id, ...spec })
const fire = (id, extra = {}) => cue('fire', id, { count: 1, repeat: 1, warning: 0, ...extra })
const when = (from, on = 'age', age = 100, limit = 4, consume = false) => ({
  from,
  on,
  age,
  limit,
  consume,
})
const chart = (...cues) => readChart({ grid: false, duration: 4500, cues })
const score = (...cues) => ({ ...preset('free'), chart: chart(...cues) })
const options = (...cues) => scoreWave(score(...cues))(0)
const wave = (...cues) => new Arena(options(...cues))
const advance = (a, n) => a.update(n * step, idle)
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, x + ' ≠ ' + y)
function listen(a) {
  const issued = []
  a.scope.on('user:pier.cued', ({ target, data }) =>
    issued.push([target, data.part, data.origin, Math.round(data.arena.globalTime * 120)]),
  )
  return issued
}

test('同一时间按轨道和插入顺序出队，间歇追加与一次性排序相同', () => {
  const q = new Queue()
  const list = Array.from({ length: 5000 }, (_, part) => ({
    at: (part * 151) % 61,
    index: part % 8,
    part,
  }))
  for (const e of list.slice(0, 1000)) q.push(e)
  const sorted = (rows) => rows.sort((a, b) => a.at - b.at || a.index - b.index || a.part - b.part)
  assert.equal(q.due(-1), undefined)
  const early = sorted(list.slice(0, 1000).filter((e) => e.at <= 9))
  for (const row of early) assert.equal(q.due(9).part, row.part)
  assert.equal(q.due(9), undefined)
  for (const e of list.slice(1000)) q.push(e)
  const later = sorted(list.filter((e) => e.at > 9 || e.part >= 1000))
  for (const row of later) assert.equal(q.due(row.at).part, row.part)
  assert.equal(q.due(999), undefined)
})

test('整圆无重叠，固定角度、加速度与形状自转在镜像下成对反向', () => {
  const f = fire('rings', {
    count: 8,
    spread: 360,
    x: 26,
    spin: 65,
    face: -42,
    turn: 10,
    angle: 0,
    ax: 37,
    ay: 80,
    shape: 'capsule',
    length: 56,
  })
  const a = wave(f)
  const b = new Arena(scoreWave(score(f), { direction: 'left', shift: 0, delay: 0 })(0))
  advance(a, 2)
  advance(b, 2)
  assert.equal(a.bullets.length, 8)
  assert.equal(new Set(a.bullets.map((b) => Math.round(Math.atan2(b.dy, b.dx) * 100))).size, 8)
  for (let i = 0; i < 8; i++) {
    const x = a.bullets[i],
      y = b.bullets[i]
    assert.equal(x.trace, 'chart/rings')
    assert.deepEqual(x.shape, { type: 'capsule', length: 56 })
    close(x.x + y.x, 768)
    close(x.y, y.y)
    close(x.dx, -y.dx)
    close(x.dy, y.dy)
    close(x.angle + y.angle, Math.PI)
  }
})

test('两条谱面共用同一套工厂时，延迟、来源、伤害和播放进度仍彼此独立', () => {
  const f = fire('trail', {
    repeat: 4,
    interval: 233,
    angle: 66,
    step: 9,
    x: 12,
    end: { x: 88, y: 10 },
    outside: true,
  })
  const tracks = chartPattern(chart(f), { round: 1, damage: 15 })
  const a = new Arena({
    ...options(),
    pattern(a, dt) {
      for (let source = 1; source <= 2; source++) {
        const offset = (source - 1) * 0.25
        if (a.globalTime >= offset - 1e-6)
          a.within({ source, target: source - 1 }, () => tracks(a, dt), a.globalTime - offset)
      }
    },
  })
  const events = listen(a)
  const spawn = []
  a.scope.on('bullet:spawn', ({ data: { bullet: b } }) =>
    spawn.push([b.source, b.target, b.damage, b.x, b.y, b.angle]),
  )
  advance(a, 130)
  assert.deepEqual(
    events.map((r) => r[3]),
    [0, 28, 30, 56, 58, 84, 86, 114],
  )
  for (const source of [1, 2]) {
    const rows = spawn.filter((x) => x[0] === source)
    assert.equal(rows.length, 4)
    assert.ok(rows.every((x) => x[1] === source - 1 && x[2] === 15))
    close(rows[0][3], 266 + 236 * 0.12)
    close(rows[3][3], 266 + 236 * 0.88)
    close(rows[3][4], 40 + 192 * 0.1)
    close(rows[3][5], (Math.PI * (66 + 9 * 3)) / 180)
  }
})

test('引信只在母弹存活时触发。同刻分裂、信号与后续反应读取碰撞前原位', () => {
  const p = fire('rocket', { angle: 90, speed: 120, rule: 'decoration' })
  const q = fire('leaves', {
    count: 3,
    angle: 0,
    spread: 90,
    speed: 60,
    x: 50,
    y: 50,
    anchor: 'contact',
    aim: 'heading',
    when: when('rocket', 'age', 200, 1, true),
  })
  const m = cue('mark', 'clang', { when: when('rocket', 'age', 200) })
  const last = cue('mark', 'last', { when: when('rocket', 'age', 255) })
  const later = cue('mark', 'crack', { when: when('leaves', 'age', 100) })
  for (const cancel of [false, true]) {
    const a = wave(q, p, m, last, later)
    const log = listen(a)
    advance(a, 23)
    if (cancel) a.bullets[0].alive = false
    advance(a, 2)
    if (cancel) {
      assert.deepEqual(log, [['rocket', 0, undefined, 0]])
      assert.equal(a.bullets.length, 0)
      continue
    }
    assert.equal(a.bullets.length, 3)
    assert.deepEqual(log, [
      ['rocket', 0, undefined, 0],
      ['leaves', 0, 1, 24],
      ['clang', 0, 1, 24],
    ])
    const child = a.bullets[1]
    close(child.x, 384)
    close(child.y, 64.5)
    close(child.dy, 60)
    advance(a, 60)
    assert.deepEqual(
      log.slice(3),
      [2, 3, 4].map((id) => ['crack', 0, id, 36]),
    )
  }
})

test('实际擦弹派发的动作和击中动作分开。延迟发射记住发生点，重复接触不重领', () => {
  const p = fire('seed', { speed: 0, y: 50, x: 56, size: 10, persistent: true })
  const m = cue('mark', 'flash', { when: when('seed', 'graze') })
  const onHit = cue('mark', 'ouch', { when: when('seed', 'hit') })
  const child = fire('echo', {
    at: 50,
    when: when('seed', 'graze'),
    anchor: 'contact',
    x: 50,
    y: 50,
    speed: 0,
    rule: 'decoration',
  })
  const a = wave(p, m, child, onHit)
  const log = listen(a)
  advance(a, 1)
  assert.equal(a.contacts[0]?.kind, 'graze')
  const x = a.bullets[0].x
  a.bullets[0].x = a.x
  advance(a, 300)
  assert.ok(log.some((r) => r[0] === 'flash'))
  assert.equal(log.filter((r) => r[0] === 'ouch').length, 1)
  assert.equal(log.find((r) => r[0] === 'echo')[3], 7)
  close(a.bullets.find((b) => b.trace === 'chart/echo').x, x)
})

test('新能力和新框立即影响当刻发射，合奏者的轨道不接管场地', () => {
  const rows = [
    cue('heart', 'blue', { mode: 'gravity', pull: 'right' }),
    cue('frame', 'corner', { w: 130, h: 100, cx: 310, cy: 140, rotation: 12, sides: 6, duration: 0 }),
    fire('lamp', { speed: 0, x: 50, y: 25 }),
    cue('heart', 'cannon', { mode: 'shot', at: 100 }),
    fire('target', { at: 100 }),
  ]
  const a = wave(...rows)
  advance(a, 1)
  assert.equal(a.soul.pull, 'right')
  assert.equal(a.mode, 'gravity')
  assert.equal(a.board.outline.length, 6)
  close(a.bullets[0].x, 310)
  close(a.bullets[0].y, 115)
  advance(a, 14)
  assert.equal(a.mode, 'shot')
  assert.equal(a.bullets.at(-1).durability, 1)
  const follower = new Arena(scoreWave(score(...rows), undefined, false)(0))
  advance(follower, 15)
  assert.equal(follower.mode, 'free')
  assert.equal(follower.board.outline, undefined)
  assert.equal(follower.emitted, 2)
})

test('拦截或修改一个发射组不影响后续组和剧本。越界参数只阻断本次', () => {
  const rows = [
    fire('fan', { count: 5, repeat: 4, interval: 250 }),
    cue('frame', 'box', { sides: 6 }),
    cue('heart', 'mode', { mode: 'gravity', pull: 'left' }),
  ]
  const a = new Arena({ ...options(...rows), faults: 'isolate' })
  const log = listen(a)
  a.scope.on('user:pier.cue', (e) => {
    const { cue, part } = e.data
    if (cue.kind !== 'fire') return
    if (part === 0) e.cancel()
    if (part === 1) cue.count = 3
    if (part === 2) cue.count = 90
  })
  a.scope.on('arena:reshape', (e) => e.cancel())
  a.scope.on('arena:mode', (e) => e.cancel())
  advance(a, 132)
  assert.equal(a.mode, 'free')
  assert.equal(a.soul.pull, 'down')
  assert.equal(a.board.outline, undefined)
  assert.equal(a.emitted, 8)
  assert.deepEqual(
    log.filter((x) => x[0] === 'fan').map((x) => x[1]),
    [1, 3],
  )
  assert.equal(rows[0].count, 5)
  assert.ok(a.scope.diagnostics.issues.some((i) => JSON.stringify(i).includes('chart/fan')))
})

test('每名演员每条轨道单独抽签。同一场次删掉另一个来源，剩余轨的结果不变', () => {
  const trunk = fire('trunk', { repeat: 36, interval: 75, speed: 0, rule: 'decoration' })
  const chime = cue('mark', 'chime', { chance: 50, when: when('trunk', 'age', 50, 36) })
  function run(actor, round, withOthers) {
    const row = chart(trunk, chime)
    const p = chartPattern(row, { damage: 2, round, actor })
    const q = chartPattern(row, { damage: 3, round, actor: 'other' })
    const a = new Arena({
      ...options(),
      pattern(a, dt) {
        if (withOthers) a.within({ source: 0 }, () => q(a, dt))
        a.within({ source: withOthers ? 1 : 0 }, () => p(a, dt))
      },
    })
    const log = []
    a.scope.on('user:pier.cued', (e) => {
      if (e.target === 'chime' && e.data.source === (withOthers ? 1 : 0)) log.push(a.time)
    })
    advance(a, 480)
    assert.ok(log.length > 0 && log.length < 36)
    return log
  }
  const result = run('fin', 1, true)
  assert.deepEqual(run('fin', 1, false), result)
  assert.notDeepEqual(run('clock', 1, true), result)
  assert.notDeepEqual(run('fin', 2, false), result)
})

test('动作与八拍叠加。旋转由框轨接管，格子从变形后的边界发射，关掉叠加可以只播轨道', () => {
  const w = score(cue('frame', 'pin', { w: 160, h: 100, cx: 360, cy: 130, rotation: 15, duration: 0 }))
  w.columns.fill('........')
  w.columns[0] = 'o.......'
  w.tilt = 10
  w.chart.grid = true
  const a = new Arena(scoreWave(w)(0))
  const births = []
  a.scope.on('bullet:spawn', ({ data: { bullet: b } }) => births.push([b.x, b.y, b.trace]))
  advance(a, 80)
  assert.deepEqual(births, [[440, 86.25, 'score/0/0']])
  close(a.board.current.rotation, Math.PI / 12)
  w.chart.grid = false
  const b = new Arena(scoreWave(w)(0))
  advance(b, 110)
  assert.equal(b.emitted, 0)
  assert.equal(b.duration, 4.5)
})

test('后置事件能区别整组被取消、部分弹体被挡下和全部放行', () => {
  const a = wave(fire('fan', { count: 3, repeat: 3, interval: 100 }))
  const received = []
  let n = 0
  a.scope.on('bullet:before', (e) => {
    if (++n <= 4) e.cancel()
  })
  a.scope.on('user:pier.cued', ({ data }) => received.push(data.result))
  advance(a, 30)
  assert.equal(a.emitted, 5)
  assert.deepEqual(received, ['blocked', 'partial', 'applied'])
})

test('延迟反应向画笔提供事件发生时的本地坐标。监听器篡改快照不影响后续发射', () => {
  const a = wave(
    fire('seed', { angle: 90, speed: 120, rule: 'decoration' }),
    fire('echo', {
      when: when('seed', 'age', 200),
      at: 150,
      anchor: 'contact',
      aim: 'heading',
      angle: 0,
      x: 50,
      y: 50,
      speed: 0,
      rule: 'decoration',
    }),
  )
  let result
  a.scope.on('user:pier.cue', ({ data }) => {
    if (data.impact) data.impact.x = -999
  })
  a.scope.on('user:pier.cued', ({ data }) => {
    if (data.impact) result = data.impact
  })
  advance(a, 48)
  const bullet = a.bullets.find((b) => b.trace === 'chart/echo')
  close(result.x, 384)
  close(result.y, 64)
  close(result.angle, Math.PI / 2)
  close(bullet.x, result.x)
  close(bullet.y, result.y)
  assert.notEqual(a.bullets[0].y, result.y)
})

test('有类型的轨道请求按演员与轨道过滤。伪造的同名消息不消费一次性订阅', async () => {
  const { onCue } = await import('../src/chart/index.ts')
  const row = chart(fire('trail', { count: 5, repeat: 4, interval: 100, speed: 0, rule: 'decoration' }))
  const a = new Arena({
    ...options(),
    pattern: chartPattern(row, { round: 2, wave: 1, actor: 'ticket', damage: 5 }),
  })
  const log = []
  const scope = a.scope.fork()
  onCue(scope, 'before', (e) => e.cancel(), {
    target: 'trail',
    once: true,
    when: (e) => e.data.actor === 'ticket',
  })
  onCue(scope, 'before', ({ data }) => {
    if (data.part === 1) data.cue.count = 2
  })
  const stop = onCue(
    scope,
    'after',
    ({ data }) => log.push([data.actor, data.part, data.cue.count, data.result]),
    { target: 'trail' },
  )
  a.scope.emit('user:pier.cue', { actor: 'ticket', part: 0, cue: row.cues[0] }, 'trail')
  a.scope.emit('user:pier.cued', { actor: 'ticket', part: 0, cue: row.cues[0] }, 'trail')
  advance(a, 25)
  assert.deepEqual(log, [
    ['ticket', 1, 2, 'applied'],
    ['ticket', 2, 5, 'applied'],
  ])
  stop()
  advance(a, 20)
  assert.equal(a.emitted, 12)
  assert.equal(log.length, 2)
  scope.dispose()
  assert.ok(!a.events.wants('user:pier.cue'))
  assert.deepEqual(a.scope.diagnostics.issues, [])
})

test('编译时隔离原始谱、参数与嵌套图像。同一个 Pattern 可供多个战场同时使用', async () => {
  const { pictureOf } = await import('../src/chart/index.ts')
  const image = {
    source: 'art-1',
    clip: 'token',
    turn: 'upright',
    draw: 'instead',
    rate: 100,
    scale: 100,
  }
  const base = chart(fire('glint', { image, speed: 0, repeat: 2, count: 2, interval: 150 }))
  const o = { round: 0, damage: 3 }
  const pattern = chartPattern(base, o)
  o.damage = 99
  base.cues[0].count = 100000
  base.cues[0].image.clip = 'new'
  for (let i = 0; i < 2; i++) {
    const a = new Arena({ ...options(), pattern })
    advance(a, 30)
    assert.equal(a.emitted, 4)
    const [first, last] = a.bullets
    assert.equal(first.damage, 3)
    assert.equal(pictureOf(first).clip, 'token')
    assert.throws(() => (pictureOf(first).clip = 'oops'), TypeError)
    assert.equal(pictureOf(last).clip, 'token')
  }
  assert.throws(() => chartPattern(base, o), /count/)
  base.cues[0].count = 3
  assert.throws(() => chartPattern(base, { ...o, damage: NaN }), /damage/)
  assert.throws(() => chartPattern(base, { ...o, round: Infinity }), /round/)
})
