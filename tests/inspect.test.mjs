import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter } from '../src/engine/index.ts'
const hero = {
  name: '霁',
  hp: 60,
  attack: 8,
  skills: [{ name: '回声', cost: 90, effect: { heal: 50 } }],
}
function battle() {
  return new Encounter(
    {
      enemies: ['a', 'b', 'c'].map((id) => ({ id, name: id, acts: [], hp: 95 })),
      waves: [() => ({})],
      tp: 18,
    },
    [hero],
  )
}
const key = (b, ...pressed) => b.step(1 / 60, new Set(), new Set(pressed))
test('菜单查看同时收到确认键时也不会提交、换焦或预留资源', () => {
  const b = battle(),
    log = []
  b.scope.on('menu:inspect', ({ data: d }) =>
    log.push([d.stage, d.index, d.key, d.actor, d.option.text]),
  )
  key(b, 'menu', 'ok')
  assert.equal(b.stage, 'command')
  b.choose(0)
  b.focus(1)
  key(b, 'menu', 'ok', 'down')
  assert.equal(b.stage, 'target')
  assert.equal(b.cursor, 1)
  assert.equal(b.combat.plans.length, 0)
  assert.equal(b.combat.availableTP, 18)
  assert.equal(log[0][0], 'command')
  assert.deepEqual(log[1], ['target', 1, b.optionKey(b.options[1]), 0, b.options[1].text])
  const end = b.menuEffects.patch(() => ({ suspend: true }), b.scope)
  assert.equal(b.inspect(), false)
  key(b, 'menu')
  end()
  assert.equal(log.length, 2)
  b.scope.on('menu:inspect', (e) => e.cancel())
  assert.equal(b.inspect(), false)
  assert.equal(log.length, 3)
  b.scope.dispose()
  assert.equal(b.inspect(), false)
})

import { I18n, topActivity } from '../src/engine/index.ts'
import {
  targetGuide,
  layers,
  drawActivity,
  playerMessages,
  drawBattle,
  applyBattleLook,
  guideHit,
  menuHit,
  styles,
} from '../src/player/index.ts'
function screen(tag = 'zh-CN', paired = false) {
  const b = new Encounter(
    {
      enemies: ['a', 'b', 'c'].map((id) => ({ id, name: id, acts: [], hp: 95 })),
      waves: [() => ({})],
      tp: 18,
      rules: { attackTP: true },
    },
    paired ? [{ ...hero, name: '东' }, hero] : [hero],
    [],
    undefined,
    new I18n(tag, playerMessages),
  )
  const views = [],
    inks = []
  const c = new Proxy(
    {
      globalAlpha: 1,
      font: '16px',
      measureText(t) {
        return { width: [...t].length * parseInt(this.font) * 0.8 }
      },
      fillText(value, x, y) {
        inks.push({ value, x, y })
      },
    },
    { get: (t, k) => t[k] ?? (() => {}) },
  )
  const skin = { colors: ['#fff'], drawParty() {}, drawEnemy() {}, background() {} }
  layers.guide.wrap(b.scope, (v, next) => {
    views.push(v)
    next()
  })
  const draw = () => {
    inks.length = views.length = 0
    drawBattle(c, b, 1, skin)
    drawActivity(c, b.events)
    return views.at(-1)
  }
  if (paired) assert.ok(b.submit({ kind: 'defend', target: 0 }))
  b.choose(0)
  return { b, draw, inks }
}
test('通过查看键暂停战斗，翻阅长状态，切换语言，反复关闭不累积回调', () => {
  const { b, draw, inks } = screen()
  applyBattleLook(b.scope, { target: { forecast: 'focused', statusInfo: 'effects' } })
  for (let i = 0; i < 6; i++)
    b.combat.affect('enemy', 0, { id: 'note' + i, name: '状态 ' + i, turns: 2, regen: 6 })
  const size = b.scope.size
  const off = targetGuide(b, { sound: false })
  draw()
  const tool = inks.find((v) => v.value === 'C 查看')
  assert.ok(tool)
  assert.equal(menuHit(b, tool), 'menu')
  const count = b.scope.size
  for (let i = 0; i < 20; i++) {
    key(b, 'menu')
    assert.ok(topActivity(b.events)?.id.startsWith('guide/'))
    const when = b.elapsed
    const g = draw()
    assert.equal(g.page, 0)
    assert.ok(g.layout.pages.length > 1)
    assert.equal(g.card.rows.filter((r) => r.id.startsWith('mark/')).length, 6)
    assert.match(g.card.rows.find((r) => r.id === 'mark/note1').value, /6/)
    assert.ok(g.card.rows.some((r) => r.id === 'next/hp'))
    const p = g.layout.next
    assert.equal(guideHit(g.layout, p), 'next')
    b.step(1 / 60, new Set(), new Set(['ok']), p)
    assert.equal(draw().page, 1)
    key(b, 'left')
    assert.equal(draw().page, 0)
    if (i === 0) {
      b.i18n.use('ja')
      assert.equal(draw().card.tag, '相手')
      b.i18n.use('zh-CN')
    }
    b.step(1 / 60, new Set(), new Set(['ok']), g.layout.close)
    assert.equal(topActivity(b.events), undefined)
    assert.equal(b.elapsed, when)
    assert.equal(b.stage, 'target')
    assert.equal(b.scope.size, count)
  }
  off()
  assert.equal(b.scope.size, size)
  assert.equal(menuHit(b, tool), undefined)
  assert.deepEqual(b.events.diagnostics.issues, [])
})
test('状态隐藏、读数遮蔽、私有阶段信息和自定义谜面不会从详情页泄出', () => {
  const { b, draw } = screen('en')
  b.combat.affect('enemy', 0, { id: 'secret', name: 'Hidden', turns: 4, defense: 2 })
  applyBattleLook(b.scope, {
    target: { forecast: 'focused', readout: 'conceal', badgesMode: 'hidden', phaseInfo: 'hidden' },
  })
  targetGuide(b, { sound: false })
  key(b, 'menu')
  const card = draw().card
  assert.equal(card.rows.length, 2)
  assert.deepEqual(
    card.rows.map((r) => r.value),
    ['?', '?'],
  )
  assert.doesNotMatch(JSON.stringify(card), /Hidden|95|secret|previewNote/)
  styles.target.patch(b.scope, (s) => ({
    ...s,
    name: 'SIGN',
    meters: [{ id: 'tone', title: 'Pitch', text: 'A', fraction: 0.4, fill: '#fff', empty: '#333' }],
  }))
  const mapped = draw().card
  assert.equal(mapped.title, 'SIGN')
  assert.deepEqual(
    mapped.rows.map((r) => r.value),
    ['A'],
  )
})
test('先听剧情拦截，再由最近安装的查看工具处理。卸载恢复前一层', () => {
  const { b, draw } = screen()
  const base = targetGuide(b, { sound: false, describe: (_, c) => ({ ...c, title: 'base' }) })
  const temp = targetGuide(b, { sound: false, describe: (_, c) => ({ ...c, title: 'temp' }) })
  const stop = b.scope.on('menu:inspect', (e) => e.cancel())
  key(b, 'menu')
  assert.ok(!topActivity(b.events))
  stop()
  key(b, 'menu')
  assert.equal(draw().card.title, 'temp')
  temp()
  assert.equal(topActivity(b.events), undefined)
  key(b, 'menu')
  assert.equal(draw().card.title, 'base')
  b.focus(1)
  key(b, 'ok')
  assert.ok(!topActivity(b.events))
  assert.equal(b.stage, 'target')
  base()
})

test('同一封锁只说明一次。徽标隐藏时保留属性栏明确给出的封锁原因', () => {
  const { b, draw } = screen()
  targetGuide(b, { sound: false })
  applyBattleLook(b.scope, { target: { statusInfo: 'effects' } })
  b.combat.affect('enemy', 0, { id: 'clock', name: '停摆', turns: 2, seal: 'spare' })
  key(b, 'menu')
  const card = () => draw().card.rows.filter((r) => r.value.includes('停摆'))
  assert.equal(card().length, 1)
  assert.equal(card()[0].label, '封锁')
  assert.match(card()[0].value, /饶恕/)
  styles.target.patch(b.scope, (s) => ({ ...s, badgesMode: 'hidden' }))
  assert.equal(card().length, 1)
  assert.equal(card()[0].value, '停摆')
})

test('作者完全接管画面时不留下隐形活动阻挡输入；非法绘制可诊断且可关闭', () => {
  const { b, draw } = screen()
  const remove = targetGuide(b, { sound: false })
  const unpaint = layers.battle.wrap(b.scope, () => {})
  key(b, 'menu')
  assert.ok(topActivity(b.events))
  assert.equal(draw(), undefined)
  key(b, 'ok')
  assert.equal(topActivity(b.events), undefined)
  assert.equal(b.stage, 'target')
  unpaint()
  remove()
  targetGuide(b, {
    sound: false,
    describe() {
      throw Error('an invalid guide')
    },
  })
  key(b, 'menu')
  draw()
  assert.equal(topActivity(b.events), undefined)
  assert.ok(b.events.diagnostics.issues.some((e) => e.message.includes('invalid guide')))
})

test('生命和全队 TP 使用同一轮试算，包含之前的行动，查看不会提前给点或绕过隐藏', () => {
  const { b, draw } = screen('zh-CN', true)
  assert.equal(b.combat.availableTP, 34)
  const original = b.previewTarget.bind(b)
  let times = 0
  b.previewTarget = (...args) => {
    times++
    return original(...args)
  }
  targetGuide(b, { sound: false })
  applyBattleLook(b.scope, { target: { forecast: 'focused' } })
  key(b, 'menu')
  const guide = draw()
  assert.equal(times, 1)
  const { before, after, perfect } = guide.tpEstimate
  assert.equal(before, 18)
  assert.equal(after, original().tp)
  assert.equal(perfect, true)
  assert.equal(after, 40)
  assert.equal(guide.card.rows.filter((r) => r.value.includes('假设全员正中')).length, 1)
  assert.ok(
    guide.card.rows.some((r) => r.id === 'team/tp' && r.value.includes(before + '% → ' + after + '%')),
  )
  assert.equal(b.combat.tp, 18)
  applyBattleLook(b.scope, { target: { readout: 'conceal' } }, { priority: 5 })
  assert.equal(draw().tpEstimate, undefined)
  assert.equal(times, 1)
})
