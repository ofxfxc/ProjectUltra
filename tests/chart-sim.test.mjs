/** @file 按实际接触回到编曲台。录像快进、逐帧播放与无画布执行结果必须相同。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/maker/defaults.ts'
import { newCue } from '../src/maker/project/chart/model.ts'
import { Simulator } from '../src/maker/editor/chart/sim.ts'
import { sketch, sketches } from '../src/maker/editor/chart/sketch.ts'
import { inspectTake } from '../src/maker/recording.ts'
const quiet = () => assert.fail('静音定位不应发声')
const capture = (sim) => ({ summary: sim.run.result, events: Array.from(sim.events.entries()) })

for (const name of sketches)
  test('试躲、可中断定位、重录、保留输入重算 · ' + name, () => {
    const d = fresh(),
      chart = sketch(name)
    d.waves[0].chart = chart
    const sim = new Simulator(d, 0, chart, quiet)
    const held = new Set(['right'])
    let checkpoint
    while (!sim.done) {
      const n = sim.frame
      sim.next(
        false,
        n < 18
          ? { held }
          : {
              held: new Set(),
              pointer: { x: 400 + Math.floor(Math.cos(n / 18) * 26), y: 137 + (n % 23) },
            },
      )
      if (sim.frame === 45) checkpoint = capture(sim)
    }
    const end = capture(sim)
    const tape = sim.run.tape()
    assert.ok(tape)
    assert.notEqual(inspectTake(d, 0, tape)?.status, undefined)
    const other = new Simulator(d, 0, chart, quiet, tape)
    assert.ok(other.recorded)
    assert.ok(other.seek(tape.frames))
    assert.deepEqual(capture(other), end)
    for (const unit of [sim, other]) {
      let count = 0
      assert.equal(
        unit.seek(45, () => ++count >= 3),
        false,
      )
      assert.equal(unit.frame, 3)
      assert.equal(unit.seek(45), true)
      assert.deepEqual(capture(unit), checkpoint)
      assert.ok(unit.seek(tape.frames))
      assert.deepEqual(capture(unit), end)
      unit.reset(structuredClone(chart))
      assert.ok(unit.seek(tape.frames))
      assert.deepEqual(capture(unit), end)
    }
    sim.seek(25)
    sim.next(false, { held: new Set(['left']) })
    const take = sim.run.tape()
    other.reset(chart, true)
    assert.equal(other.recorded, false)
    sim.seek(0)
    sim.seek(26)
    assert.deepEqual(sim.run.tape(), take)
    sim.dispose()
    other.dispose()
  })

test('拖动跳过音效，恢复播放只听到后续音效。反应点保留真实位置和次数', () => {
  const fire = { ...newCue('fire', []), count: 1, repeat: 1, warning: 0, speed: 120, rule: 'decoration' }
  const signal = {
    ...newCue('mark', [fire]),
    when: { from: fire.id, on: 'age', age: 200, limit: 1, consume: false },
  }
  const after = { ...newCue('mark', [fire, signal], 600), sound: 'door' }
  const chart = { duration: 1100, grid: false, cues: [fire, signal, after] }
  const log = []
  const sim = new Simulator(fresh(), 0, chart, (c) => log.push([sim.frame, c.sound]))
  sim.seek(30)
  assert.equal(sim.events.get(signal.id).count, 1)
  assert.equal(sim.events.get(signal.id).impact.x, 384)
  assert.equal(sim.events.get(signal.id).impact.y, 64)
  while (!sim.done) sim.next(true)
  assert.deepEqual(log, [[36, 'door']])
  sim.seek(0)
  assert.equal(sim.events.size, 0)
  sim.seek(1100)
  assert.deepEqual(log, [[36, 'door']])
  sim.dispose()
})
