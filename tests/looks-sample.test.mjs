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

test('站位跟随稳定编号。单独出场预览仍使用正确的说话人、目标、攻击与气泡', async () => {
  const { enlist, moveRole } = await import('../src/maker/casting.ts')
  const { enemyPlacement, enemySlots, foeAnchor } = await import('../src/player/index.ts')
  const { readDraft } = await import('../src/maker/project/draft.ts')
  const d = fresh()
  const sample = new LookSample()
  sample.who = enlist(d)
  const pose = { dx: -12, dy: 14, size: 110, alone: 80, edge: 74, travel: 450 }
  d.foes[0].blocking = pose
  assert.deepEqual(readDraft(d).foes[0].blocking, pose)
  assert.throws(() => readDraft({ ...d, blocking: { alone: -2 } }), /blocking.alone/)
  assert.throws(() => readDraft({ ...d, blocking: { travel: Infinity } }), /blocking.travel/)
  const copy = enlist(d, sample.who)
  assert.deepEqual(d.foes[1].blocking, pose)
  d.foes[1].blocking.size = 10
  assert.equal(d.foes[0].blocking.size, 110)
  for (const index of [1, 0]) {
    for (const alone of [true, false]) {
      sample.alone = alone
      sample.part = 'target'
      sample.inspect(d, (b) => {
        assert.deepEqual(enemySlots(b), alone ? [index] : [0, 1, 2])
        assert.equal(b.options[b.cursor].id, index)
        assert.equal(tensionReadout(b).total, sample.at.gauge)
        const at = enemyPlacement(b, index)
        const reference = foeAnchor(alone ? 1 : 3, alone ? 0 : index)
        assert.equal(at.x, reference.x - 12)
        assert.equal(at.y, reference.y + 14)
        assert.ok(Math.abs(at.scale - (alone ? 0.8 : 0.37 * 1.1)) < 0.0001)
        assert.equal(at.clearance, Math.round(74 * at.scale))
        assert.equal(at.reflow, 0.45)
        assert.equal(enemyPlacement(b, index, 1).x, foeAnchor(alone ? 1 : 3, alone ? 0 : index, 1).x)
      })
      sample.part = 'bubble'
      sample.inspect(d, (b) => assert.equal(b.speech.source, index))
      sample.part = 'strike'
      sample.inspect(d, (b) => assert.equal(b.stage, 'timing'))
      sample.part = 'gauge'
      sample.inspect(d, (b) => assert.equal(b.stage, 'detail'))
    }
    moveRole(d, sample.who, -1)
  }
  assert.equal(copy, 'enemy-2')
})

test('名牌的限制与生命读数独立，三种语言切换后不会把预演状态留在角色身上', () => {
  const d = fresh()
  const view = new LookSample()
  view.part = 'target'
  view.at.target = 100
  view.tired = true
  for (const [locale, title] of [
    ['zh-CN', '缠线'],
    ['en', 'Tangled'],
    ['ja', '糸の縛り'],
  ]) {
    d.locale = locale
    const before = structuredClone(d)
    view.sealed = true
    view.inspect(d, (b) => {
      const t = targetReadout(b)
      assert.equal(t.mercy, 100)
      assert.equal(t.tired, true)
      assert.equal(t.statuses[0].seal, 'spare')
      assert.equal(b.i18n.resolve(t.statuses[0].name), title)
    })
    view.sealed = false
    view.inspect(d, (b) => assert.equal(targetReadout(b).statuses, undefined))
    assert.deepEqual(d, before)
  }
})

test('TP 预演按本回合真实行动结算。正常、暗处和自定收益可调，价格只应用于当前敌人', () => {
  const d = fresh()
  const v = new LookSample()
  v.at.gauge = 62
  v.gauge.cost = 35
  const read = () => v.inspect(d, (b) => tensionReadout(b))
  v.gauge.order = 'reserve'
  assert.deepEqual(read(), { total: 62, available: 27, cost: 35, darkness: false })
  assert.equal(v.gauge.available, 27)
  v.at.gauge = 10
  assert.equal(read().available, 10)
  v.gauge.order = 'defend'
  assert.equal(read().available, 26)
  v.gauge.light = 'dark'
  assert.deepEqual(read(), { total: 10, available: 12, cost: 35, darkness: true })
  d.tuning = { defendTP: 70, darkness: true }
  v.gauge.light = 'scene'
  assert.equal(read().available, 80)
  assert.equal(read().darkness, true)
  v.gauge.light = 'normal'
  assert.equal(read().darkness, false)
  d.tuning.immediateTP = false
  assert.equal(read().available, 10)
  v.gauge.cost = 0
  assert.equal(read().cost, 0)
  assert.deepEqual(d.tuning, { defendTP: 70, darkness: true, immediateTP: false })
})

test('弹幕站位和普通站位分别存储，开框时平滑换位，独处比例不沿用组合', async () => {
  const { enlist } = await import('../src/maker/casting.ts')
  const { enemyPlacement, foeAnchor } = await import('../src/player/index.ts')
  const { readDraft } = await import('../src/maker/project/draft.ts')
  const d = fresh()
  const sample = new LookSample()
  sample.who = enlist(d)
  const pose = {
    dx: -30,
    dy: 15,
    size: 128,
    alone: 92,
    waveX: 17,
    waveY: -6,
    waveSize: 159,
    waveAlone: 89,
  }
  d.foes[0].blocking = pose
  const draft = readDraft(JSON.parse(JSON.stringify(d)))
  assert.deepEqual(draft.foes[0].blocking, pose)
  for (const [field, value] of [
    ['waveX', 181],
    ['waveY', NaN],
    ['waveSize', 0],
    ['waveAlone', 300],
  ])
    assert.throws(
      () => readDraft({ ...d, blocking: { [field]: value } }),
      new RegExp('blocking.' + field),
    )
  for (const alone of [true, false]) {
    sample.alone = alone
    sample.inspect(draft, (b) => {
      for (const shift of [0, 0.25, 0.5, 0.85, 1]) {
        const { x, y, scale } = enemyPlacement(b, 1, shift)
        const ref = foeAnchor(alone ? 1 : 2, alone ? 0 : 1, shift)
        assert.equal(x, Math.round(ref.x - 30 * (1 - shift) + 17 * shift))
        assert.equal(y, Math.round(ref.y + 15 * (1 - shift) - 6 * shift))
        const base = alone ? 1 - 0.25 * shift : 0.54 - 0.23 * shift
        assert.ok(Math.abs(scale - base * (alone ? 0.92 - 0.03 * shift : 1.28 + 0.31 * shift)) < 1e-7)
      }
    })
  }
})

test('站位面板用独立战斗打开所选波次，不把临时状态传回原稿或覆盖气泡页码', async () => {
  const { enlist } = await import('../src/maker/casting.ts')
  const { enemyPlacement, enemySlots } = await import('../src/player/index.ts')
  const d = fresh()
  const sample = new LookSample()
  sample.who = enlist(d)
  sample.part = 'bubble'
  sample.at.bubble = 3
  sample.showAnchors = true
  d.foes[0].blocking = { waveX: 22, waveY: -3, waveSize: 160, waveAlone: 80 }
  d.waves = [d.waves[0], { ...d.waves[0], mode: 'guard' }]
  const before = JSON.stringify(d)
  for (const alone of [false, true]) {
    sample.alone = alone
    sample.blockingWave = 1
    sample.inspect(d, (b) => {
      assert.equal(b.stage, 'wave')
      assert.equal(b.waveFrame.phase, 'active')
      assert.equal(b.arena.mode, 'guard')
      assert.deepEqual(enemySlots(b), alone ? [1] : [0, 1])
      const { x, y, scale } = enemyPlacement(b, 1, 1)
      assert.equal(x, alone ? 665 : 631)
      assert.equal(y, alone ? 110 : 192)
      assert.ok(Math.abs(scale - (alone ? 0.6 : 0.31 * 1.6)) < 1e-5)
    })
    sample.blockingWave = -1
    sample.inspect(d, (b) => assert.equal(b.speech.source, 1))
  }
  assert.equal(sample.at.bubble, 3)
  assert.equal(JSON.stringify(d), before)
})
