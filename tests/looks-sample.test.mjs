import test from 'node:test'
import assert from 'node:assert/strict'
import { targetReadout, tensionReadout } from '../src/engine/index.ts'
import { styles } from '../src/player/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { nextRule } from '../src/maker/project/tactics.ts'
import { LookSample } from '../src/maker/editor/sample.ts'

test('四个取景点使用独立试战，预览与对照均不改变剧本', () => {
  const d = fresh()
  d.look = { gauge: { width: 36 } }
  const before = structuredClone(d)
  const view = new LookSample()
  for (const tp of [0, 16, 77, 100]) {
    view.at.gauge = tp
    const b = view.inspect(d, (b) => {
      assert.equal(b.stage, 'detail')
      const v = tensionReadout(b)
      assert.equal(v.total, tp)
      assert.equal(v.cost, 16)
      assert.equal(styles.gauge.resolve(b.events, { width: 26 }, { battle: b }).width, 36)
      return b
    })
    assert.ok(b.scope.disposed)
  }
  view.part = 'target'
  for (const mercy of [0, 49, 80, 100]) {
    view.at.target = mercy
    for (const remaining of [1, Math.floor(d.hp / 2), Math.floor(d.hp / 2) + 1, d.hp, undefined]) {
      for (const tired of [false, true]) {
        view.remaining = remaining
        view.tired = tired
        view.inspect(d, (b) => {
          const info = targetReadout(b)
          assert.equal(info.mercy, mercy)
          assert.equal(info.hp, remaining ?? d.hp)
          assert.equal(info.tired, tired || info.hp <= d.hp / 2)
        })
      }
    }
  }
  view.part = 'strike'
  view.at.strike = 100
  view.inspect(d, (b) => {
    assert.equal(b.stage, 'timing')
    assert.equal(b.timing.time, b.timing.lead)
    assert.equal(b.timing.lanes.length, 2)
  })
  view.part = 'bubble'
  view.plain = true
  view.inspect(d, (b) => {
    assert.equal(b.stage, 'speech')
    assert.equal(b.speech.full, d.lines[d.locale].taunt)
    assert.equal(styles.gauge.resolve(b.events, { width: 26 }, { battle: b }).width, 26)
  })
  assert.deepEqual(before, d)
})

test('预览可直接排版指定规则的发言，无译文时回落到本语言的默认发言', () => {
  const d = fresh()
  const rule = { ...nextRule([], 0), id: 9, say: { 'zh-CN': '亮灯了。', en: '', ja: '' } }
  d.tactics = { rules: [rule], fallback: 'rest' }
  const sample = new LookSample()
  sample.part = 'bubble'
  const text = () => sample.inspect(d, (b) => b.speech.full)
  assert.equal(text(), d.lines[d.locale].taunt)
  sample.speakerRule = 9
  assert.equal(text(), '亮灯了。')
  d.locale = 'ja'
  assert.equal(text(), d.lines.ja.taunt)
  d.locale = 'zh-CN'
  sample.speakerRule = 4
  assert.equal(text(), d.lines[d.locale].taunt)
})

test('选敌和气泡预览按身份追踪角色，换位不改对手状态，不执行其他人的 AI', async () => {
  const { enlist, moveRole } = await import('../src/maker/casting.ts')
  const d = fresh(),
    v = new LookSample()
  v.who = enlist(d)
  const guest = d.foes[0]
  guest.hp = 200
  guest.lines[d.locale].taunt = 'The second voice'
  const rule = nextRule([], 0)
  rule.say[d.locale] = 'This is my rule.'
  guest.tactics = { rules: [rule], fallback: 'rest' }
  d.tactics = { rules: [nextRule([], 0)], fallback: 'cycle' }
  for (const target of [1, 0]) {
    v.part = 'target'
    v.remaining = 37
    v.inspect(d, (b) => {
      assert.equal(b.cursor, target)
      assert.equal(targetReadout(b).hp, 37)
      assert.equal(b.combat.enemies[1 - target].hp, d.hp)
    })
    v.part = 'bubble'
    for (const id of [0, 1]) {
      v.speakerRule = id
      v.inspect(d, (b) => {
        assert.equal(b.speech.full, id ? 'This is my rule.' : 'The second voice')
        assert.ok(b.combat.agents.every((a) => !a.lastDecision))
      })
    }
    moveRole(d, v.who, -1)
  }
})
