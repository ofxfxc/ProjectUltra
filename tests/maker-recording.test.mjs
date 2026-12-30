/** @file 创作页只信任本地环境重新跑出的结果。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { WaveRun } from '../src/engine/index.ts'
import { reviewWave } from '../src/author/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { eighthBell } from '../src/maker/examples/bell.ts'
import { demonstration } from '../src/maker/example.ts'
import { routeFile, recordingFile, recordingLimit, Takes, inspectTake } from '../src/maker/recording.ts'

test('无伤录像、带命中录像、未完成片段均可往返。用官方工具复核作者导出的原生按键', () => {
  const d = eighthBell()
  const p = makeGame(d)
  const source = demonstration(p, 0, d.waves[0])
  const take = inspectTake(d, 0, { ...source, code: 'abandoned', extra: { private: true } })
  assert.equal(take.status, 'clear')
  for (const kind of ['pickup', 'heal', 'graze']) assert.ok(take.cues.some((c) => c.kind === kind))
  const json = recordingFile(take)
  assert.ok(!/abandoned|private|lines/.test(json))
  assert.deepEqual(inspectTake(d, 0, JSON.parse(json)), take)
  const report = reviewWave(p, JSON.parse(json))
  assert.ok(report.complete && report.verified && report.actual.hits === 0)
  const r = new WaveRun(p, 'dusk', 0)
  r.step()
  assert.equal(inspectTake(d, 0, r.tape()).status, 'clip')
  while (r.step()) {}
  const attempt = inspectTake(d, 0, r.tape())
  assert.equal(attempt.status, 'hit')
  const cue = attempt.cues.find((m) => m.kind === 'hit')
  assert.ok(cue.frame > 0)
  const frame = WaveRun.replay(p, attempt.tape, cue.frame)
  assert.ok(frame.arena.contacts.some((c) => c.id === cue.id && c.kind === 'hit'))
  frame.dispose()
  r.dispose()
})

test('修改弹速或伤害后隐藏旧录像。撤销、改文案、切换语言可以找回。别的工程不能串用', () => {
  const d = fresh(),
    p = makeGame(d)
  const bank = new Takes()
  const tape = demonstration(p, 0, d.waves[0])
  const take = inspectTake(d, 0, tape)
  bank.keep(take)
  const json = JSON.parse(recordingFile(take))
  d.waves[0].damage++
  assert.equal(bank.get(d, 0), undefined)
  // 改动伤害对无伤的结束摘要没有影响，仍须按谱面识别。
  assert.equal(inspectTake(d, 0, json), 'record.changed')
  d.waves[0].damage--
  d.locale = 'ja'
  d.lines.ja.title = '旅立ち'
  assert.equal(bank.get(d, 0), take)
  const other = fresh()
  assert.equal(bank.get(other, 0), undefined)
  assert.equal(inspectTake(other, 0, json), 'record.foreign')
  assert.equal(inspectTake(d, 1, json), 'record.foreign')
  assert.equal(inspectTake(d, 0, { ...json, result: { ...json.result, hits: 999 } }), 'record.drift')
  for (const bad of [null, '', {}, false, { ...json, frames: 1025 }, { ...json, runs: [[5, 10000]] }]) {
    assert.equal(inspectTake(d, 0, bad), 'record.invalid')
  }
  bank.remove(d, 0)
  assert.equal(bank.get(d, 0), undefined)
})

test('最大时长谱面每帧使用不同指针位置也不超出导入限制', () => {
  const d = fresh()
  Object.assign(d.waves[0], { speed: 80, beat: 1250, tilt: 15, columns: Array(8).fill('........') })
  const p = makeGame(d),
    r = new WaveRun(p, 'dusk', 0)
  while (r.step(undefined, { x: 300 + r.frames / 137, y: 130 + r.frames / 2222 })) {}
  const take = inspectTake(d, 0, r.tape())
  assert.equal(take.status, 'clear')
  assert.ok(take.tape.runs.length > 700)
  assert.ok(Buffer.byteLength(recordingFile(take)) <= recordingLimit)
  r.dispose()
})

test('谱面坐标从实际弹体读取。分裂和发射前的空格不会打乱净化、拾取或举盾方向', () => {
  const d = eighthBell(),
    p = makeGame(d)
  const cells = (i) => inspectTake(d, i, demonstration(p, i, d.waves[i])).cues
  assert.deepEqual(
    cells(0).map((c) => c.cell),
    [26, 29, 31, 39],
  )
  assert.deepEqual(
    cells(1).map((c) => c.cell),
    [0, 9, 18, 27, 36, 45, 54, 63],
  )
  const light = cells(2)
  assert.ok(light.some((c) => c.kind === 'purify'))
  assert.deepEqual(
    light.filter((c) => c.kind === 'pickup').map((c) => c.cell),
    [30, 38],
  )
  // 光照净化会在两列之间生成额外弹体，因此不能按发射 ID 顺序去数格子。
  assert.ok(light.at(-1).id > d.waves[2].columns.join('').replaceAll('.', '').length)
})

test('一分钟时间轴可完整录制。擦弹保留轨道来源，重命名不泄露备注，不同触发拒绝错配', async () => {
  const { newCue } = await import('../src/chart/model.ts')
  const d = fresh()
  const f = {
    ...newCue('fire', []),
    title: '幕后的提示',
    x: 56,
    y: 50,
    speed: 0,
    size: 10,
    repeat: 1,
    count: 1,
    warning: 0,
    life: 100,
  }
  const marker = { ...newCue('mark', [f]), at: 55000, sound: 'none' }
  d.waves[0].chart = { grid: false, duration: 60000, cues: [f, marker] }
  const game = makeGame(d)
  const run = new WaveRun(game, 'dusk', 0)
  for (let i = 0; i < 3600 && !run.done; i++)
    run.step(new Set(), { x: 384 + Math.sin(i) * 0.01, y: 136 + Math.cos(i) * 0.01 })
  assert.ok(run.done)
  assert.ok(run.frames > 3500)
  const take = inspectTake(d, 0, run.tape())
  assert.equal(take.status, 'clear')
  assert.equal(take.cues[0].cue, f.id)
  const raw = recordingFile(take)
  assert.ok(Buffer.byteLength(raw) <= recordingLimit)
  assert.doesNotMatch(raw, /幕后的提示/)
  f.title = '改名'
  assert.deepEqual(inspectTake(d, 0, JSON.parse(raw)), take)
  f.count++
  assert.equal(inspectTake(d, 0, JSON.parse(raw)), 'record.changed')
  run.dispose()
})

test('跨作品路线必须带相同弹谱、有效的按键和可复现的结果。保存后重新绑定本地作品', () => {
  const d = fresh(),
    p = makeGame(d)
  const take = inspectTake(d, 0, demonstration(p, 0, d.waves[0]))
  const json = routeFile(d.waves[0], take)
  assert.ok(!json.includes(d.id))
  const shared = JSON.parse(json)
  assert.equal(shared.format, 'ultra.route/1')
  for (const k of ['project', 'encounter', 'wave']) assert.equal(k in shared, false)
  const local = fresh('en')
  local.waves.push(structuredClone(d.waves[0]))
  const copy = inspectTake(local, 1, shared)
  assert.equal(copy.status, take.status)
  assert.deepEqual(copy.cues, take.cues)
  assert.equal(copy.tape.project, local.id)
  assert.equal(copy.tape.wave, 1)
  assert.deepEqual(inspectTake(local, 1, JSON.parse(recordingFile(copy))), copy)
  assert.equal(inspectTake(d, 0, JSON.parse(recordingFile(copy))), 'record.foreign')
  for (const change of [
    { notation: null },
    { runs: [] },
    { frames: Infinity },
    { frames: 3601 },
    { result: null },
  ]) {
    assert.equal(inspectTake(local, 1, { ...shared, ...change }), 'record.invalid')
  }
  assert.equal(
    inspectTake(local, 1, { ...shared, result: { ...shared.result, hits: 999 } }),
    'record.drift',
  )
  local.waves[1].damage++
  assert.equal(inspectTake(local, 1, shared), 'record.changed')
  assert.throws(() => routeFile(local.waves[1], take), /changed/)
})
