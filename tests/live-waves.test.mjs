/** @file 把练习录像送进连续进行的 Encounter。只有战斗框展开后的有效帧会消耗输入。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, WaveRun, practiceName, topActivity } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import demos from '../src/example/demos.json' with { type: 'json' }

const dt = 1 / 60,
  none = new Set(),
  ok = new Set(['ok'])
const attacks = [0, 0, 0, 0, 0, 0]
const chorus = [1, 0, 3]
const release = (target) => [1, target, 0, 1, target, 0, 'mercy', 'spare', target]
const exchanges = [
  ['post', [[0], [1]]],
  ['post', [[0, [1, 0, 2]], [4], [3, [1, 1, 2, 4, 1]]]],
  ['post', [[0, [1, 0, 2]], [4], [2, [1, 0, 0, 1, 0, 0, 4, 0]]]],
  ['relay', [[4], [5]]],
  ['relay', [[0, release(1)], [2]]],
  ['relay', [[1, release(0)], [3]]],
  ['warden', [[0, attacks], [1, attacks], [2], [3], [4]]],
  ['moth', [[0], [1], [2]]],
  ['snip', [[0], [1], [2]]],
  ['shift', [[3], [4], [2, [1, 1, 2, 4, 1]], [0], [1]]],
  ['twins', [[2], [0, [1, 1, 0, 4, 1]]]],
  ['twins', [[2], [1, [1, 0, 0, 4, 0]]]],
  ['maestro', [[0], [1], [2, chorus], [4], [5], [3], [10, chorus], [8], [9], [11], [6], [7]]],
  ['angler', [[0, [1, 0, 1, 1, 0, 1, 1, 0, 1]], [1, chorus], [2]]],
]

function begin(b, choices) {
  function choose(id) {
    const index = b.options.findIndex(
      (option) => (typeof id === 'string' ? option.key : option.id) === id && !option.disabled,
    )
    assert.ok(index >= 0, [b.stage, id, b.options.map((o) => o.text)].join(' '))
    b.choose(index)
    for (let i = 0; i < 180 && topActivity(b.events); i++) b.step(dt, none, none)
  }
  for (const id of choices) choose(id)
  for (let i = 0; i < 3 && b.stage === 'command'; i++) choose(5)
  for (let frame = 0; frame < 240 && b.stage === 'timing'; frame++)
    b.step(dt, none, b.timing.time + dt >= b.timing.next.at ? ok : none)
  assert.equal(b.stage, 'log')
  b.step(dt, none, ok)
  for (let frame = 0; frame < 90 && b.stage === 'speech'; frame++) b.step(dt, none, ok)
  assert.equal(b.stage, 'wave')
  for (let frame = 0; frame < 60 && b.waveFrame.phase === 'enter'; frame++) b.step(dt, none, none)
  assert.equal(b.waveFrame.phase, 'active')
}

// 练习里的单一发射者没有指定队员，比较实际判定时跳过 target 和 source。
const events = (arena) => arena.contacts.map(({ kind, id, time, amount }) => [kind, id, time, amount])
function follow(b, clip) {
  const name = practiceName(b.spec, clip.wave)
  const run = WaveRun.replay(project, clip)
  const arena = b.arena
  while (run.step()) {
    const { held, pointer } = run.lastInput
    assert.equal(b.waveFrame?.phase, 'active', name + ' / ' + run.frames)
    b.step(dt, held, none, pointer)
    assert.deepEqual(events(arena), events(run.arena), name + ' / ' + run.frames)
  }
  assert.ok(run.verified)
  assert.equal(arena.remaining, 0, name)
  for (let frame = 0; frame < 60 && b.stage === 'wave'; frame++) b.step(dt, none, none)
  assert.equal(b.stage, 'command')
  assert.equal(b.lastWave.counts.hit, 0)
  assert.equal(b.lastWave.tp, clip.result.tp)
  assert.equal(b.lastWave.emitted, clip.result.emitted)
  assert.ok(b.lastWave.damage.every((d) => d === 0))
}

test('连续对战覆盖全部示范。同一组输入经过出招、对白、转场和双敌合击后逐帧判定一致', () => {
  const used = new Set()
  for (const [id, turns] of exchanges) {
    const b = new Game(project).encounter(id)
    for (const [wave, choices = []] of turns) {
      begin(b, choices)
      const clip = demos.find((t) => t.encounter === id && t.wave === wave)
      assert.ok(clip, id + ' / ' + wave)
      if (id === 'warden' && wave === 4) assert.equal(b.combat.enemies[0].hp, 72)
      if (id === 'shift' && wave >= 3)
        assert.deepEqual(
          b.intents.map((i) => i.wave),
          wave === 3 ? [0, 1] : [1, 0],
        )
      if (id === 'twins') assert.equal(b.intents.length, wave === 2 ? 2 : 1)
      follow(b, clip)
      used.add(clip)
    }
  }
  assert.equal(used.size, demos.length)
})
