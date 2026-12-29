import test from 'node:test'
import assert from 'node:assert/strict'
import { Arena, Game, Cutscene, ring, sequence, typeset } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const box = { left: 0, top: 0, right: 300, bottom: 300 }
const empty = new Set()

test('字素、声线、彩色文本、停顿与复位可组合', () => {
  const glyphs = typeset('你{voice:3}{color:#aAbB33}{speed:5}e\u0301{wait:0.5}{reset}🌘。好', 10, 1)
  assert.deepEqual(
    glyphs.map((g) => g.value),
    ['你', 'e\u0301', '🌘', '。', '好'],
  )
  assert.deepEqual(
    glyphs.map((g) => Math.round(g.time * 10)),
    [0, 1, 8, 9, 13],
  )
  assert.deepEqual(
    glyphs.map((g) => g.voice),
    [1, 3, 1, 1, 1],
  )
  assert.deepEqual(
    glyphs.map((g) => g.color),
    ['#fff', '#aAbB33', '#fff', '#fff', '#fff'],
  )
  for (const bad of ['{speed:x}', '{wait:no}', '{color:red}', '{voice:-1}', '{extra}'])
    assert.equal(
      typeset(bad)
        .map((g) => g.value)
        .join(''),
      bad,
    )
})

test('多轨演出分层重绘，事件仅按时间顺序触发一次，跳过不补播放', () => {
  const order = []
  const track = (name, at) => ({
    at,
    duration: 1,
    enter: () => order.push(name),
    draw: (frame, f) => frame.push([name, f]),
  })
  const scene = new Cutscene(track('字幕', 0.5), track('底图', 0), track('人物', 0.25), track('声音', 1))
  scene.update(0)
  scene.update(0.75)
  assert.deepEqual(order, ['底图', '人物', '字幕'])
  for (let i = 0; i < 2; i++) {
    const frame = []
    scene.draw(frame)
    assert.deepEqual(frame, [
      ['字幕', 0.25],
      ['底图', 0.75],
      ['人物', 0.5],
    ])
  }
  scene.skip()
  scene.update(2)
  assert.ok(scene.done)
  assert.equal(order.length, 3)
  assert.throws(() => scene.update(-1), RangeError)
  assert.throws(() => new Cutscene(track('无效', -1)), RangeError)
})

test('同一发射序列跨多个战场复用，在不同刷新率下发射次数与角度一致', () => {
  const pattern = sequence(
    { at: 0, interval: 0.1, repeat: 4, fire: (a, i) => ring(a, 45, 40, 15, 6, (Math.PI * i) / 4, 2) },
    { at: 0, fire: (a) => a.emit({ x: 60, y: 60, dx: 0, dy: 0, kind: 'last' }) },
  )
  const run = (hz) => {
    const arena = new Arena({ box, duration: 0.5, pattern })
    for (let i = 0; i < hz / 2; i++) arena.update(1 / hz, empty)
    return arena.bullets
  }
  const list = run(30)
  assert.deepEqual(list, run(144))
  assert.equal(list.length, 17)
  assert.equal(list[4].kind, 'last')
  assert.ok(Math.abs(list[0].dx + 7.5) < 1e-7)
  for (const interval of [0, -1, NaN, Infinity])
    assert.throws(() => sequence({ at: 0, interval, fire() {} }), RangeError)
  assert.throws(() => sequence({ at: 0, repeat: 2, fire() {} }), RangeError)
  assert.throws(() => ring(new Arena({ box, duration: 1 }), 1, 1, 3, 3, 1, 3), RangeError)
})

test('每位攻击者独立判定，超时不扣血，精准输入按攻击力结算', () => {
  const battle = new Game(project).encounter('warden')
  const before = battle.combat.enemies[0].hp
  for (let i = 0; i < 3; i++) {
    battle.choose(0)
    battle.choose(0)
  }
  assert.equal(battle.stage, 'timing')
  battle.step(1.31, empty, empty)
  battle.step(1.3 * 0.75, empty, new Set(['ok']))
  battle.step(1.31, empty, empty)
  assert.deepEqual(battle.lastQuality, [0, 1, 0])
  assert.equal(battle.combat.enemies[0].hp, before - project.heroes[1].attack)
})
