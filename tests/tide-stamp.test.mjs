/** @file 退件戳自身控制攻击组件，退场后清理。每次都通过 Encounter 完成实际计划和时序。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { styles } from '../src/player/index.ts'
import { project } from '../src/example/project.ts'

function delivery() {
  const game = new Game(project)
  const b = game.encounter('post')
  const step = (dt = 0, confirm = false) => b.step(dt, new Set(), new Set(confirm ? ['ok'] : []))
  const cast = (change) => {
    const r = b.lineup.request({ enemy: change })
    step()
    assert.equal(r.status, 'applied')
  }
  const track = (index = 0) =>
    styles.strike.resolve(b.events, {}, { battle: b, index, time: b.timing?.time ?? 0, active: true })
  const send = (target) => {
    assert.ok(b.submit({ kind: 'attack', target }))
    for (let i = 0; i < 2; i++) assert.ok(b.submit({ kind: 'defend', target: 0 }))
  }
  const read = () => {
    for (let i = 0; i < 6 && b.stage === 'log'; i++) step(0.15, true)
    return b.intents.find((v) => v.source === 1)?.lines?.[0]?.text
  }
  return { game, b, step, cast, track, send, read }
}
test('退件戳在场时改变选令后的节拍和轨道，离场自动恢复，重复上场只有一份效果', () => {
  const { game, b, step, cast, track, send } = delivery()
  assert.deepEqual(track(), {})
  for (let i = 0; i < 3; i++) {
    cast({ enter: ['return'] })
    assert.equal(track().reverse, true)
    assert.equal(track(1).reverse, false)
    cast({ withdraw: ['return'] })
    assert.deepEqual(track(), {})
  }
  send(0)
  assert.ok(b.timing.early >= 1)
  step(0.01, true)
  assert.equal(b.stage, 'log')
  assert.deepEqual(game.diagnostics.issues, [])
  game.dispose()
})
test('过早时轨道短暂变色。敌人下一次说话会区分过早、准确命中自己和普通攻击', () => {
  for (const [target, early, key] of [
    [1, false, 'exact'],
    [0, true, 'dry'],
    [0, false, 'deny'],
  ]) {
    const { game, b, step, cast, track, send, read } = delivery()
    cast({ enter: ['return'] })
    send(target)
    assert.equal(b.timing.early, 0.53)
    step(0.04, early)
    assert.equal(track().empty, early ? '#6e1533' : undefined)
    step(0.14)
    assert.equal(track().empty, undefined)
    step(b.timing.next.at - b.timing.time, true)
    assert.equal(read(), '@tide.' + key)
    assert.deepEqual(game.diagnostics.issues, [])
    game.dispose()
  }
})
