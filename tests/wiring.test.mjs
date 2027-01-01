/** @file 同一通道从房间、敌人结算或美术帧写入时，检查器与模板分配器必须看到相同的连接。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { dayOff } from '../src/maker/examples/holiday.ts'
import { expandActs } from '../src/maker/project/act-set.ts'
import { fresh } from '../src/maker/defaults.ts'
import { newRule } from '../src/maker/project/logic/model.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { nextRule } from '../src/maker/project/tactics.ts'
import { blankGround } from '../src/maker/project/ground.ts'
import { spareWire } from '../src/maker/editor/court.ts'
import { wiring, activeOutput, occupied } from '../src/maker/editor/wiring/catalog.ts'

test('行动用稳定编号参与反查，保留正反条件，内建结局不占通道', () => {
  const d = fresh()
  d.actSet = expandActs(d)
  d.actSet.actions[1].tests = [{ key: 'F', off: true }, { key: 'done' }, { key: 'D' }]
  d.actSet.actions.reverse()
  const w = wiring(d)
  const at = { kind: 'act', foe: 'enemy-0', index: 2 }
  assert.deepEqual(w.F.inputs, [{ key: 'F', at, match: false, inactive: false }])
  assert.deepEqual(w.D.inputs, [{ key: 'D', at, match: true, inactive: false }])
  assert.equal(occupied(w.F), true)
  assert.equal(w.done, undefined)
})
test('同一份索引看见机关、对话、楼层、机位、战果和物件之间的依赖', () => {
  const d = dayOff()
  const w = wiring(d)
  assert.deepEqual(
    w.J.outputs.map((p) => p.at),
    [{ kind: 'payout', battle: 'dusk', foe: 'enemy-0', ending: 'safe' }],
  )
  assert.ok(w.J.inputs.some((p) => p.at.id === 'prop-windoff' && p.at.kind === 'visible'))
  assert.ok(w.J.inputs.some((p) => p.at.kind === 'speech' && p.at.room === 'room-free'))
  assert.deepEqual(
    w.H.outputs.map((p) => [p.at.answer, p.write]),
    [
      [0, 'on'],
      [1, 'off'],
    ],
  )
  assert.ok(w.F.inputs.some((p) => p.at.kind === 'lens' && p.at.id === 'shadow'))
  assert.ok(w.E.inputs.some((p) => p.at.kind === 'pose'))
  assert.ok(w.E.inputs.some((p) => p.at.kind === 'floor'))
  assert.equal(w.E.inputs.find((p) => p.at.kind === 'logic').match, false)
  assert.deepEqual(
    w.C.outputs.map((p) => p.phase),
    ['enter', 'leave'],
  )
  assert.equal(w.D.inputs.find((p) => p.at.kind === 'visible' && p.at.id === 'prop-up').match, true)
  assert.ok(w.E.outputs.some((p) => p.at.kind === 'logic' && p.at.room === 'room-span'))
  for (const [key, row] of Object.entries(w)) {
    if (key === 'O') assert.ok(!occupied(row))
    else assert.ok(activeOutput(row), key)
  }
  assert.equal(spareWire(d), 'O')
  d.channelNames.O = { en: 'Reserved', 'zh-CN': '', ja: '' }
  assert.equal(spareWire(d), undefined)
})
test('没有接线或被停用时仍保留编辑位置，启用后才算作写入来源', () => {
  const d = fresh()
  const r = newRule([], 'H')
  d.logic = [r]
  r.enabled = false
  assert.ok(!activeOutput(wiring(d).H))
  assert.equal(spareWire(d), 'G')
  r.enabled = true
  r.actions.push({ type: 'call', phase: 'enter', actor: 'prop-hidden' })
  assert.ok(!activeOutput(wiring(d).H))
  d.pieces = [newPiece('prop-hidden', { x: 300, y: 200 }, 'talk')]
  assert.ok(activeOutput(wiring(d).H))
})
test('美术输出、选招、跨场次结算和地面编辑均能反查，保留重复操作', () => {
  const d = fresh()
  const test = nextRule([], 0)
  test.tests = [{ fact: 'wireD', op: 'eq', value: 1 }]
  test.send = { channel: 'B', write: 'toggle' }
  d.tactics = { rules: [test], fallback: 0 }
  const signal = { channel: 'D', write: 'on' }
  d.lineups = [
    {
      id: 'dusk',
      actors: ['enemy-0'],
      settlement: { won: { signal } },
      payouts: { 'enemy-1': { safe: { signal: { channel: 'E', write: 'on' } } } },
    },
  ]
  d.art = {
    bindings: {
      'npc/prop-a': {
        routes: [
          {
            input: 'switch/A/on',
            until: 'switch/B/off',
            outputs: [
              { signal: 'switch/C/toggle' },
              { signal: 'switch/C/toggle' },
              { signal: 'sound/step' },
            ],
          },
        ],
      },
    },
  }
  d.map.ground = blankGround()
  d.map.ground.plates.push({ cell: 7, channel: 'A', write: 'on', edge: 'enter' })
  d.climate = [{ when: 'C' }]
  const w = wiring(d)
  assert.equal(w.A.inputs[0].at.kind, 'motion')
  assert.equal(w.A.outputs[0].at.cell, 7)
  assert.equal(w.B.inputs[0].at.kind, 'motion')
  assert.equal(w.B.outputs[0].at.kind, 'tactics')
  assert.equal(w.C.outputs.length, 2)
  assert.equal(w.C.inputs[0].at.kind, 'climate')
  assert.equal(w.D.inputs[0].at.kind, 'tactics')
  assert.deepEqual(w.D.inputs[0].match, { op: 'eq', value: 1 })
  assert.ok(activeOutput(w.D))
  assert.ok(!activeOutput(w.E) && occupied(w.E))
})

test('弹幕标记按稳定轨道 ID 寻址，禁用、零概率、定时超寿命和跨越波尾的上游都不作有效来源', async () => {
  const { newCue } = await import('../src/chart/model.ts')
  const { cause } = await import('../src/maker/editor/chart/sketch.ts')
  const d = fresh()
  const root = { ...newCue('fire', []), at: 320, life: 1700 }
  const child = { ...newCue('fire', [root]), when: cause(root.id), repeat: 1, count: 1 }
  const mark = {
    ...newCue('mark', [root, child]),
    send: { channel: 'H', write: 'toggle' },
    when: cause(child.id),
  }
  d.waves[0].chart = { grid: false, duration: 2500, cues: [mark, child, root] }
  assert.deepEqual(wiring(d).H.outputs, [
    { key: 'H', write: 'toggle', inactive: false, at: { kind: 'chart', wave: 0, id: mark.id } },
  ])
  assert.equal(spareWire(d), 'G')
  const live = () => activeOutput(wiring(d).H)
  root.enabled = false
  assert.equal(live(), false)
  assert.equal(spareWire(d), 'G')
  root.enabled = true
  child.chance = 0
  assert.equal(live(), false)
  child.chance = 5
  child.when.age = 1701
  assert.equal(live(), false)
  child.when.age = 600
  mark.at = 1100
  assert.equal(live(), false)
  mark.at = 400
  assert.equal(live(), true)
})
