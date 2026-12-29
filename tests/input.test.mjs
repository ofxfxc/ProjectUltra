import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gamepadActions, padDirection, MenuRepeat, Game } from '../src/engine/index.ts'
import { Practice } from '../src/player/practice.ts'
import { project } from '../src/example/project.ts'
const none = new Set()
const keys = (...ks) => new Set(ks)

test('标准手柄左右摇杆死区有回差，按键与另一只手柄合并且断开时释放', () => {
  const pad = (x, y, ...buttons) => ({
    mapping: 'standard',
    axes: [x, y],
    connected: true,
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: buttons.includes(i) })),
  })
  const read = (p, prev = none) => gamepadActions(p, prev)
  assert.deepEqual(read([pad(0.43, 0)]), none)
  const held = read([null, pad(0.93, -0.85, 0, 1), pad(0, 0, 9)])
  assert.deepEqual(held, keys('right', 'up', 'ok', 'back', 'pause'))
  assert.deepEqual(read([pad(0.42, 0, 12)], held), keys('up', 'right'))
  assert.deepEqual(read([pad(0.22, 0)], held), none)
  assert.deepEqual(read([{ ...pad(1, 0), connected: false }]), none)
  assert.deepEqual(read([{ ...pad(1, 0), mapping: '' }]), none)
})
test('方向盘中央停步、八向滑动和越界容错', () => {
  assert.deepEqual(padDirection(0.1, -0.06), { x: undefined, y: undefined })
  assert.deepEqual(padDirection(-0.8, -0.6), { x: 'left', y: 'up' })
  assert.deepEqual(padDirection(0.7, 0.25), { x: 'right', y: undefined })
  assert.deepEqual(padDirection(0.95, 3.1), { x: undefined, y: 'down' })
})
test('仅重复方向键。松开、重新按下或退出菜单会清空计时', () => {
  const repeat = new MenuRepeat()
  const held = keys('right', 'ok')
  const sample = (dt, keys, press = new Set()) => {
    repeat.step(dt, keys, press)
    return press
  }
  assert.deepEqual(sample(0.25, held), none)
  assert.deepEqual(sample(0.1, held), keys('right'))
  assert.deepEqual(sample(0.12, held), keys('right'))
  sample(0.016, none)
  assert.deepEqual(sample(0.2, held), none)
  repeat.clear()
  assert.deepEqual(sample(0.22, held), none)
})
test('练习长按 X 慢移，短按切换，暂停取消尚未松开的短按', () => {
  const p = new Practice(() => new Game(project).encounter('maestro'))
  const x = keys('back')
  p.step(0.19, x, x)
  p.step(0.15, x, none)
  p.step(0.01, none, none)
  assert.equal(p.index, 0)
  p.step(0.06, x, x)
  p.step(0.01, none, none)
  assert.equal(p.index, 1)
  p.step(0.06, x, x)
  p.cancelInput()
  p.step(0.02, none, none)
  assert.equal(p.index, 1)
  p.step(0.01, none, keys('previous'))
  assert.equal(p.index, 0)
  p.step(0.01, none, keys('previous'))
  assert.equal(p.index, project.encounters.maestro.waves.length - 1)
})

test('连续重开联合练习时从新战斗准备，不把上一轮选令、生命与回合写回剧情', () => {
  const world = new Game(project)
  const before = world.save()
  const practice = new Practice(() => world.encounter('warden'))
  const sent = []
  for (let i = 0; i < 3; i++) {
    practice.cycle(i === 0 ? -1 : 0)
    assert.equal(practice.index, 4)
    const arena = practice.arena
    while (arena.remaining) practice.step(1 / 60, none, none)
    sent.push(arena.emitted)
  }
  assert.deepEqual(sent, [115, 115, 115])
  assert.deepEqual(world.save(), before)
  practice.cycle(1)
  assert.equal(practice.index, 0)
})
