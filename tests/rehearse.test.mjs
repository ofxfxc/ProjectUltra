import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, Combat, practiceArena } from '../src/engine/index.ts'

const party = [{ name: 'h', hp: 63, skills: [], attack: 23 }]
const enemies = [
  { id: 'a', name: 'a', hp: 12, acts: [] },
  { id: 'b', name: 'b', hp: 20, reserve: true, acts: [] },
]
const waves = [
  () => ({
    duration: 2,
    box: { left: 0, right: 80, top: 0, bottom: 80 },
    pattern: (a) => a.emit({ x: 3, y: 1, dx: 4, dy: 9 }),
  }),
]

test('事件练习完整处理跳过回合的离场、增援、出招与冷却，只有末轮产生弹体', () => {
  const trace = []
  const spec = {
    enemies,
    waves,
    scenarios: [
      { name: 'later', reactive: true, turns: [{ commands: [{ kind: 'attack', target: 0 }] }, {}] },
    ],
    setup(b) {
      b.scope.on('enemy:leave', ({ target }) => {
        trace.push('leave' + target)
        b.lineup.request({ enemy: { enter: ['b'] } })
      })
      b.scope.on('enemy:enter', ({ target }) => trace.push('enter' + target))
      b.scope.on('enemy:intent', ({ target }) => trace.push('move' + target))
      b.scope.on('battle:round', ({ data }) => trace.push(data.round))
      b.scope.on('arena:create', () => trace.push('shoot'))
    },
  }
  const b = new Encounter(spec, party)
  const a = b.rehearse(1)
  assert.deepEqual(trace, ['entera', 0, 'leavea', 'enterb', 'moveb', 1, 'moveb', 'shoot'])
  a.update(0.05, new Set())
  assert.ok(a.bullets.length)
  assert.ok(a.bullets.every((b) => b.source === 1))
  assert.throws(() => b.rehearse(1), /新遭遇/)
  assert.throws(() => practiceArena(spec, new Combat(party, enemies), 1), /rehearse/)
  b.dispose()
  assert.ok(a.scope.disposed)
})
test('练习可显式声明换阵，纯模型与事件模式生成相同的目标编队，后者允许脚本拦截', () => {
  const turn = { lineup: { enemy: { enter: ['b'], withdraw: ['a'] } } }
  const spec = {
    waves,
    enemies,
    scenarios: [
      { name: 'direct', turns: [turn] },
      { name: 'event', reactive: true, turns: [turn] },
    ],
  }
  const direct = practiceArena(spec, new Combat(party, enemies), 1)
  const b = new Encounter(spec, party)
  for (const a of [direct, b.rehearse(2)]) {
    a.update(0.05, new Set())
    assert.ok(a.bullets.length)
    assert.ok(a.bullets.every((b) => b.source === 1))
  }
  const deny = new Encounter(spec, party)
  deny.scope.on('lineup:before', (e) => e.cancel())
  assert.throws(() => deny.rehearse(2), /换阵未完成/)
  const story = new Encounter(spec, party, [], undefined, undefined, undefined, { story: true })
  assert.throws(() => story.rehearse(1), /独立/)
})
