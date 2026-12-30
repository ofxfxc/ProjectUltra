/** @file 事件记录要能分辨暂存、同帧反复改写、抽签落空和真实生效的动作。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { newRule } from '../src/maker/project/logic/model.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { send, wire } from '../src/maker/project/signals.ts'
import { Journal } from '../src/maker/editor/monitor/journal.ts'
import { limit } from '../src/maker/editor/monitor/notes.ts'
const off = new Set()
function sample() {
  const d = fresh()
  d.id = 'pier-1111222233334444'
  const r = newRule([], 'A')
  r.tests = [{ type: 'always' }]
  r.actions.push({ type: 'wire', channel: 'A', write: 'toggle', phase: 'enter' })
  d.logic = [r, { ...r, id: 'other', chance: 0 }]
  return new Game(makeGame(d))
}
test('同一帧开关两次，保留两次真实变化、动作和触发器，断点只请求一次', () => {
  const g = sample(),
    log = new Journal(),
    times = []
  const f = g.scope.fork()
  log.watch = 'A'
  log.attach(
    g,
    f,
    () => 14,
    () => times.push(log.stopped.frame),
  )
  g.step(1 / 60, off, off)
  assert.equal(g.world.has(wire('A')), false)
  assert.deepEqual(
    log.recent.map((r) => r.kind),
    ['rule', 'rule', 'map', 'order', 'map', 'order'],
  )
  assert.deepEqual(
    log.recent.filter((r) => r.result).map((r) => r.result),
    ['accepted', 'miss', 'applied', 'applied'],
  )
  assert.deepEqual(
    log.recent.filter((r) => r.kind === 'map').map((r) => [r.before, r.after]),
    [
      [false, true],
      [true, false],
    ],
  )
  assert.deepEqual(times, [14])
  assert.match(log.stopped.chain.join(' '), /user:pier.order.*script:before.*script:after/)
  assert.equal(log.stopped.room, 'pier')
  assert.equal(log.stopped.id, log.recent[2].id)
  f.dispose()
  assert.equal(g.diagnostics.tracing, false)
  send(g.world, 'A', 'on')
  assert.equal(log.recent.length, 6)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
test('有界追踪不覆盖外部诊断，卸载不改变模拟结果，导出只包含数据', () => {
  const g = sample(),
    original = sample(),
    log = new Journal(),
    hits = []
  const f = g.scope.fork()
  g.diagnostics.trace(7)
  log.watch = 'P'
  let frame = 0
  log.attach(
    g,
    f,
    () => frame,
    () => hits.push(frame),
  )
  for (let i = 0; i < 80; i++) for (const game of [g, original]) game.step(1 / 60, off, off)
  assert.deepEqual(g.save(), original.save())
  log.clear()
  for (frame = 0; frame < limit + 40; frame++) {
    send(g.world, 'C', 'toggle')
    if (frame === 20) send(g.world, 'P', 'toggle')
  }
  assert.equal(log.recent[0].frame, 40)
  assert.deepEqual(hits, [20])
  assert.equal(log.recent.length, limit)
  assert.deepEqual(structuredClone(log.recent), log.recent)
  const version = log.version
  g.events.emit('user:pier.rule', { edge: null })
  g.events.emit('user:pier.ordered', { rule: 'x', index: 4, result: 'fault', action: {} })
  g.events.emit('user:pier.staged', { channel: 'Z', after: false })
  assert.equal(log.version, version)
  f.dispose()
  assert.equal(g.diagnostics.history().length, 7)
  assert.deepEqual(g.diagnostics.issues, [])
  assert.equal(g.diagnostics.tracing, true)
  g.dispose()
  original.dispose()
})

test('断点能在真实弹幕标记处停帧，同帧多个事件都保留，后续发射组不占额外行', async () => {
  const { newCue } = await import('../src/chart/model.ts')
  const { newPiece } = await import('../src/maker/project/pieces.ts')
  const { turn, defend, ok } = await import('./one-act.mjs')
  const d = fresh()
  const p = newPiece('prop-bell', { x: 566, y: 334 }, 'talk')
  p.speech = [{ text: { 'zh-CN': '', ja: '', en: '' }, auto: true, challenge: true }]
  d.pieces = [p]
  const fire = { ...newCue('fire', []), interval: 75, repeat: 8, rule: 'decoration' }
  const a = { ...newCue('mark', [fire], 250), send: { channel: 'B', write: 'on' } }
  const b = newCue('mark', [fire, a], 250)
  d.waves[0].chart = { duration: 980, grid: false, cues: [fire, a, b] }
  const g = new Game(makeGame(d))
  const log = new Journal()
  const times = []
  log.watch = 'mark'
  log.attach(
    g,
    g.scope.fork(),
    () => 14,
    () => times.push(log.stopped.cue),
  )
  assert.ok(g.world.interact('prop-bell'))
  for (let i = 0; i < 6 && !g.battle; i++) g.step(1 / 60, off, ok)
  turn(g, defend, defend)
  const cues = log.recent.filter((r) => r.kind === 'cue')
  assert.deepEqual(
    cues.map((r) => [r.cue, r.wave, r.effect, r.at]),
    [
      [fire.id, 0, 'fire', 0],
      [a.id, 0, 'mark', 250],
      [b.id, 0, 'mark', 250],
    ],
  )
  assert.deepEqual(times, [a.id])
  assert.ok(log.recent.find((r) => r.kind === 'stage' && r.channel === 'B'))
  assert.doesNotThrow(() => JSON.stringify(cues))
  g.events.emit('user:pier.cued', { wave: 0, cue: { id: '<unsafe>' }, result: 'partial' })
  assert.equal(log.recent.filter((r) => r.kind === 'cue').length, 3)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('追踪外观的请求、拦截、生效与释放。只保留核准组件名称和出手当时的角色编号', async () => {
  const { nextRule } = await import('../src/maker/project/tactics.ts')
  const { enlist } = await import('../src/maker/casting.ts')
  const d = fresh()
  enlist(d)
  for (const role of [d, d.foes[0]])
    role.tactics = {
      rules: [{ ...nextRule([], 0), limit: 1, wave: 'rest', look: { target: { readout: 'hp' } } }],
      fallback: 'rest',
    }
  const g = new Game(makeGame(d))
  const b = g.encounter('dusk')
  const log = new Journal()
  const pauses = []
  let frame = 0
  log.watch = 'look'
  log.attach(
    g,
    g.scope,
    () => frame,
    () => pauses.push([log.stopped.result, frame]),
  )
  b.scope.on('user:pier.look', (e) => {
    if (e.target === 'enemy-0') e.data.look.bubble = { size: 20 }
    else e.cancel()
  })
  const turn = () => {
    for (let i = 0; i < 2; i++) assert.ok(b.submit({ kind: 'defend', target: 0 }))
    for (let i = 0; i < 240 && b.stage !== 'command'; i++) {
      frame++
      b.step(1 / 60, off, new Set(['ok']))
    }
    assert.equal(b.stage, 'command')
  }
  turn()
  turn()
  b.scope.emit('user:pier.lookApplied', { battle: b, actor: 'enemy-3', move: 'rule-nine', round: 1 })
  b.scope.emit('user:pier.lookEnded', { battle: { id: 2 } })
  const list = log.recent.filter((n) => n.kind === 'look')
  assert.deepEqual(
    list.map((n) => [n.actor, n.result, n.parts]),
    [
      ['enemy-0', 'request', ['target']],
      ['enemy-0', 'applied', ['target', 'bubble']],
      ['enemy-1', 'request', ['target']],
      ['enemy-1', 'blocked', []],
      ['enemy-0', 'ended', []],
    ],
  )
  assert.deepEqual(
    pauses.map((p) => p[0]),
    ['applied', 'ended'],
  )
  assert.ok(list.every((n) => n.round === 0 && n.move === 'rule-1' && n.battle === 'dusk'))
  assert.doesNotMatch(JSON.stringify(list), /readout|size|enemy-3/)
  assert.deepEqual(g.diagnostics.issues, [])
  b.dispose()
  g.dispose()
})

test('外观插件填错字号时拒绝这一层，并报告招式和字段，下一招照常生效', async () => {
  const { nextRule } = await import('../src/maker/project/tactics.ts')
  const d = fresh()
  d.tactics = {
    rules: [{ ...nextRule([], 0), wave: 'rest', look: { bubble: { size: 21 } } }],
    fallback: 'rest',
  }
  const g = new Game(makeGame(d))
  const b = g.encounter('dusk')
  const log = new Journal()
  log.attach(
    g,
    g.scope,
    () => 0,
    () => {},
  )
  b.scope.on(
    'user:pier.look',
    ({ data }) => {
      data.look.bubble.size = -1
    },
    { once: true },
  )
  for (let n = 0; n < 2; n++) {
    for (let i = 0; i < 2; i++) assert.ok(b.submit({ kind: 'defend', target: 0 }))
    for (let i = 0; i < 240 && b.stage !== 'command'; i++) b.step(1 / 60, off, new Set(['ok']))
    assert.equal(b.stage, 'command')
  }
  assert.deepEqual(
    log.recent.filter((n) => n.kind === 'look').map((n) => n.result),
    ['request', 'fault', 'request', 'applied'],
  )
  assert.equal(g.diagnostics.issues.length, 1)
  const [issue] = g.diagnostics.issues
  assert.equal(issue.code, 'move-look')
  assert.equal(issue.site, 'enemy-0/rule-1')
  assert.equal(issue.message, 'look.bubble.size')
  b.dispose()
  g.dispose()
})

test('独立波次的断点按录像帧号记录。拖动后重新绑定，不重播被跳过的标记', async () => {
  const { newCue } = await import('../src/chart/model.ts')
  const { WaveRun } = await import('../src/engine/index.ts')
  const d = fresh()
  const a = newCue('mark', [], 160)
  const b = newCue('mark', [a], 820)
  d.waves[0].chart = { duration: 1500, grid: false, cues: [a, b] }
  const game = makeGame(d)
  const log = new Journal()
  const pauses = []
  log.watch = 'mark'
  const attach = (run) =>
    log.attach(
      undefined,
      run.arena.scope.fork(),
      () => run.frames + 1,
      () => pauses.push(log.stopped.frame),
    )
  const run = new WaveRun(game, 'dusk', 0)
  attach(run)
  for (let i = 0; i < 240 && !run.done; i++) {
    const before = pauses.length
    run.step()
    if (pauses.length !== before) assert.equal(run.frames, pauses.at(-1))
  }
  assert.equal(pauses.length, 2)
  assert.ok(log.recent.every((r) => r.room === ''))
  const tape = run.tape()
  run.dispose()
  log.clear()
  const seek = WaveRun.replay(game, tape, pauses[0])
  attach(seek)
  for (let i = 0; i < 240 && !seek.done; i++) seek.step()
  assert.equal(seek.verified, true)
  assert.equal(pauses.length, 3)
  assert.equal(pauses[1], pauses[2])
  assert.equal(log.stopped.cue, b.id)
  assert.deepEqual(seek.arena.events.diagnostics.issues, [])
  seek.dispose()
})

test('收到事件和规则成立是两件事。相同条件只采样一次，诊断仍可分别定位，暂停不重入', () => {
  const d = fresh()
  d.id = 'pier-7050431224545412'
  const watch = { type: 'heard', topic: 'msg.灯亮', within: 0, actor: '*' }
  const r = { ...newRule([], 'F'), tests: [watch, { type: 'gate', key: 'G' }] }
  d.logic = [r, { ...r, id: 'again', tests: [watch, { ...watch, actor: '$ally1' }] }]
  const load = () => new Game(makeGame(d))
  const g = load(),
    reference = load(),
    log = new Journal(),
    stops = []
  const f = g.scope.fork()
  log.watch = 'heard'
  log.attach(
    g,
    f,
    () => 17,
    () => stops.push(log.stopped.frame),
  )
  for (const game of [g, reference]) {
    game.scope.emit('user:pier.message', '灯亮', '$ally1')
    game.step(1 / 60, off, off)
  }
  assert.deepEqual(stops, [17])
  const received = log.recent.filter((r) => r.kind === 'heard')
  assert.deepEqual(
    received.map((r) => [r.rule, r.index, r.actor, r.topic]),
    [
      [r.id, 0, '$ally1', 'msg.灯亮'],
      ['again', 0, '$ally1', 'msg.灯亮'],
      ['again', 1, '$ally1', 'msg.灯亮'],
    ],
  )
  assert.deepEqual(
    log.recent.filter((r) => r.kind === 'rule').map((r) => r.rule),
    ['again'],
  )
  assert.match(log.stopped.chain.join(' '), /user:pier.message.*user:pier.heard/)
  assert.deepEqual(g.save(), reference.save())
  const version = log.version
  for (const extra of [{ actor: {} }, { index: 9 }, { topic: '??' }, { within: -1 }, { rule: '<>' }]) {
    g.scope.emit('user:pier.heard', { ...watch, rule: 'again', index: 0, ...extra })
  }
  assert.equal(log.version, version)
  f.dispose()
  assert.equal(g.events.listening('user:pier.heard'), false)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
  reference.dispose()
})
